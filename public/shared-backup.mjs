// Format indépendant du coffre SBOS4 ; aucune clé d'accès n'est exportée.
export const MAX_SHARED_BACKUP=512*1024;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const magic=enc.encode('SBSPACE1\n'),iterations=600000;
const check=(ok,message)=>{if(!ok)throw Error(message);};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const str=(v,max,required=false)=>typeof v==='string'&&v.length<=max&&(!required||!!v.trim());
const date=v=>typeof v==='string'&&v.length<=35&&Number.isFinite(Date.parse(v));
export function verifySharedBackup(p){
 check(exact(p,['format','exported_at','space','entries','history','history_total'])&&p.format==='sbos-shared-v1'&&date(p.exported_at),'Format de sauvegarde collaborative invalide');
 check(exact(p.space,['label','kind'])&&str(p.space.label,100,true)&&['folder','project'].includes(p.space.kind),'Espace invalide');
 check(Array.isArray(p.entries)&&p.entries.length<=1000,'Nombre de fiches invalide');
 for(const e of p.entries)check(exact(e,['title','content'])&&str(e.title,200,true)&&str(e.content,24000),'Fiche invalide');
 check(Array.isArray(p.history)&&p.history.length<=100&&Number.isSafeInteger(p.history_total)&&p.history_total>=p.history.length,'Historique invalide');
 for(const h of p.history)check(exact(h,['action','actor_label','revision','happened_at'])&&str(h.action,40,true)&&str(h.actor_label,80,true)&&(h.revision===null||Number.isSafeInteger(h.revision)&&h.revision>=1)&&date(h.happened_at),'Événement invalide');
 check(enc.encode(JSON.stringify(p)).length<=MAX_SHARED_BACKUP,'Sauvegarde collaborative limitée à 512 Kio');
 return p;
}
async function derive(password,salt){
 check(str(password,1024,true)&&password.length>=16,'Phrase secrète : 16 caractères minimum');
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptSharedBackup(p,password){
 verifySharedBackup(p);const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),header=new Uint8Array(magic.length+28);
 header.set(magic);header.set(salt,magic.length);header.set(iv,magic.length+16);
 const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},await derive(password,salt),enc.encode(JSON.stringify(p))));
 const out=new Uint8Array(header.length+sealed.length);out.set(header);out.set(sealed,header.length);return out;
}
export async function decryptSharedBackup(input,password){
 const b=new Uint8Array(input),n=magic.length+28;
 check(b.length>=n+16&&b.length<=MAX_SHARED_BACKUP+n+16&&magic.every((c,i)=>b[i]===c),'Fichier collaboratif invalide');
 const header=b.slice(0,n),salt=header.slice(magic.length,magic.length+16),iv=header.slice(magic.length+16);
 let clear;try{clear=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:header},await derive(password,salt),b.slice(n));}catch{throw Error('Phrase incorrecte ou sauvegarde altérée');}
 return verifySharedBackup(JSON.parse(dec.decode(clear)));
}
