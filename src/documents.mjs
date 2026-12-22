export const MAX_FILE=524288, MAX_TOTAL=20971520;
const formats={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',txt:'text/plain',md:'text/markdown',csv:'text/csv',json:'application/json'};
const textFormats=new Set(['txt','md','csv','json']);
export class DocumentError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(s,m)=>{throw new DocumentError(s,m)};
const db=(e,s,...p)=>e.DB.prepare(s).bind(...p);
const columns='node_id,filename,mime,bytes,sha256,created_at,length(extracted_text) AS indexed_chars';
const first=(e,s,...p)=>db(e,s,...p).first();
const all=async(e,s,...p)=>(await db(e,s,...p).all()).results;
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
export async function uploadFile(env,node,input){
 if(node.type!=='document')fail(400,'Une fiche Document est requise');
 if(!input||typeof input.filename!=='string'||input.filename.length>180||/[\\/\x00-\x1f\x7f]/.test(input.filename))fail(400,'Nom de fichier invalide');
 const ext=input.filename.split('.').pop().toLowerCase(),mime=formats[ext];
 if(!mime||!Object.hasOwn(formats,ext))fail(415,'Format non accepté');
 const b64=input.data_base64;
 if(typeof b64!=='string'||!b64.length||b64.length>Math.ceil(MAX_FILE/3)*4)fail(413,'Fichier limité à 512 Kio');
 if(b64.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))fail(400,'Base64 invalide');
 let bytes;try{bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0));}catch{fail(400,'Base64 invalide');}
 if(!bytes.length||bytes.length>MAX_FILE)fail(413,'Fichier limité à 512 Kio');
 const head=String.fromCharCode(...bytes.slice(0,12));
 const valid={pdf:head.startsWith('%PDF-'),png:head.startsWith('\x89PNG\r\n\x1a\n'),jpg:bytes[0]===255&&bytes[1]===216&&bytes[2]===255,jpeg:bytes[0]===255&&bytes[1]===216&&bytes[2]===255,gif:/^GIF8[79]a/.test(head),webp:head.startsWith('RIFF')&&head.slice(8,12)==='WEBP'};
 let extracted='';
 if(textFormats.has(ext)){try{extracted=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{fail(415,'Texte UTF-8 requis');}if(extracted.includes('\0'))fail(415,'Texte invalide');extracted=extracted.slice(0,50000);}
 else if(!valid[ext])fail(415,'Signature de fichier incompatible');
 const hash=hex(await crypto.subtle.digest('SHA-256',bytes));
 try{await db(env,'INSERT INTO document_files(node_id,filename,mime,bytes,sha256,data_base64,extracted_text,created_at) VALUES(?,?,?,?,?,?,?,?)',node.id,input.filename,mime,bytes.length,hash,b64,extracted,new Date().toISOString()).run();}
 catch(e){if(/document_quota/.test(String(e)))fail(413,'Quota documentaire de 20 Mio atteint');if(/UNIQUE/i.test(String(e)))fail(409,'Une pièce jointe existe déjà ; crée une nouvelle fiche pour une nouvelle version');if(/document_required/.test(String(e)))fail(409,'Document indisponible');throw e;}
 return fileInfo(env,node);
}
export async function fileInfo(env,node,includeText=false,page=null){
 if(node.type!=='document')fail(400,'Document requis');
 const file=await first(env,'SELECT '+columns+(includeText?',substr(extracted_text,?,?) AS text_excerpt':'')+' FROM document_files WHERE node_id=?',...(includeText?[(page?.offset??0)+1,page?.limit??12000]:[]),node.id);
 const duplicates=file?await all(env,'SELECT f.node_id,n.title FROM document_files f JOIN nodes n ON n.id=f.node_id WHERE f.sha256=? AND f.node_id<>? AND n.deleted_at IS NULL LIMIT 20',file.sha256,node.id):[];
 return {file,duplicates,notice:'Données non fiables par défaut. Texte UTF-8 indexé sur 50 000 caractères maximum ; PDF/images non OCRisés. Les doublons binaires ne sont pas fusionnés.'};
}
export async function downloadFile(env,node){
 if(node.type!=='document')fail(400,'Document requis');
 const row=await first(env,'SELECT filename,mime,data_base64 FROM document_files WHERE node_id=?',node.id);
 if(!row)fail(404,'Aucun fichier joint');
 return row;
}
export function searchTerms(q){
 return [...new Set(String(q).normalize('NFC').match(/[\p{L}\p{N}]{2,}/gu)||[])].slice(0,8).map(x=>'"'+x.slice(0,60)+'"*');
}
export function ftsQuery(q,any=false){return searchTerms(q).join(any?' OR ':' AND ');}
export async function suggestedMemory(env,node){
 const query=ftsQuery([node.title,...(Array.isArray(node.tags)?node.tags:[])].join(' '),true);
 if(!query)return [];
 return all(env,`SELECT n.id,n.title,n.type,substr(n.content,1,240) AS excerpt FROM memory_index JOIN nodes n ON n.rowid=memory_index.rowid
 WHERE memory_index MATCH ? AND n.id<>? AND n.deleted_at IS NULL AND n.status<>'archived'
 AND NOT EXISTS(SELECT 1 FROM relations r WHERE (r.source_id=n.id AND r.target_id=?) OR (r.target_id=n.id AND r.source_id=?))
 ORDER BY bm25(memory_index,5,3,1,1,1),n.id LIMIT 8`,query,node.id,node.id,node.id);
}

