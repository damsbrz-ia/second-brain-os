// Pure, browser-independent helpers. No HTML interpretation or external requests.
const paris=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function parisLocal(value){const d=new Date(value);if(!Number.isFinite(+d))return '';const p=Object.fromEntries(paris.formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;}
export function parisCandidates(v){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return [];
 const utc=Date.parse(v+'Z');if(!Number.isFinite(utc))return [];
 // Europe/Paris modern civil time: UTC+1 or UTC+2; verify through Intl instead of guessing DST.
 return [1,2].map(h=>new Date(utc-h*3600000).toISOString()).filter(t=>parisLocal(t)===v).sort();
}
export function localToIso(v,choice=''){
 const values=parisCandidates(v);if(values.includes(choice))return choice;
 if(values.length===1)return values[0];throw Error(values.length?'Heure ambiguë : choisis le premier ou le second passage.':'Date ou heure locale inexistante en Europe/Paris.');
}
export function monthGrid(year,month){
 const first=new Date(Date.UTC(year,month,1)),last=new Date(Date.UTC(year,month+1,0)),start=(first.getUTCDay()+6)%7;
 const days=[];for(let i=0;i<Math.ceil((start+last.getUTCDate())/7)*7;i++){const d=new Date(Date.UTC(year,month,1+i-start));days.push({date:d.toISOString().slice(0,10),day:d.getUTCDate(),inMonth:d.getUTCMonth()===month});}return days;
}
export function monthBounds(year,month){const a=new Date(Date.UTC(year,month,1)).toISOString().slice(0,10),b=new Date(Date.UTC(year,month+1,1)).toISOString().slice(0,10);return{from:localToIso(a+'T00:00'),to:localToIso(b+'T00:00')};}
export function coversDay(n,day){const next=new Date(Date.parse(day+'T00:00Z')+86400000).toISOString().slice(0,10);return Date.parse(n.metadata?.start)<Date.parse(localToIso(next+'T00:00'))&&Date.parse(n.metadata?.end)>Date.parse(localToIso(day+'T00:00'));}
export const statuses={active:'En cours',planned:'À venir',waiting:'En attente',done:'Terminé',archived:'Archivé'};
export const projectFolders={active:'projects-ongoing',planned:'projects-upcoming',waiting:'projects-waiting',done:'projects-finished',archived:'projects-archived'};
export function statusFolder(folder,state){return Object.values(projectFolders).includes(folder)?projectFolders[state]||folder:folder;}
export function countRows(rows,type,status){return rows.filter(x=>(!type||x.type===type)&&(!status||x.status===status)).reduce((sum,x)=>sum+x.total,0);}
export function markdownBlocks(source){
 const blocks=[];let code=null,list=null,para=[];
 const flush=()=>{if(para.length){blocks.push({type:'p',text:para.join(' ')});para=[];}if(list){blocks.push(list);list=null;}};
 for(const line of String(source||'').split(/\r?\n/)){
  if(/^\s*```/.test(line)){if(code){blocks.push({type:'pre',text:code.join('\n')});code=null;}else{flush();code=[];}continue;}
  if(code){code.push(line);continue;}
  if(!line.trim()){flush();continue;}
  const heading=line.match(/^(#{1,6})\s+(.+)$/),bullet=line.match(/^\s*([-*]|\d+\.)\s+(.+)$/);
  if(heading){flush();blocks.push({type:'h'+Math.min(6,heading[1].length+1),text:heading[2]});}
  else if(bullet){if(para.length)flush();const t=/\d/.test(bullet[1])?'ol':'ul';if(list?.type!==t){flush();list={type:t,items:[]};}list.items.push(bullet[2]);}
  else if(line.startsWith('> ')){flush();blocks.push({type:'blockquote',text:line.slice(2)});}
  else{if(list)flush();para.push(line);}
 }
 if(code)blocks.push({type:'pre',text:code.join('\n')});flush();return blocks;
}
export function inlineTokens(s){
 const out=[];let last=0;const re=/(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^\s)]+\))/g;
 for(const m of String(s).matchAll(re)){if(m.index>last)out.push({type:'text',text:s.slice(last,m.index)});const a=m[0];if(a.startsWith('`'))out.push({type:'code',text:a.slice(1,-1)});else if(a.startsWith('**'))out.push({type:'strong',text:a.slice(2,-2)});else if(a.startsWith('*'))out.push({type:'em',text:a.slice(1,-1)});else{const [,label,url]=a.match(/^\[(.+)\]\((.+)\)$/)||[];let safe=false;try{const u=new URL(url);safe=['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{}out.push(safe?{type:'a',text:label,url}:{type:'text',text:a});}last=m.index+a.length;}
 if(last<s.length)out.push({type:'text',text:s.slice(last)});return out;
}
