import {MISSION_KINDS} from './missions.mjs';
export const PROFILE='agent-profile-v1:',ASSIGNMENT='agent-assignment-v1:';
export const isAgentNode=n=>typeof n?.external_id==='string'&&(n.external_id.startsWith(PROFILE)||n.external_id.startsWith(ASSIGNMENT));
export function agentOrchestrator({getNode,createNode,updateNode,all,first,fail,validObject,string}){
 const text=(x,max)=>string(x,max,true).trim();
 const req=x=>{const s=text(x,100);if(!/^[A-Za-z0-9._:-]+$/.test(s))fail(400,'Identifiant de requête invalide');return s;};
 const fields=(a,allowed)=>{validObject(a);if(Object.keys(a).some(x=>!allowed.includes(x)))fail(400,'Paramètre inconnu');};
 const integer=(n,min,max)=>{if(!Number.isSafeInteger(n)||n<min||n>max)fail(400,'Nombre hors limites');return n;};
 const ids=(a,max)=>{if(!Array.isArray(a)||a.length>max)fail(400,'Liste invalide');const list=a.map(x=>text(x,100));if(new Set(list).size!==list.length)fail(400,'Doublon');return list;};
 const profile=async(e,id)=>{const n=await getNode(e,id);if(n.type!=='skill'||!n.external_id?.startsWith(PROFILE)||!n.metadata.agent_profile)fail(400,'Profil agent requis');return n;};
 const assignment=async(e,id)=>{const n=await getNode(e,id);if(n.type!=='note'||!n.external_id?.startsWith(ASSIGNMENT)||!n.metadata.agent_assignment)fail(400,'Attribution requise');return n;};
 const project=async(e,id)=>{const n=await getNode(e,id);if(n.type!=='project'||['done','archived'].includes(n.status))fail(400,'Projet ouvert requis');return n;};
 const mission=async(e,id)=>{const n=await getNode(e,id);if(n.type!=='task'||!n.external_id?.startsWith('mission:')||!MISSION_KINDS.includes(n.metadata.mission_kind)||['done','archived'].includes(n.status))fail(400,'Mission ouverte requise');await project(e,n.project_id);return n;};
 const wf=async(e,id,m)=>{const n=await getNode(e,id);if(n.type!=='note'||!n.external_id?.startsWith('wf-run-v1:')||n.project_id!==m.project_id||n.metadata.engine_run?.mission_id!==m.id)fail(400,'Exécution de workflow liée à cette mission requise');return n.metadata.engine_run;};
 const profileValue=n=>({id:n.id,title:n.title,revision:n.revision,status:n.status,...n.metadata.agent_profile});
 const value=n=>({id:n.id,title:n.title,project_id:n.project_id,revision:n.revision,updated_at:n.updated_at,...n.metadata.agent_assignment});
 async function once(e,external,data,read,verify){
  const lookup=async()=>{const x=await first(e,'SELECT id,deleted_at FROM nodes WHERE external_id=?',external);if(!x)return null;if(x.deleted_at)fail(409,'Identifiant en corbeille');const n=await read(e,x.id);if(!verify(n))fail(409,'Identifiant déjà attribué à une autre intention');return {node:n,reused:true};};
  const old=await lookup();if(old)return old;
  try{return {node:await createNode(e,{...data,external_id:external},true),reused:false};}
  catch(err){if(err.status!==409)throw err;const raced=await lookup();if(raced)return raced;throw err;}
 }
 async function create(e,a){
  fields(a,['request_id','title','role','kinds','skill_ids','default_budget']);const external=PROFILE+req(a.request_id),title=text(a.title,120),role=text(a.role,1000),kinds=ids(a.kinds,6),skill_ids=ids(a.skill_ids??[],8),default_budget=integer(a.default_budget,100,200000);
  if(!kinds.length||kinds.some(k=>!MISSION_KINDS.includes(k)))fail(400,'Catégories de mission requises');
  for(const id of skill_ids){const n=await getNode(e,id);if(n.type!=='skill'||isAgentNode(n)||n.external_id?.startsWith('wf-template-v1:')||n.status==='archived')fail(400,'Skill ordinaire actif requis');}
  const meta={role,kinds,skill_ids,default_budget};const r=await once(e,external,{type:'skill',title,folder_id:'skills',content:role,metadata:{agent_profile:meta}},profile,n=>n.title===title&&JSON.stringify(n.metadata.agent_profile)===JSON.stringify(meta));return {profile:profileValue(r.node),reused:r.reused};
 }
 async function recommend(e,id){
  const m=await mission(e,id);
  const rows=await all(e,"SELECT id,title,revision,json_extract(metadata,'$.agent_profile.default_budget') AS default_budget FROM nodes WHERE external_id LIKE ? AND deleted_at IS NULL AND status<>'archived' AND EXISTS(SELECT 1 FROM json_each(metadata,'$.agent_profile.kinds') WHERE value=?) ORDER BY title,id LIMIT 21",PROFILE+'%',m.metadata.mission_kind);
  return {mission_id:m.id,kind:m.metadata.mission_kind,candidates:rows.slice(0,20),partial:rows.length>20,notice:'Correspondance déterministe de catégorie, aucune exécution ou attribution automatique.'};
 }
 async function assign(e,a){
  fields(a,['mission_id','agent_id','dependencies','workflow_run_id','budget']);const m=await mission(e,a.mission_id),p=await profile(e,a.agent_id);
  if(p.status==='archived'||!p.metadata.agent_profile.kinds.includes(m.metadata.mission_kind))fail(400,'Agent actif de la catégorie requise');
  const dependencies=ids(a.dependencies??[],8);for(const id of dependencies){const n=await assignment(e,id);if(n.project_id!==m.project_id||n.metadata.agent_assignment.mission_id===m.id||n.metadata.agent_assignment.state==='cancelled')fail(400,'Dépendance active du même projet requise');}
  const workflow_run_id=a.workflow_run_id===undefined||a.workflow_run_id===null?null:text(a.workflow_run_id,100);if(workflow_run_id)await wf(e,workflow_run_id,m);
  const budget=integer(a.budget??p.metadata.agent_profile.default_budget,100,200000);
  const meta={mission_id:m.id,agent_id:p.id,agent_title:p.title,agent_revision:p.revision,role:p.metadata.agent_profile.role,skill_ids:p.metadata.agent_profile.skill_ids,dependencies,workflow_run_id,initial_budget:budget,budget,estimated_used:0,state:'queued',attempts:0,last_action:'assign',last_reason:null,submission:null};
  // Mission is the stable unique key. Dependencies can refer only to existing assignments, so no cycles.
  const r=await once(e,ASSIGNMENT+m.id,{type:'note',title:'Attribution — '+m.title.slice(0,220),project_id:m.project_id,folder_id:'projects',content:'Attribution de mission ; suivre dans Agents.',status:'planned',metadata:{agent_assignment:meta}},assignment,n=>{const x=n.metadata.agent_assignment;return x.agent_id===p.id&&x.initial_budget===budget&&JSON.stringify(x.dependencies)===JSON.stringify(dependencies)&&x.workflow_run_id===workflow_run_id;});return {assignment:value(r.node),reused:r.reused};
 }
 async function blockers(e,r){
  const out=[];for(const id of r.dependencies){try{const n=await assignment(e,id);if(n.metadata.agent_assignment.state!=='approved')out.push({id,state:n.metadata.agent_assignment.state});}catch(err){if(err.status!==404)throw err;out.push({id,state:'missing'});}}return out;
 }
 async function detail(e,id){const n=await assignment(e,id);return {...value(n),blockers:await blockers(e,n.metadata.agent_assignment),notice:'Budget et consommation déclarée : estimation, pas de mesure de tokens ChatGPT.'};}
 async function change(e,a,owner=false){
  fields(a,['id','revision','action','reason','confirmed','report_id','estimated_tokens','budget']);const n=await assignment(e,a.id),r=structuredClone(n.metadata.agent_assignment),action=a.action;
  if(n.revision!==a.revision)fail(409,'Attribution modifiée : recharger');if(a.confirmed!==true)fail(400,'Confirmation requise');if(['approved','cancelled'].includes(r.state))fail(409,'Attribution définitive');
  if(['approve','reject','budget'].includes(action)&&!owner)fail(403,'Réservé au propriétaire depuis le site');
  const reason=text(a.reason,500);
  if(action==='cancel')r.state='cancelled';
  else if(action==='budget'){const b=integer(a.budget,100,200000);if(b<r.estimated_used)fail(400,'Budget inférieur à la consommation déclarée');r.budget=b;}
  else {
   const m=await mission(e,r.mission_id);
   if(action==='start'){
    if(r.state!=='queued'||r.attempts>=5)fail(409,'Démarrage indisponible (5 tentatives maximum)');
    if((await blockers(e,r)).length)fail(409,'Dépendances non approuvées');
    const p=await profile(e,r.agent_id);if(p.status==='archived')fail(409,'Profil archivé');
    if(r.estimated_used>=r.budget)fail(409,'Budget épuisé');r.attempts++;r.state='running';
   }else if(action==='submit'){
    if(r.state!=='running')fail(409,'Attribution en cours requise');
    const report=await getNode(e,a.report_id);if(report.type!=='report'||report.project_id!==n.project_id||report.metadata.mission_id!==m.id||report.status==='archived')fail(400,'Rapport de cette mission requis');
    const tokens=integer(a.estimated_tokens,0,2000000);r.estimated_used+=tokens;r.submission={report_id:report.id,report_revision:report.revision,estimated_tokens:tokens};r.state='review';
   }else if(action==='approve'||action==='reject'){
    if(r.state!=='review')fail(409,'Soumission en attente requise');
    if(action==='approve'){
     if(r.estimated_used>r.budget)fail(409,'Budget dépassé : révision du budget propriétaire requise');
     if((await blockers(e,r)).length)fail(409,'Dépendances non approuvées');
     const report=await getNode(e,r.submission.report_id);if(report.revision!==r.submission.report_revision||report.status==='archived')fail(409,'Rapport modifié : refuser et soumettre à nouveau');
     if(r.workflow_run_id&&(await wf(e,r.workflow_run_id,m)).state!=='done')fail(409,'Workflow lié non terminé');
     r.state='approved';
    }else{r.state='queued';r.submission=null;}
   }else fail(400,'Action inconnue');
  }
  r.last_action=action;r.last_reason=reason;const status=({queued:'planned',running:'active',review:'waiting',approved:'done',cancelled:'archived'})[r.state];
  return value(await updateNode(e,n.id,{revision:n.revision,status,metadata:{...n.metadata,agent_assignment:r}},true));
 }
 async function board(e,offset=0){
  integer(offset,0,10000);const query=prefix=>all(e,"SELECT id,title,revision,status,project_id,updated_at,metadata FROM nodes WHERE external_id LIKE ? AND deleted_at IS NULL ORDER BY updated_at DESC,id LIMIT 21 OFFSET ?",prefix+'%',offset);
  const [p,a]=await Promise.all([query(PROFILE),query(ASSIGNMENT)]);
  return {profiles:p.slice(0,20).map(n=>{const m=JSON.parse(n.metadata).agent_profile;return {id:n.id,title:n.title,revision:n.revision,kinds:m.kinds,default_budget:m.default_budget};}),assignments:a.slice(0,20).map(n=>{const m=JSON.parse(n.metadata).agent_assignment;return {id:n.id,title:n.title,revision:n.revision,project_id:n.project_id,state:m.state,agent_title:m.agent_title,budget:m.budget,estimated_used:m.estimated_used};}),next_offset:p.length>20||a.length>20?offset+20:null};
 }
 async function history(e,id,offset=0){await assignment(e,id);integer(offset,0,10000);const rows=await all(e,"SELECT id,happened_at,action,snapshot FROM history WHERE entity_id=? AND entity_type='node' ORDER BY id DESC LIMIT 21 OFFSET ?",id,offset);return {events:rows.slice(0,20).map(x=>{const s=JSON.parse(x.snapshot),a=s.metadata.agent_assignment;return {id:x.id,at:x.happened_at,action:x.action,transition:a.last_action,state:a.state,reason:a.last_reason,revision:s.revision,budget:a.budget,estimated_used:a.estimated_used,submission:a.submission};}),next_offset:rows.length>20?offset+20:null};}
 return {create,recommend,assign,change,detail,board,history,readProfile:async(e,id)=>profileValue(await profile(e,id))};
}
