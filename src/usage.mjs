// Aggregate only, no prompt, credentials, IDs or content persisted. Not provider billing.
const paris=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const utf8=new TextEncoder();
export const parisDay=date=>{const p=Object.fromEntries(paris.formatToParts(date).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
export function periods(date=new Date()){
 const day=parisDay(date),monday=new Date(day+'T00:00:00Z');monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 return {day,week:monday.toISOString().slice(0,10),month:day.slice(0,7)+'-01'};
}
export async function recordUsage(env,params,output,date=new Date(),kind=null){
 const i=utf8.encode(JSON.stringify(params)).length,o=utf8.encode(output).length;
 const total=env.DB.prepare(`INSERT INTO mcp_usage_daily VALUES(?,1,?,?,?,?)
 ON CONFLICT(day) DO UPDATE SET calls=calls+1,input_bytes=input_bytes+excluded.input_bytes,output_bytes=output_bytes+excluded.output_bytes,input_estimate=input_estimate+excluded.input_estimate,output_estimate=output_estimate+excluded.output_estimate`).bind(parisDay(date),i,o,Math.ceil(i/4),Math.ceil(o/4));
 if(kind){const category=env.DB.prepare(`INSERT INTO mcp_mission_usage_daily VALUES(?,?,1,?,?) ON CONFLICT(day,kind) DO UPDATE SET calls=calls+1,input_estimate=input_estimate+excluded.input_estimate,output_estimate=output_estimate+excluded.output_estimate`).bind(parisDay(date),kind,Math.ceil(i/4),Math.ceil(o/4));await env.DB.batch([total,category]);}else await total.run();
}
export async function usageSummary(env,date=new Date()){
 const p=periods(date);
 const start=await env.DB.prepare('SELECT started_at FROM mcp_usage_start WHERE id=1').bind().first();
 if(!start)throw Error('Usage not initialized');
 const rows=(await env.DB.prepare('SELECT * FROM mcp_usage_daily WHERE day<=? ORDER BY day').bind(p.day).all()).results;
 const totals={};for(const [name,from] of Object.entries({...p,all_time:''})){
  const s={calls:0,input_bytes:0,output_bytes:0,input_estimate:0,output_estimate:0};
  for(const r of rows)if(r.day>=from)for(const k of Object.keys(s))s[k]+=r[k];
  totals[name]={...s,total_estimate:s.input_estimate+s.output_estimate,from:from||parisDay(new Date(start.started_at))};
 }
 return {timezone:'Europe/Paris',started_at:start.started_at,through:p.day,method:'utf8_bytes_divided_by_4_per_payload',scope:'successful_private_mcp_tools',totals,notice:'Estimation des seuls échanges MCP réussis du coffre (arguments JSON et texte de résultat). Octets et appels mesurés ; aucun token interne ChatGPT, historique antérieur, échec, invité ou requête web compté. Pas un compteur de facturation. Une erreur de journalisation peut rendre ces chiffres incomplets.'};
}

export async function missionUsageSummary(env,date=new Date()){
 const p=periods(date), totals={};
 for(const [name,from] of Object.entries({...p,all_time:''})){
  totals[name]=(await env.DB.prepare('SELECT kind,SUM(calls) AS calls,SUM(input_estimate) AS input_estimate,SUM(output_estimate) AS output_estimate FROM mcp_mission_usage_daily WHERE day>=? AND day<=? GROUP BY kind ORDER BY kind').bind(from,p.day).all()).results;
 }
 return {timezone:'Europe/Paris',totals,notice:'Estimation des appels MCP privés explicitement associés à une mission depuis V0.12. Aucun historique reconstitué.'};
}
