export const TABLES=['folders','nodes','relations','history','automation_runs','github_events','document_files'];
export const MAX_BACKUP=50*1024*1024, ITERATIONS=600000;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),magic=enc.encode('SBOS4\n');
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
const check=(condition,message)=>{if(!condition)throw Error(message);};
const validManifest=m=>m&&/^[a-f0-9]{32}$/.test(m.revision)&&TABLES.every(t=>Number.isSafeInteger(m.counts?.[t])&&m.counts[t]>=0&&m.counts[t]<=100000);
export async function collectBackup(api,onProgress=()=>{}){
 const m=await api('backup/manifest');check(validManifest(m),'Manifeste invalide ou trop volumineux');
 const tables={};let budget=0;
 for(const t of TABLES){
  const rows=[],size=['nodes','history'].includes(t)?10:t==='document_files'?1:100;
  for(let off=0;off<m.counts[t];off+=size){
   const p=await api('export?'+new URLSearchParams({table:t,offset:off,limit:size,revision:m.revision}));
   check(p.table===t&&p.offset===off&&Array.isArray(p.rows)&&p.rows.length===Math.min(size,m.counts[t]-off),'Page de sauvegarde incomplète');
   for(const row of p.rows){budget+=enc.encode(JSON.stringify(row)).length+1;check(budget<MAX_BACKUP-65536,'Sauvegarde trop volumineuse pour le navigateur');rows.push(row);}
   onProgress(t,rows.length,m.counts[t]);
  }
  tables[t]=rows;
 }
 const final=await api('backup/manifest');check(final.revision===m.revision&&TABLES.every(t=>final.counts[t]===m.counts[t]),'Les données ont changé : recommence la sauvegarde');
 return {version:4,exportedAt:new Date().toISOString(),manifest:m,tables};
}
export async function verifyBackup(payload){
 check(payload?.version===4&&validManifest(payload.manifest)&&Number.isFinite(Date.parse(payload.exportedAt)),'Format de sauvegarde incompatible');
 check(Object.keys(payload.tables||{}).length===TABLES.length,'Tables inattendues');
 const ids={};for(const t of TABLES){
  const rows=payload.tables[t];check(Array.isArray(rows)&&rows.length===payload.manifest.counts[t],'Nombre de lignes incorrect : '+t);
  const primary={automation_runs:'slot',github_events:'delivery_id',document_files:'node_id'}[t]||'id';ids[t]=new Set();
  for(const row of rows){check(row&&typeof row==='object'&&!Array.isArray(row)&&['string','number'].includes(typeof row[primary])&&!ids[t].has(row[primary]),'Identifiant invalide ou doublon : '+t);ids[t].add(row[primary]);}
 }
 for(const f of payload.tables.folders)check(f.parent_id===null||ids.folders.has(f.parent_id),'Dossier parent absent');
 const nodes=new Map(payload.tables.nodes.map(n=>[n.id,n]));
 for(const n of nodes.values())check(ids.folders.has(n.folder_id)&&(n.project_id===null||nodes.get(n.project_id)?.type==='project'),'Référence de nœud invalide');
 for(const r of payload.tables.relations)check(nodes.has(r.source_id)&&nodes.has(r.target_id),'Relation orpheline');
 let bytes=0;
 for(const f of payload.tables.document_files){
  check(nodes.get(f.node_id)?.type==='document'&&Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=524288&&typeof f.data_base64==='string'&&f.data_base64.length<=699052&&/^[a-f0-9]{64}$/.test(f.sha256),'Fichier invalide');
  const raw=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(f.data_base64):Uint8Array.from(atob(f.data_base64),c=>c.charCodeAt(0));
  check(raw.length===f.bytes&&hex(await crypto.subtle.digest('SHA-256',raw))===f.sha256,'Intégrité de fichier incorrecte');
  check(typeof f.extracted_text==='string'&&Array.from(f.extracted_text).length<=50000&&!f.extracted_text.includes('\0'),'Texte indexé invalide');
  if(Object.hasOwn(f,'analysis_json')||Object.hasOwn(f,'analysis_revision')){check(Number.isSafeInteger(f.analysis_revision)&&f.analysis_revision>=0&&typeof f.analysis_json==='string'&&f.analysis_json.length<=2000,'Analyse invalide');const a=JSON.parse(f.analysis_json);check(a&&typeof a==='object'&&!Array.isArray(a),'Analyse invalide');}
  bytes+=raw.length;
 }
 check(bytes<=20971520&&bytes===payload.manifest.document_bytes,'Volume documentaire incohérent');
 return {counts:payload.manifest.counts,bytes,exportedAt:payload.exportedAt};
}
function passCheck(p){check(typeof p==='string'&&p.length>=16&&p.length<=1024,'Phrase secrète : 16 caractères minimum, 1024 maximum');}
async function derive(p,salt){passCheck(p);const key=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
export async function encryptBackup(payload,password){
 await verifyBackup(payload);passCheck(password);
 const clear=enc.encode(JSON.stringify(payload));check(clear.length<=MAX_BACKUP,'Sauvegarde trop volumineuse');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),header=new Uint8Array(magic.length+28);
 header.set(magic);header.set(salt,magic.length);header.set(iv,magic.length+16);
 const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},await derive(password,salt),clear));
 const out=new Uint8Array(header.length+sealed.length);out.set(header);out.set(sealed,header.length);return out;
}
export async function decryptBackup(input,password){
 passCheck(password);const b=new Uint8Array(input),n=magic.length+28;check(b.length>=n+16&&b.length<=MAX_BACKUP+n+16&&magic.every((c,i)=>b[i]===c),'Fichier de sauvegarde invalide');
 const header=b.slice(0,n),salt=header.slice(magic.length,magic.length+16),iv=header.slice(magic.length+16);
 let clear;try{clear=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:header},await derive(password,salt),b.slice(n));}catch{throw Error('Phrase secrète incorrecte ou sauvegarde altérée');}
 const payload=JSON.parse(dec.decode(clear));await verifyBackup(payload);return payload;
}
