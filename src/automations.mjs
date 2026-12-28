import {reviewColumns,reviewFlags} from './memory-autonomy.mjs';
// Aucune requête externe ni modèle payant ; SQL borné et idempotent.
export const CRON='7 * * * *';
const HOUR=3600000;
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function maintain(env,scheduledTime){
 if(!Number.isFinite(scheduledTime))throw new Error('Invalid scheduled time');
 const slot=Math.floor(scheduledTime/HOUR)*HOUR, at=new Date().toISOString();
 const stale=new Date(scheduledTime-90*86400000).toISOString();
 // Keyset cursor across all live nodes; wrap at the end. Max 25 per invocation.
 // Each record checks indexed duplicate title, explicit project link and one stale suggestion.
 await env.DB.prepare(`
 WITH previous AS (SELECT coalesce((SELECT cursor FROM automation_runs ORDER BY slot DESC LIMIT 1),'') AS cursor),
 page AS MATERIALIZED (
 SELECT n.id,n.type,n.title,n.updated_at,n.project_id,n.status,n.tags,n.metadata,n.content
 FROM nodes n WHERE n.id>(SELECT cursor FROM previous) AND n.deleted_at IS NULL ORDER BY n.id LIMIT 25
 ), flags AS (
 SELECT n.id,n.type,
 CASE WHEN n.type IN ('knowledge','skill','decision') AND n.status<>'archived' AND n.updated_at<? THEN 1 ELSE 0 END AS stale,
 CASE WHEN n.type='appointment' AND n.status NOT IN ('done','archived') AND json_extract(n.metadata,'$.end')<? THEN 1 ELSE 0 END AS past_appointment,
 EXISTS(SELECT 1 FROM nodes d WHERE d.type=n.type AND lower(trim(d.title))=lower(trim(n.title)) AND d.deleted_at IS NULL AND d.status<>'archived' AND n.status<>'archived' AND d.id<>n.id) AS duplicate,
 EXISTS(SELECT 1 FROM nodes p WHERE p.id=n.project_id AND p.type='project' AND p.deleted_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM relations r WHERE r.source_id=n.id AND r.target_id=p.id AND r.type='belongs_to')) AS missing_link,
 EXISTS(SELECT 1 FROM relations r JOIN nodes t ON t.id=r.target_id WHERE r.source_id=n.id
 AND r.type='shared_tag' AND r.status='suggested' AND t.deleted_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM json_each(n.tags) a JOIN json_each(t.tags) b ON a.value=b.value)) AS stale_suggestion,
 ${reviewColumns}
 FROM page n
 )
 INSERT OR IGNORE INTO automation_runs(slot,completed_at,cursor,scanned,findings)
 SELECT ?,?,CASE WHEN (SELECT count(*) FROM page)<25 THEN '' ELSE (SELECT max(id) FROM page) END,
 (SELECT count(*) FROM page),
 coalesce((SELECT json_group_array(json_object('id',id,'type',type,'stale',stale,'past_appointment',past_appointment,'duplicate',duplicate,'missing_link',missing_link,'stale_suggestion',stale_suggestion,${Object.keys(reviewFlags).map(k=>"'"+k+"',"+k).join(',')}))
 FROM flags WHERE stale OR past_appointment OR duplicate OR missing_link OR stale_suggestion OR ${Object.keys(reviewFlags).join(" OR ")}),'[]')
 WHERE ? > coalesce((SELECT max(slot) FROM automation_runs),-1)
 `).bind(stale,at,slot,at,slot).run();
}
export async function automationStatus(env){
 const r=await env.DB.prepare('SELECT slot,completed_at,scanned,findings,repaired FROM automation_runs ORDER BY slot DESC LIMIT 10').bind().all();
 return {schedule_utc:CRON,batch_limit:25,retention_days:30,runs:r.results.map(x=>({...x,findings:JSON.parse(x.findings)})),notice:'Lots partiels ; un signalement n’est pas une preuve d’erreur. Aucun rapport d’avancement inventé. Time Travel D1 est distinct du journal.'};
}
async function rawBody(req,max){
 const reader=req.body?.getReader();if(!reader)return null;
 const chunks=[];let len=0;
 for(;;){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>max){await reader.cancel();return null;}chunks.push(value);}
 const bytes=new Uint8Array(len);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.byteLength;}return bytes;
}
export async function githubWebhook(req,env){
 // Désactivé tant que le propriétaire n'a pas choisi un dépôt précis ET un secret.
 const secret=env.GITHUB_WEBHOOK_SECRET, approved=env.GITHUB_REPOSITORY_ID;
 if(typeof secret!=='string'||secret.length<32||typeof approved!=='string'||!/^\d{1,20}$/.test(approved))return json({error:'Webhook non configuré'},404);
 if(req.method!=='POST')return json({error:'POST requis'},405);
 const sig=req.headers.get('X-Hub-Signature-256')||'';
 if(!/^sha256=[0-9a-f]{64}$/.test(sig))return json({error:'Signature invalide'},401);
 const bytes=await rawBody(req,200000);if(!bytes)return json({error:'Corps absent ou trop volumineux'},413);
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 const signature=Uint8Array.from(sig.slice(7).match(/../g),x=>parseInt(x,16));
 if(!await crypto.subtle.verify('HMAC',key,signature,bytes))return json({error:'Signature invalide'},401);
 let data;try{data=JSON.parse(new TextDecoder().decode(bytes));}catch{return json({error:'JSON invalide'},400);}
 const repo=data?.repository;
 if(!Number.isSafeInteger(repo?.id)||String(repo.id)!==approved)return json({error:'Dépôt non autorisé'},403);
 const event=req.headers.get('X-GitHub-Event');
 if(event==='ping')return json({ok:true,event:'ping'});
 if(event!=='push')return json({error:'Événement non pris en charge'},400);
 const delivery=req.headers.get('X-GitHub-Delivery')||'',name=repo.full_name,ref=data.ref,sha=data.after;
 if(!/^[a-f0-9-]{36}$/i.test(delivery)||typeof name!=='string'||!/^[-\w.]{1,100}\/[-\w.]{1,100}$/.test(name)||typeof ref!=='string'||!ref.startsWith('refs/heads/')||ref.length>250||typeof sha!=='string'||!(/^[a-f0-9]{40}$/.test(sha))||/^0+$/.test(sha)||data.deleted===true)return json({error:'Push non pris en charge'},400);
 // Le nom ancien est uniquement un garde-fou contre doublon, sans import automatique de projets historiques.
 const external='github-id:'+approved;
 const conflict=await env.DB.prepare("SELECT id FROM nodes WHERE (external_id=? AND (type<>'project' OR deleted_at IS NOT NULL)) OR (lower(external_id)=lower(?) AND external_id<>?) LIMIT 1").bind(external,'github:'+name,external).first();
 if(conflict)return json({error:'Projet existant ou archivé : association manuelle nécessaire'},409);
 const at=new Date().toISOString();
 const result=await env.DB.prepare('INSERT OR IGNORE INTO github_events(delivery_id,repository_id,repository_name,ref,commit_sha,received_at,project_external_id) SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM nodes WHERE (external_id=? AND (type<>\'project\' OR deleted_at IS NOT NULL)) OR (lower(external_id)=lower(?) AND external_id<>?))').bind(delivery.toLowerCase(),approved,name,ref,sha,at,external,external,'github:'+name,external).run();
 if(!result.meta.changes){
  const found=await env.DB.prepare('SELECT delivery_id FROM github_events WHERE delivery_id=? OR (repository_id=? AND ref=? AND commit_sha=?) LIMIT 1').bind(delivery.toLowerCase(),approved,ref,sha).first();
  if(!found)return json({error:'Association modifiée : réessayer après vérification'},409);
 }
 return json({ok:true,duplicate:!result.meta.changes},result.meta.changes?201:200);
}
