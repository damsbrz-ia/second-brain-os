import {parisDay} from './usage.mjs';
import {clip} from './token-optimizer.mjs';
export const TEMPLATE='wf-template-v1:', RUN='wf-run-v1:';
export const isEngineNode=n=>typeof n?.external_id==='string'&&(n.external_id.startsWith(TEMPLATE)||n.external_id.startsWith(RUN));
export const STEP_TYPES=['check_knowledge','read_skill','manual','approval'];
export const CONDITIONS=['always','knowledge_present','knowledge_missing'];
export function workflowEngine({getNode,createNode,updateNode,all,first,fail,validObject,string}){
 const ts=()=>new Date().toISOString();
 const text=(x,max)=>string(x,max,true).trim();
 const requestId=x=>{const s=text(x,100);if(!/^[A-Za-z0-9._:-]+$/.test(s)||s.startsWith('daily:'))fail(400,'Identifiant de requête invalide');return s;};
 const keys=(a,allowed)=>{validObject(a);if(Object.keys(a).some(k=>!allowed.includes(k)))fail(400,'Paramètre inconnu');};
 const template=async(e,key)=>{const n=await getNode(e,key);if(n.type!=='skill'||!n.external_id?.startsWith(TEMPLATE)||!n.metadata.engine_template)fail(400,'Modèle de workflow requis');return n;};
 const execution=async(e,key)=>{const n=await getNode(e,key);if(n.type!=='note'||!n.external_id?.startsWith(RUN)||!n.metadata.engine_run)fail(400,'Exécution de workflow requise');return n;};
 const project=async(e,key)=>{const n=await getNode(e,key);if(n.type!=='project'||['done','archived'].includes(n.status))fail(400,'Projet ouvert requis');return n;};
 const skill=async(e,key)=>{const n=await getNode(e,key);if(n.type!=='skill'||n.status==='archived'||isEngineNode(n)||n.external_id?.startsWith('agent-profile-v1:'))fail(400,'Skill actif ordinaire requis');return n;};
 const find=async(e,external)=>first(e,'SELECT id,deleted_at FROM nodes WHERE external_id=?',external);
 const briefTemplate=n=>({id:n.id,title:n.title,revision:n.revision,status:n.status,...n.metadata.engine_template});
 const brief=n=>({id:n.id,title:n.title,project_id:n.project_id,revision:n.revision,updated_at:n.updated_at,...n.metadata.engine_run});
 async function createOnce(e,external,data,read,verify){
  const existing=async()=>{const r=await find(e,external);if(!r)return null;if(r.deleted_at)fail(409,'Identifiant déjà utilisé (corbeille)');const n=await read(e,r.id);if(!verify(n))fail(409,'Identifiant déjà utilisé pour une autre opération');return {node:n,reused:true};};
  const old=await existing();if(old)return old;
  try{return {node:await createNode(e,{...data,external_id:external},true),reused:false};}
  catch(err){if(err.status!==409)throw err;const raced=await existing();if(raced)return raced;throw err;}
 }
 async function create(e,a){
  keys(a,['request_id','title','steps']);const title=text(a.title,180),external=TEMPLATE+requestId(a.request_id);
  if(!Array.isArray(a.steps)||a.steps.length<1||a.steps.length>8)fail(400,'1 à 8 étapes requises');
  const steps=[];for(const x of a.steps){keys(x,['kind','title','instructions','condition','skill_id']);if(!STEP_TYPES.includes(x.kind)||!CONDITIONS.includes(x.condition??'always'))fail(400,'Type ou condition invalide');
   if(x.kind==='approval'&&(x.condition??'always')!=='always')fail(400,'Validation propriétaire non conditionnelle');
   if(x.kind==='read_skill')await skill(e,x.skill_id);else if(x.skill_id!==undefined)fail(400,'Skill réservé à une étape de lecture');
   steps.push({kind:x.kind,title:text(x.title,100),instructions:x.instructions===undefined?'':string(x.instructions,400).trim(),condition:x.condition??'always',...(x.kind==='read_skill'?{skill_id:x.skill_id}:{})});
  }
  const meta={steps,trigger:'manual',schedule_project_id:null};const r=await createOnce(e,external,{type:'skill',folder_id:'skills-workflows',title,content:'Workflow structuré : '+steps.map(x=>x.title).join(' → '),metadata:{engine_template:meta}},template,n=>n.title===title&&JSON.stringify(n.metadata.engine_template.steps)===JSON.stringify(steps));return {template:briefTemplate(r.node),reused:r.reused};
 }
 // Schedule configuration is owner-only through REST; no MCP tool for this operation.
 async function schedule(e,a){
  keys(a,['id','revision','trigger','project_id','confirmed']);const n=await template(e,a.id);
  if(a.confirmed!==true||!['manual','daily'].includes(a.trigger))fail(400,'Confirmation et déclencheur valides requis');
  if(n.revision!==a.revision)fail(409,'Modèle modifié : recharger');if(n.status==='archived')fail(400,'Modèle archivé');
  const p=a.trigger==='daily'?await project(e,a.project_id):null;
  return briefTemplate(await updateNode(e,n.id,{revision:n.revision,metadata:{...n.metadata,engine_template:{...n.metadata.engine_template,trigger:a.trigger,schedule_project_id:p?.id??null}}},true));
 }
 async function linkedKnowledge(e,id){return (await first(e,"SELECT count(*) AS total FROM nodes WHERE project_id=? AND type='knowledge' AND deleted_at IS NULL AND status<>'archived'",id)).total;}
 const stateStatus=s=>s==='done'?'done':s==='cancelled'?'archived':s==='failed'||s==='waiting'?'waiting':'active';
 async function pump(e,r,projectId){
  // Only reads. No arbitrary code, network or action from skill text.
  while(r.cursor<r.steps.length){
   const s=r.steps[r.cursor];if(s.status==='waiting'||s.status==='failed')return r;
   s.attempts++;s.at=ts();
   try{
    await project(e,projectId);
    if(s.condition!=='always'){
     const count=await linkedKnowledge(e,projectId);
     s.condition_count=count;
     if((s.condition==='knowledge_present'&&count===0)||(s.condition==='knowledge_missing'&&count>0)){s.status='skipped';s.result='Condition non satisfaite';r.cursor++;continue;}
    }
    if(s.kind==='manual'||s.kind==='approval'){s.status='waiting';r.state='waiting';return r;}
    if(s.kind==='check_knowledge'){const count=await linkedKnowledge(e,projectId);s.result='Connaissances directement associées : '+count;s.count=count;}
    else if(s.kind==='read_skill'){const k=await skill(e,s.skill_id);s.skill_revision=k.revision;s.skill_title=clip(k.title,100);s.result='Skill retrouvé à la révision '+k.revision+' ; lire par ID. Aucune instruction exécutée.';}
    else fail(400,'Type d’étape inconnu');
    s.status='done';r.cursor++;
   }catch(err){
    // Domain errors are actionable; unexpected D1 failures are not swallowed.
    if(![400,404,409].includes(err.status))throw err;
    s.status='failed';s.result='Vérifier le projet ou le skill associé, puis réessayer.';r.state='failed';return r;
   }
  }
  r.state='done';return r;
 }
 async function launch(e,a,scheduled=false){
  if(!scheduled)keys(a,['request_id','template_id','project_id','mission_id']);
  const external=RUN+(scheduled?a.request_id:requestId(a.request_id));const t=await template(e,a.template_id),p=await project(e,a.project_id);
  if(t.status==='archived')fail(400,'Modèle archivé');
  if(scheduled&&(t.metadata.engine_template.trigger!=='daily'||t.metadata.engine_template.schedule_project_id!==p.id))fail(409,'Déclencheur désactivé');
  if(a.mission_id){const m=await getNode(e,a.mission_id);if(m.type!=='task'||!m.external_id?.startsWith('mission:')||m.project_id!==p.id||['done','archived'].includes(m.status))fail(400,'Mission ouverte du même projet requise');}
  const run={template_id:t.id,template_revision:t.revision,mission_id:a.mission_id??null,trigger:scheduled?'daily':'manual',state:'active',cursor:0,steps:t.metadata.engine_template.steps.map(s=>({...s,status:'pending',attempts:0})),last_action:'start'};
  // Run reads before writing; idempotency is enforced by unique external_id. No side effects on replay.
  const r=await createOnce(e,external,{type:'note',folder_id:'skills-workflows',project_id:p.id,title:'Exécution — '+t.title,content:'Exécution structurée ; état et historique dans Workflows.',metadata:{engine_run:await pump(e,run,p.id)},status:stateStatus(run.state)},execution,n=>n.project_id===p.id&&n.metadata.engine_run.template_id===t.id&&n.metadata.engine_run.mission_id===(a.mission_id??null));return {run:brief(r.node),reused:r.reused};
 }
 async function change(e,a,owner=false){
  keys(a,['id','revision','action','result','confirmed']);const n=await execution(e,a.id),r=structuredClone(n.metadata.engine_run),s=r.steps[r.cursor];
  if(a.revision!==n.revision)fail(409,'Exécution modifiée : recharger');
  if(a.confirmed!==true)fail(400,'Confirmation requise');if(['done','cancelled'].includes(r.state)||!s)fail(409,'Exécution terminée');
  const action=a.action;if(['approve','reject'].includes(action)&&!owner)fail(403,'Validation réservée au propriétaire depuis le site');
  const result=text(a.result,500);
  if(['complete','approve'].includes(action))await project(e,n.project_id);
  if(action==='cancel'){r.state='cancelled';s.status='cancelled';s.result=result;s.at=ts();}
  else if(action==='retry'){
   if(r.state!=='failed'||s.status!=='failed'||s.attempts>=5)fail(409,'Reprise non disponible (5 tentatives maximum)');
   s.status='pending';delete s.result;r.state='active';await pump(e,r,n.project_id);
  }else if(action==='fail'){
   if(s.status!=='waiting'||s.kind!=='manual')fail(409,'Étape manuelle en attente requise');
   s.status='failed';s.result=result;s.at=ts();r.state='failed';
  }else if(action==='complete'||action==='approve'||action==='reject'){
   if(s.status!=='waiting'||(action==='complete'?s.kind!=='manual':s.kind!=='approval'))fail(409,'Étape incompatible');
   s.result=result;s.at=ts();s.evidence=action==='complete'?'declared':'owner';
   if(action==='reject'){s.status='rejected';r.state='cancelled';}
   else{s.status='done';r.cursor++;r.state='active';await pump(e,r,n.project_id);}
  }else fail(400,'Action inconnue');
  r.last_action=action;r.last_reason=result;return brief(await updateNode(e,n.id,{revision:n.revision,status:stateStatus(r.state),metadata:{...n.metadata,engine_run:r}},true));
 }
 async function board(e,offset=0){
  if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail(400,'Décalage invalide');
  const rows=async prefix=>all(e,"SELECT id,title,status,revision,project_id,updated_at,metadata FROM nodes WHERE external_id LIKE ? AND deleted_at IS NULL ORDER BY updated_at DESC,id LIMIT 21 OFFSET ?",prefix+'%',offset);
  const [t,r]=await Promise.all([rows(TEMPLATE),rows(RUN)]);
  const parse=n=>({...n,metadata:JSON.parse(n.metadata)});
  return {templates:t.slice(0,20).map(parse).map(n=>({id:n.id,title:n.title,revision:n.revision,status:n.status,steps:n.metadata.engine_template.steps.length,trigger:n.metadata.engine_template.trigger,schedule_project_id:n.metadata.engine_template.schedule_project_id})),runs:r.slice(0,20).map(parse).map(n=>({id:n.id,title:n.title,revision:n.revision,project_id:n.project_id,state:n.metadata.engine_run.state,cursor:n.metadata.engine_run.cursor,steps:n.metadata.engine_run.steps.length})),next_offset:t.length>20||r.length>20?offset+20:null};
 }
 async function history(e,key,offset=0){
  const n=await execution(e,key);if(!Number.isSafeInteger(offset)||offset<0||offset>10000)fail(400,'Décalage invalide');
  const rows=await all(e,"SELECT id,happened_at,action,snapshot FROM history WHERE entity_id=? AND entity_type='node' ORDER BY id DESC LIMIT 21 OFFSET ?",n.id,offset);
  return {id:n.id,events:rows.slice(0,20).map(x=>{const sn=JSON.parse(x.snapshot),r=sn.metadata.engine_run;return {id:x.id,at:x.happened_at,action:x.action,transition:r.last_action,reason:r.last_reason??null,state:r.state,cursor:r.cursor,revision:sn.revision};}),next_offset:rows.length>20?offset+20:null};
 }
 async function scheduled(e,time){
  const day=parisDay(new Date(time));const rows=await all(e,`SELECT t.id,json_extract(t.metadata,'$.engine_template.schedule_project_id') AS project_id FROM nodes t JOIN nodes p ON p.id=json_extract(t.metadata,'$.engine_template.schedule_project_id') AND p.type='project' AND p.deleted_at IS NULL AND p.status NOT IN ('done','archived') WHERE t.external_id LIKE ? AND t.deleted_at IS NULL AND t.status<>'archived' AND json_extract(t.metadata,'$.engine_template.trigger')='daily' AND NOT EXISTS(SELECT 1 FROM nodes r WHERE r.external_id=?||t.id||':'||?) ORDER BY t.id LIMIT 3`,TEMPLATE+'%',RUN+'daily:',day);
  for(const row of rows){try{await launch(e,{request_id:'daily:'+row.id+':'+day,template_id:row.id,project_id:row.project_id},true);}catch(err){console.warn('Workflow daily launch deferred',err?.name||'Error');}}
 }
 return {create,schedule,launch,change,board,history,scheduled,readTemplate:async(e,id)=>briefTemplate(await template(e,id)),readRun:async(e,id)=>brief(await execution(e,id))};
}
