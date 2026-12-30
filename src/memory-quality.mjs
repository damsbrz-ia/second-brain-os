import {isAgentNode} from './agent-orchestrator.mjs';
import {isEngineNode} from './workflow-engine.mjs';
// V0.18: deterministic, local concept expansion; no model, embedding, or network calls.
const concepts=[
 ['sauvegarde','backup','copie de secours'],['restauration','restore','récupération'],
 ['rendez-vous','agenda','calendrier','appointment'],['échéance','deadline','date limite'],
 ['compétence','skill','savoir-faire'],['tâche','task','action'],
 ['rapport','report','compte rendu'],['connaissance','knowledge','savoir'],
 ['sécurité','security','protection'],['authentification','login','connexion'],
 ['recherche','search','retrieval'],['document','fichier','file'],
 ['performance','optimisation','optimization'],['déploiement','deployment','mise en production'],
 ['doublon','duplicate','duplicata'],['confidentialité','privacy'],
 ['automatisation','automation','workflow'],['erreur','bug','défaut'],
 ['facture','invoice','facturation'],['budget','coût','cost']
];
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const quoted=s=>'"'+s+'"*';
const keyOf=s=>normalize(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const aliases=new Map();
for(const group of concepts)for(const term of group)aliases.set(keyOf(term),group);
const stop=new Set(['le','la','les','de','du','des','un','une','et','ou','en','dans','pour','avec','sur','par','au','aux','mon','mes','ma','comment','quel','quelle','quels','quelles','est','ce','ces']);
export function conceptQuery(q,any=false){
 const original=keyOf(String(q)).split(' ').filter(t=>t.length>=2).slice(0,8).map(x=>x.slice(0,60));
 const units=[];
 for(let i=0;i<original.length;){
  let group,term=original[i],width=1;
  for(let size=Math.min(3,original.length-i);size>=1;size--){
   const candidate=original.slice(i,i+size).join(' ');
   if(aliases.has(candidate)){group=aliases.get(candidate);term=candidate;width=size;break;}
  }
  units.push({term,group});i+=width;
 }
 const useful=units.filter(x=>x.group||!stop.has(x.term));
 const words=useful.length?useful:units;
 const groups=words.map(({term,group})=>'('+[...new Set([quoted(term),...(group||[]).map(a=>quoted(keyOf(a)))])].join(' OR ')+')');
 return [...new Set(groups)].join(any?' OR ':' AND ');
}
const types=['knowledge','skill','decision','report'];
export function qualityService({all,run,fail,getNode}){
 async function review(env,key){
  const n=await getNode(env,key);
  if(!types.includes(n.type))fail(400,'Type de mémoire non pris en charge');
  const rows=await all(env,`SELECT id,title,type,revision,updated_at,substr(content,1,240) AS excerpt,
   substr(CAST(json_extract(metadata,'$.source') AS TEXT),1,160) AS source,substr(CAST(json_extract(metadata,'$.reliability') AS TEXT),1,40) AS reliability,
   CASE WHEN content=? AND project_id IS ? THEN 'identical_content' ELSE 'variant' END AS reason
   FROM nodes WHERE id<>? AND type=? AND lower(trim(title))=lower(trim(?)) AND deleted_at IS NULL AND status<>'archived'
   ORDER BY (content=? AND project_id IS ?) DESC,updated_at DESC,id LIMIT 11`,n.content,n.project_id,n.id,n.type,n.title,n.content,n.project_id);
  const page=rows.slice(0,10),numbers=text=>[...new Set((text.match(/\d+(?:[.,]\d+)?/g)||[]).slice(0,20))].slice(0,5);
  const ownNumbers=numbers(n.content.slice(0,240));
  return {duplicates:page.filter(r=>r.reason==='identical_content'&&n.type!=='report'&&n.status!=='archived'&&n.content.trim()),
   variants:page.filter(r=>r.reason==='variant').map(r=>{const values=numbers(r.excerpt);return {...r,number_difference:ownNumbers.length&&values.length&&JSON.stringify(ownNumbers.slice().sort())!==JSON.stringify(values.slice().sort())?{current:ownNumbers,candidate:values}:null};}),partial:rows.length>10,
   reviewed_at:typeof n.metadata.memory_reviewed_at==='string'?n.metadata.memory_reviewed_at:null,
   archived_into:typeof n.metadata.memory_archived_into==='string'?n.metadata.memory_archived_into:null};
 }
 async function markReviewed(env,a){
  if(a.confirmed!==true||!Number.isSafeInteger(a.revision)||a.revision<1)fail(400,'Confirmation et révision requises');
  const n=await getNode(env,a.id);
  if(isAgentNode(n)||isEngineNode(n)||!types.includes(n.type)||n.status==='archived')fail(400,'Fiche active de mémoire requise');
  const date=new Date().toISOString();
  const r=await run(env,`UPDATE nodes SET metadata=json_set(metadata,'$.memory_reviewed_at',?),updated_at=?,revision=revision+1
   WHERE id=? AND revision=? AND deleted_at IS NULL AND status<>'archived'`,date,date,n.id,a.revision);
  if(!r.meta.changes)fail(409,'Fiche modifiée : recharge avant validation');
  return {id:n.id,revision:a.revision+1,reviewed_at:date,notice:'Relecture déclarée ; fiabilité inchangée.'};
 }
 async function consolidate(env,a){
  if(a.confirmed!==true||a.id===a.keep_id||!Number.isSafeInteger(a.revision)||!Number.isSafeInteger(a.keep_revision)||a.revision<1||a.keep_revision<1)fail(400,'Deux fiches distinctes, révisions et confirmation requises');
  const n=await getNode(env,a.id),k=await getNode(env,a.keep_id);
  if(n.revision!==a.revision||k.revision!==a.keep_revision)fail(409,'Fiche modifiée : compare à nouveau');
  if(isAgentNode(n)||isEngineNode(n)||isAgentNode(k)||isEngineNode(k)||!types.slice(0,3).includes(n.type)||n.type!==k.type||n.status==='archived'||k.status==='archived'||n.project_id!==k.project_id||!n.content.trim()||n.content!==k.content)fail(400,'Seuls les doublons stricts de contenu du même type et projet peuvent être regroupés');
  const r=await run(env,`UPDATE nodes AS n SET status='archived',metadata=json_set(metadata,'$.memory_archived_into',?),updated_at=?,revision=revision+1
   WHERE id=? AND revision=? AND deleted_at IS NULL AND status<>'archived'
   AND EXISTS(SELECT 1 FROM nodes k WHERE k.id=? AND k.revision=? AND k.deleted_at IS NULL AND k.status<>'archived'
   AND k.type=n.type AND k.project_id IS n.project_id AND k.content=n.content AND lower(trim(k.title))=lower(trim(n.title)))`,k.id,new Date().toISOString(),n.id,a.revision,k.id,a.keep_revision);
  if(!r.meta.changes)fail(409,'Titres différents ou fiches modifiées : compare à nouveau');
  return {id:n.id,keep_id:k.id,revision:a.revision+1,status:'archived',notice:'Doublon archivé, contenu, métadonnées et liens conservés sur sa fiche. Aucun transfert ni suppression.'};
 }
 return {review,markReviewed,consolidate};
}
