// Widget credential is distinct from REST/MCP credentials. Only aggregate counts and a bounded anonymous graph leave the server.
const enc=new TextEncoder();
const hash=async(token,env)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('sb-widget-v1\0'+env.OWNER_TOKEN+'\0'+token))),b=>b.toString(16).padStart(2,'0')).join('');
const db=(env,s,...a)=>env.DB.prepare(s).bind(...a);
const first=(env,s,...a)=>db(env,s,...a).first(),all=async(env,s,...a)=>(await db(env,s,...a).all()).results;
const count=(rows,t)=>rows.filter(r=>r.type===t).reduce((a,r)=>a+Number(r.total),0);
const TYPES=['project','knowledge','skill','appointment','document','goal','task','decision','report','note'];
const LIMIT=240,EDGE_LIMIT=360;
function seed(id){let n=2166136261;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
export function projectPoints(rows){
 return rows.map(({id,type,importance})=>{
  const h=seed(id),index=Math.max(0,TYPES.indexOf(type)),angle=index/TYPES.length*Math.PI*2+(h%1000/1000-.5)*.8,r=.22+((h>>>10)%1000)/1000*.7;
  return {x:Math.round((.5+Math.cos(angle)*r*.47)*1000),y:Math.round((.5+Math.sin(angle)*r*.43)*1000),type,importance};
 });
}
export async function widgetManagement(env,method){
 if(method==='GET'){const row=await first(env,'SELECT created_at FROM widget_access WHERE id=1');return {configured:!!row,created_at:row?.created_at??null};}
 if(method==='DELETE'){await db(env,'DELETE FROM widget_access WHERE id=1').run();return {configured:false};}
 if(method==='POST'){
  const token='sbwg_'+Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  await db(env,'INSERT INTO widget_access VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET token_hash=excluded.token_hash,created_at=excluded.created_at',await hash(token,env),new Date().toISOString()).run();
  return {configured:true,token};
 }
 return null;
}
export async function widgetData(env,token,equals){
 if(!/^sbwg_[0-9a-f]{64}$/.test(token||'')||typeof env.OWNER_TOKEN!=='string'||env.OWNER_TOKEN.length<32)return null;
 const stored=await first(env,'SELECT token_hash FROM widget_access WHERE id=1');
 if(!stored||!equals(await hash(token,env),stored.token_hash))return null;
 const rows=await all(env,'SELECT type,status,count(*) AS total FROM nodes WHERE deleted_at IS NULL GROUP BY type,status');
 const total=rows.reduce((a,r)=>a+Number(r.total),0);
 const points=await all(env,'SELECT id,type,importance FROM nodes WHERE deleted_at IS NULL ORDER BY importance DESC,id LIMIT ?',LIMIT);
 const indices=new Map(points.map((p,i)=>[p.id,i]));
 const links=points.length?await all(env,`WITH selected AS (SELECT id FROM nodes WHERE deleted_at IS NULL ORDER BY importance DESC,id LIMIT ?)
 SELECT source_id,target_id FROM relations WHERE status='confirmed' AND source_id IN (SELECT id FROM selected) AND target_id IN (SELECT id FROM selected) ORDER BY source_id,target_id LIMIT ?`,LIMIT,EDGE_LIMIT+1):[];
 return {updated_at:new Date().toISOString(),counts:{total,projects:count(rows,'project'),knowledge:count(rows,'knowledge'),skills:count(rows,'skill'),documents:count(rows,'document'),reports:count(rows,'report'),open_tasks:rows.filter(r=>r.type==='task'&&!['done','archived'].includes(r.status)).reduce((a,r)=>a+Number(r.total),0)},galaxy:{points:projectPoints(points),links:links.slice(0,EDGE_LIMIT).filter(e=>indices.has(e.source_id)&&indices.has(e.target_id)).map(e=>[indices.get(e.source_id),indices.get(e.target_id)]),partial:points.length<total||links.length>EDGE_LIMIT}};
}
