// Releases are actual task nodes: one task per version, three explicit evidence gates.
// Existing history/backup/graph mechanisms remain the source of truth.
export const STAGES=['development','tests','deployment'];
export const RELEASE_PREFIX='release-v1:';
export const isRelease=n=>typeof n?.external_id==='string'&&n.external_id.startsWith(RELEASE_PREFIX);
export function releaseService({getNode,createNode,updateNode,all,first,fail,validObject,string}){
 const brief=n=>({id:n.id,project_id:n.project_id,title:n.title,version:n.metadata.release.version,revision:n.revision,status:n.status,updated_at:n.updated_at,stages:STAGES.map(stage=>({stage,evidence:n.metadata.release.stages[stage]||null})),percent:Math.round(100*STAGES.filter(s=>n.metadata.release.stages[s]).length/3)});
 async function project(e,key){const p=await getNode(e,key);if(p.type!=='project')fail(400,'Projet requis');return p;}
 async function release(e,key){const n=await getNode(e,key);if(n.type!=='task'||!isRelease(n)||!n.metadata?.release?.stages)fail(400,'Version requise');return n;}
 async function create(e,a){
  validObject(a);const p=await project(e,a.project_id),version=string(a.version,40,true).trim().toLowerCase().replace(/^v/,'');
  if(!/^\d{1,5}\.\d{1,5}(?:\.\d{1,5})?(?:-[a-z0-9][a-z0-9.-]{0,15})?$/.test(version))fail(400,'Version attendue : 0.17 ou 1.0.0');
  // Canonicalize trailing .0 for the common shorthand V0.17 / 0.17.0.
  const canonical=version.replace(/^(\d+\.\d+)\.0(?=-|$)/,'$1');
  const external_id=RELEASE_PREFIX+p.id+':'+canonical, title=string(a.title,180,true).trim();
  const find=async()=>{const row=await first(e,'SELECT id,deleted_at FROM nodes WHERE external_id=?',external_id);if(!row)return null;if(row.deleted_at)fail(409,'Version en corbeille : restaurer');const n=await release(e,row.id);if(n.title!=='V'+canonical+' — '+title)fail(409,'Version existante avec autre titre');return {release:brief(n),reused:true};};
  const old=await find();if(old)return old;
  try{const n=await createNode(e,{type:'task',project_id:p.id,external_id,title:'V'+canonical+' — '+title,status:'planned',content:'Suivi de version : développement, tests et déploiement. Valider chaque étape avec un rapport.',metadata:{release:{version:canonical,stages:{}}}},true);return {release:brief(n),reused:false};}
  catch(err){if(err.status!==409)throw err;const raced=await find();if(raced)return raced;throw err;}
 }
 async function change(e,a){
  validObject(a);const n=await release(e,a.id);if(a.revision!==n.revision)fail(409,'Version modifiée : recharger');
  const index=STAGES.indexOf(a.stage);if(index<0||!['validate','reopen'].includes(a.action))fail(400,'Étape ou action invalide');if(a.confirmed!==true)fail(400,'Confirmation explicite requise');
  const reason=string(a.reason,1200,true).trim(),stages={...n.metadata.release.stages};
  if(a.action==='validate'){
   if(stages[a.stage])fail(409,'Étape déjà validée');
   if(STAGES.slice(0,index).some(s=>!stages[s]))fail(409,'Valider les étapes précédentes');
   const report=await getNode(e,a.report_id);
   if(report.type!=='report'||report.project_id!==n.project_id||report.status==='archived')fail(400,'Rapport actif du même projet requis');
   stages[a.stage]={report_id:report.id,report_revision:report.revision,report_title:report.title,reason,confirmed_at:new Date().toISOString()};
  }else{
   if(!stages[a.stage])fail(409,'Étape non validée');
   for(const stage of STAGES.slice(index))delete stages[stage];
  }
  const status=STAGES.every(s=>stages[s])?'done':STAGES.some(s=>stages[s])?'active':'planned';
  const next=await updateNode(e,n.id,{revision:n.revision,status,metadata:{...n.metadata,release:{...n.metadata.release,stages,last_change:{stage:a.stage,action:a.action,reason}}}},true);
  return brief(next);
 }
 async function validateTask(e,a){
  validObject(a);const n=await getNode(e,a.id);
  if(n.type!=='task'||isRelease(n)||!n.project_id||n.status==='archived')fail(400,'Tâche ordinaire active requise');
  if(n.revision!==a.revision)fail(409,'Tâche modifiée : recharger');if(a.confirmed!==true)fail(400,'Confirmation explicite requise');
  const report=await getNode(e,a.report_id);if(report.type!=='report'||report.project_id!==n.project_id||report.status==='archived')fail(400,'Rapport actif du même projet requis');
  const reason=string(a.reason,1200,true).trim();
  return updateNode(e,n.id,{revision:n.revision,status:'done',metadata:{...n.metadata,roadmap_validation:{report_id:report.id,report_revision:report.revision,reason,confirmed_at:new Date().toISOString()}}},true);
 }
 async function board(e,key,offset=0){
  await project(e,key);if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail(400,'Décalage invalide');
  const rows=await all(e,"SELECT id,title,status,project_id,updated_at,revision,metadata FROM nodes WHERE project_id=? AND type='task' AND external_id LIKE 'release-v1:%' AND deleted_at IS NULL ORDER BY created_at DESC,id LIMIT 21 OFFSET ?",key,offset);
  const versions=rows.slice(0,20).map(n=>brief({...n,metadata:JSON.parse(n.metadata)}));
  const counts=await first(e,"SELECT count(*) AS total,coalesce(sum(status='done'),0) AS done FROM nodes WHERE project_id=? AND type='task' AND external_id LIKE 'release-v1:%' AND deleted_at IS NULL",key);
  const reports=await all(e,"SELECT id,title,revision,status FROM nodes WHERE project_id=? AND type='report' AND deleted_at IS NULL AND status<>'archived' ORDER BY updated_at DESC,id LIMIT 50",key);
  return {versions,counts,next_offset:rows.length>20?offset+20:null,reports,notice:'Une version = une tâche. Les rapports seuls ne valident rien. Les preuves sont des déclarations explicites, non des vérifications indépendantes.'};
 }
 async function history(e,key){
  const n=await release(e,key);
  const rows=await all(e,"SELECT id,action,happened_at,snapshot FROM history WHERE entity_id=? AND entity_type='node' ORDER BY id DESC LIMIT 50",n.id);
  return {id:n.id,events:rows.map(r=>{const s=JSON.parse(r.snapshot),rel=s.metadata?.release;return {id:r.id,action:r.action,at:r.happened_at,status:s.status,percent:Math.round(100*STAGES.filter(k=>rel?.stages?.[k]).length/3),change:r.action==='update'?(rel?.last_change||null):null};})};
 }
 // Historical counts from persisted node snapshots, including moves and trash.
 // Bound the candidate IDs and events; decline instead of presenting incomplete totals.
 async function progression(e,key){
  await project(e,key);
  const ids=await all(e,"SELECT DISTINCT entity_id FROM history WHERE entity_type='node' AND json_extract(snapshot,'$.type')='task' AND json_extract(snapshot,'$.project_id')=? LIMIT 201",key);
  if(ids.length>200)return {events:[],limited:true,notice:'Historique non agrégé au-delà de 200 tâches historiques.'};
  if(!ids.length)return {events:[],limited:false};
  const q=`WITH events AS (SELECT id,entity_id,happened_at,snapshot FROM history WHERE entity_type='node' AND entity_id IN (SELECT entity_id FROM candidates) AND json_extract(snapshot,'$.type')='task' AND (json_extract(snapshot,'$.project_id')=? OR json_extract((SELECT prev.snapshot FROM history prev WHERE prev.entity_id=history.entity_id AND prev.entity_type='node' AND prev.id<history.id ORDER BY prev.id DESC LIMIT 1),'$.project_id')=?) ORDER BY id DESC LIMIT 15), candidates AS (SELECT DISTINCT entity_id FROM history WHERE entity_type='node' AND json_extract(snapshot,'$.type')='task' AND json_extract(snapshot,'$.project_id')=?), points AS (SELECT ev.id,ev.happened_at,ev.snapshot,(SELECT h.snapshot FROM history h WHERE h.entity_type='node' AND h.entity_id=c.entity_id AND h.id<=ev.id ORDER BY h.id DESC LIMIT 1) AS state FROM events ev CROSS JOIN candidates c) SELECT id,happened_at,json_extract(snapshot,'$.title') AS title, sum(CASE WHEN json_extract(state,'$.project_id')=? AND json_extract(state,'$.deleted_at') IS NULL THEN 1 ELSE 0 END) AS total,sum(CASE WHEN json_extract(state,'$.project_id')=? AND json_extract(state,'$.deleted_at') IS NULL AND json_extract(state,'$.status')='done' THEN 1 ELSE 0 END) AS done FROM points GROUP BY id,happened_at,snapshot ORDER BY id DESC`;
  // Avoid >100 bound parameters on D1 by using the candidate CTE rather than IN.
  const events=await all(e,q,key,key,key,key,key);
  return {events:events.map(x=>({...x,percent:x.total?Math.round(100*x.done/x.total):null})),limited:false,notice:'15 dernières révisions de tâches ; calcul sur les instantanés réellement enregistrés.'};
 }
 return {create,change,validateTask,board,history,progression};
}
