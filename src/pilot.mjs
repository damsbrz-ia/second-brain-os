import {parisDay} from './usage.mjs';
import {clip,jsonChars} from './token-optimizer.mjs';
const DAY=86400000;
const active="deleted_at IS NULL AND status NOT IN ('done','archived')";
const all=async(e,sql,...a)=>(await e.DB.prepare(sql).bind(...a).all()).results;
const first=(e,sql,...a)=>e.DB.prepare(sql).bind(...a).first();
const datefield="json_extract(metadata,'$.deadline')";
const validDate="typeof(deadline)='text' AND deadline GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND date(deadline,'+0 days')=deadline";
const summaryFields='id,title,type,status,importance,project_id,revision';
const sqlBase=`WITH raw AS (SELECT ${summaryFields},updated_at,${datefield} AS deadline FROM nodes WHERE ${active} AND type IN ('project','task','goal')), ranked AS (SELECT *, CASE WHEN NOT coalesce((${validDate}),0) THEN CASE WHEN deadline IS NULL OR deadline='' THEN 'undated' ELSE 'invalid' END WHEN deadline<? THEN 'overdue' WHEN deadline=? THEN 'today' WHEN deadline<=? THEN 'upcoming' ELSE 'later' END AS urgency FROM raw)`;
const order="CASE urgency WHEN 'overdue' THEN 0 WHEN 'today' THEN 1 WHEN 'upcoming' THEN 2 WHEN 'later' THEN 4 WHEN 'invalid' THEN 5 ELSE 3 END, importance DESC, CASE WHEN urgency IN ('overdue','today','upcoming','later') THEN deadline END, updated_at DESC,id";
const safeItem=r=>({...r,title:clip(r.title,120),...(r.urgency==='invalid'?{deadline:null}:{} )});
const n=v=>Number(v)||0;
// Read-only snapshot. Results are derived from indexed facts, not an external model.
export async function pilotBriefing(env,args,policy,date=new Date()){
 const days=args.days??7,day=parisDay(date),endDate=new Date(day+'T00:00:00Z');endDate.setUTCDate(endDate.getUTCDate()+days-1);
 const through=endDate.toISOString().slice(0,10),time=date.toISOString(),appointmentThrough=new Date(date.getTime()+days*DAY).toISOString();
 const max=Math.min(policy.limit,10),projectMax=Math.min(max,6),slots=[day,day,through];
 const [counts,priorities,goals,projects,appointments,appointmentCount]=await Promise.all([
  all(env,sqlBase+" SELECT type,urgency,count(*) AS total FROM ranked GROUP BY type,urgency",...slots),
  all(env,sqlBase+` SELECT ${summaryFields},deadline,urgency FROM ranked WHERE type IN ('task','project') ORDER BY ${order} LIMIT ?`,...slots,max+1),
  all(env,sqlBase+` SELECT ${summaryFields},deadline,urgency FROM ranked WHERE type='goal' ORDER BY ${order} LIMIT ?`,...slots,max+1),
  all(env,sqlBase+`, picked AS (SELECT ${summaryFields},deadline,urgency,row_number() OVER (ORDER BY ${order}) AS rank FROM ranked WHERE type='project' ORDER BY rank LIMIT ?)
 SELECT picked.*,
 (SELECT count(*) FROM nodes t WHERE t.project_id=picked.id AND t.type='task' AND t.deleted_at IS NULL) AS tasks_total,
 (SELECT count(*) FROM nodes t WHERE t.project_id=picked.id AND t.type='task' AND t.deleted_at IS NULL AND t.status='done') AS tasks_done,
 (SELECT count(*) FROM nodes t WHERE t.project_id=picked.id AND t.type='task' AND t.deleted_at IS NULL AND t.status NOT IN ('done','archived')) AS tasks_open,
 ${['knowledge','skill','decision','report'].map(kind=>`(EXISTS(SELECT 1 FROM nodes k WHERE k.project_id=picked.id AND k.type='${kind}' AND k.deleted_at IS NULL AND k.status<>'archived') OR EXISTS(SELECT 1 FROM relations r JOIN nodes k ON k.id=r.target_id WHERE r.source_id=picked.id AND r.status='confirmed' AND k.type='${kind}' AND k.deleted_at IS NULL AND k.status<>'archived') OR EXISTS(SELECT 1 FROM relations r JOIN nodes k ON k.id=r.source_id WHERE r.target_id=picked.id AND r.status='confirmed' AND k.type='${kind}' AND k.deleted_at IS NULL AND k.status<>'archived')) AS has_${kind}`).join(',')}
 FROM picked ORDER BY rank`,...slots,projectMax+1),
  all(env,`SELECT ${summaryFields},json_extract(metadata,'$.start') AS start,json_extract(metadata,'$.end') AS end FROM nodes WHERE ${active} AND type='appointment' AND json_extract(metadata,'$.end')>? AND json_extract(metadata,'$.start')<? ORDER BY json_extract(metadata,'$.start'),id LIMIT ?`,time,appointmentThrough,Math.min(max,6)+1),
  first(env,`SELECT count(*) AS total FROM nodes WHERE ${active} AND type='appointment' AND json_extract(metadata,'$.end')>? AND json_extract(metadata,'$.start')<?`,time,appointmentThrough)
 ]);
 const totals={projects:0,tasks:0,goals:0,overdue:0,today:0,upcoming:0,undated:0,invalid:0,appointments:n(appointmentCount.total)};
 for(const c of counts){totals[c.type+'s']+=n(c.total);if(Object.hasOwn(totals,c.urgency))totals[c.urgency]+=n(c.total);}
 const recommended=r=>r.urgency==='overdue'?'review_overdue':r.urgency==='today'||r.urgency==='upcoming'?'prepare_deadline':r.status==='waiting'?'review_blocker':r.urgency==='invalid'?'correct_deadline':r.urgency==='undated'?'set_deadline':'review_priority';
 const projectItem=r=>{const {has_knowledge,has_skill,has_decision,has_report,tasks_total,tasks_done,tasks_open,rank,...item}=safeItem(r);const missing=Object.entries({knowledge:has_knowledge,skill:has_skill,decision:has_decision,report:has_report}).filter(([,v])=>!v).map(([k])=>k);return {...item,tasks_total,tasks_done,tasks_open,progress:tasks_total?Math.round(tasks_done*100/tasks_total):null,missing_links:missing,suggested_mission_kind:tasks_total===0?'organization':missing.includes('knowledge')?'research':'organization',suggestion:tasks_total===0?'plan_tasks':missing.length?'review_links':tasks_open?'review_tasks':'review_project_status'};};
 const raw={priorities:priorities.slice(0,max).map(r=>({...safeItem(r),suggestion:recommended(r)})),goals:goals.slice(0,max).map(r=>({...safeItem(r),suggestion:recommended(r)})),projects:projects.slice(0,projectMax).map(projectItem),appointments:appointments.slice(0,Math.min(max,6)).map(safeItem)};
 const result={day,through,timezone:'Europe/Paris',appointment_through:appointmentThrough,mode:policy.mode,max_chars:policy.max_chars,totals,priorities:[],goals:[],projects:[],appointments:[],truncated:{priorities:false,goals:false,projects:false,appointments:false},notice:'Lecture seule. Échéances déclarées, suggestions non exécutées. Liens absents ≠ connaissances absentes. Progression = tâches terminées / toutes tâches non supprimées.'};
 const sourceCounts={priorities:totals.projects+totals.tasks,goals:totals.goals,projects:totals.projects,appointments:totals.appointments};
 // Reserve the conservative false (longer than true) flags before packing fairly.
 const keys=Object.keys(raw),blocked=new Set();
 for(let i=0;i<max;i++)for(const key of keys){
  if(blocked.has(key)||!raw[key][i])continue;
  result[key].push(raw[key][i]);if(jsonChars(result)>policy.max_chars){result[key].pop();blocked.add(key);}
 }
 for(const key of keys)result.truncated[key]=result[key].length<sourceCounts[key];
 return result;
}
