import {parisDay} from './usage.mjs';
const DAY=86400000;
export const REVIEW_TYPES=['project','knowledge','skill','decision','note','document','goal','task','appointment','report'];
// Fixed SQL expressions (not derived from user input). A missing field is a prompt to review,
// not evidence that the underlying knowledge is false or that a competence is absent.
const blank=k=>`(coalesce(json_type(n.metadata,'$.${k}'),'')<>'text' OR trim(coalesce(json_extract(n.metadata,'$.${k}'),''))='')`;
const peers=`SELECT target_id AS peer FROM relations WHERE source_id=n.id AND status='confirmed'
 UNION SELECT source_id FROM relations WHERE target_id=n.id AND status='confirmed'
 UNION SELECT n.project_id
 UNION SELECT id FROM nodes WHERE project_id=n.id AND deleted_at IS NULL AND n.type='project'`;
const hasType=t=>`EXISTS(SELECT 1 FROM (${peers}) l JOIN nodes p ON p.id=l.peer WHERE p.type='${t}' AND p.deleted_at IS NULL AND p.status<>'archived')`;
export const reviewFlags={
 stale_memory:"n.type IN ('knowledge','skill','decision','report') AND julianday(n.updated_at)<julianday('now','-90 days')",
 exact_duplicate:"n.type IN ('knowledge','skill','decision') AND trim(n.content)<>'' AND EXISTS(SELECT 1 FROM nodes d WHERE d.type=n.type AND lower(trim(d.title))=lower(trim(n.title)) AND d.deleted_at IS NULL AND d.status<>'archived' AND d.id<>n.id AND d.project_id IS n.project_id AND d.content=n.content)",
 empty_content:"trim(n.content)=''",
 missing_source:`n.type='knowledge' AND ${blank('source')}`,
 missing_validation:`n.type='skill' AND ${blank('validation')}`,
 missing_version:`n.type='skill' AND ${blank('version')}`,
 divergent_title:"n.type IN ('knowledge','skill','decision') AND EXISTS(SELECT 1 FROM nodes d WHERE d.type=n.type AND lower(trim(d.title))=lower(trim(n.title)) AND d.deleted_at IS NULL AND d.status<>'archived' AND d.id<>n.id AND d.content<>n.content)",
 project_no_skill:`n.type='project' AND NOT ${hasType('skill')}`,
 project_no_knowledge:`n.type='project' AND NOT ${hasType('knowledge')}`,
 unlinked:`n.project_id IS NULL AND NOT EXISTS(SELECT 1 FROM (${peers}) l JOIN nodes p ON p.id=l.peer WHERE p.deleted_at IS NULL AND p.status<>'archived')`
};
export const reviewColumns=Object.entries(reviewFlags).map(([k,v])=>`CASE WHEN n.status<>'archived' AND (${v}) THEN 1 ELSE 0 END AS ${k}`).join(',\n');
export function autonomyService({all,first,fail}){
 const rev=async e=>(await first(e,'SELECT revision FROM backup_revision WHERE id=1')).revision;
 async function review(e,a={}){
  const type=a.type??'',after=a.after??'',wanted=a.revision,limit=a.limit??25;
  if((type&&!REVIEW_TYPES.includes(type))||typeof after!=='string'||after.length>100||!Number.isInteger(limit)||limit<1||limit>25||wanted!==undefined&&(typeof wanted!=='string'||!wanted||wanted.length>100)||after&&!wanted)fail(400,'Page de révision invalide');
  const revision=await rev(e);if(wanted&&wanted!==revision)fail(409,'Mémoire modifiée : recommence la révision.');
  const rows=await all(e,`WITH page AS MATERIALIZED (SELECT id,type,title,content,metadata,project_id,status,updated_at FROM nodes WHERE deleted_at IS NULL AND status<>'archived' AND id>? ${type?'AND type=?':''} ORDER BY id LIMIT ?)
 SELECT n.id,n.type,n.title,n.updated_at,${reviewColumns},
 CASE WHEN n.type='skill' THEN (SELECT count(*) FROM (SELECT p.id FROM (${peers}) l JOIN nodes p ON p.id=l.peer WHERE p.type='project' AND p.deleted_at IS NULL AND p.status<>'archived' LIMIT 26)) ELSE NULL END AS project_count
 FROM page n ORDER BY n.id`,after,...(type?[type]:[]),limit+1);
  if(await rev(e)!==revision)fail(409,'Mémoire modifiée : recommence la révision.');
  return {revision,next:rows.length>limit?rows[limit-1].id:null,rows:rows.slice(0,limit).map(r=>({id:r.id,type:r.type,title:r.title,updated_at:r.updated_at,flags:Object.keys(reviewFlags).filter(k=>r[k]===1),...(r.type==='skill'?{project_count:Math.min(r.project_count,25),project_count_partial:r.project_count>25}:{})})),notice:'Analyse structurelle par page, sans diagnostic de vérité ni exécution. Les associations confirmées ou projet explicite sont seules prises en compte ; une absence de lien ne signifie pas une compétence absente.'};
 }
 return {review};
}
export async function recordEvolution(env,scheduledTime){
 if(!Number.isFinite(scheduledTime))throw Error('Date invalide');
 const day=parisDay(new Date(scheduledTime)),old=parisDay(new Date(scheduledTime-29*DAY));
 if(await env.DB.prepare('SELECT day FROM memory_evolution WHERE day=?').bind(day).first())return;
 // One coherent statement; stable caps, never compare incomplete snapshots as exact totals.
 await env.DB.prepare(`WITH ns AS MATERIALIZED (SELECT id,type FROM nodes WHERE deleted_at IS NULL ORDER BY id LIMIT 5001),
 es AS MATERIALIZED (SELECT r.status FROM relations r JOIN nodes a ON a.id=r.source_id JOIN nodes b ON b.id=r.target_id
 WHERE a.deleted_at IS NULL AND b.deleted_at IS NULL AND r.status IN ('confirmed','suggested') AND (r.type<>'shared_tag' OR r.status<>'suggested' OR EXISTS(SELECT 1 FROM json_each(a.tags) x JOIN json_each(b.tags) y ON x.value=y.value)) ORDER BY r.id LIMIT 10001),
 grouped AS (SELECT type,count(*) AS total FROM (SELECT type FROM ns LIMIT 5000) GROUP BY type)
 INSERT OR IGNORE INTO memory_evolution(day,recorded_at,node_count,confirmed_count,suggested_count,counts,partial)
 SELECT ?,?,min((SELECT count(*) FROM ns),5000),coalesce((SELECT sum(status='confirmed') FROM (SELECT status FROM es LIMIT 10000)),0),coalesce((SELECT sum(status='suggested') FROM (SELECT status FROM es LIMIT 10000)),0),
 coalesce((SELECT json_group_object(type,total) FROM grouped),'{}'),(SELECT count(*) FROM ns)>5000 OR (SELECT count(*) FROM es)>10000
 WHERE ?>=coalesce((SELECT max(day) FROM memory_evolution),'')`).bind(day,new Date().toISOString(),day).run();
 await env.DB.prepare('DELETE FROM memory_evolution WHERE day<?').bind(old).run();
}
export async function evolutionHistory(env){
 const rows=(await env.DB.prepare('SELECT * FROM memory_evolution ORDER BY day DESC LIMIT 30').bind().all()).results.map(r=>({...r,partial:!!r.partial,counts:JSON.parse(r.counts)}));
 return {rows,timezone:'Europe/Paris',notice:'Instantanés au premier Cron réussi du jour. Plafonds 5 000 fiches et 10 000 liens ; aucun historique antérieur reconstruit. Les instantanés partiels ne permettent pas un calcul exact de croissance.'};
}
