// Les tables de collaboration n'ont aucune référence vers les nœuds privés.
const owner={id:'owner',role:'owner',label:'Propriétaire'};
const now=()=>new Date().toISOString();
const hex=x=>Array.from(x,n=>n.toString(16).padStart(2,'0')).join('');
const secret=prefix=>prefix+hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const db=(e,s,...p)=>e.DB.prepare(s).bind(...p);
const first=(e,s,...p)=>db(e,s,...p).first();
const all=async(e,s,...p)=>(await db(e,s,...p).all()).results;
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const accessColumns='id,space_id,label,role,expires_at,created_at,joined_at,revoked_at';
export class ShareError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(s,m)=>{throw new ShareError(s,m);};
const string=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max?v.trim():fail(400,'Texte invalide');
const id=v=>typeof v==='string'&&UUID.test(v)?v:fail(400,'Identifiant invalide');
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:fail(400,'Objet requis');
const active='joined_at IS NOT NULL AND revoked_at IS NULL';
const guard=(a,write=false)=>a.role==='owner'?'1':`EXISTS(SELECT 1 FROM shared_access a WHERE a.id=? AND a.space_id=s.id AND ${active}${write?" AND a.role='write'":''})`;
const params=a=>a.role==='owner'?[]:[a.id];
export const shareOwner=owner;

export async function collaboratorKey(env,key){
 if(typeof key!=='string'||!/^sbm_[a-f0-9]{64}$/.test(key))return null;
 return first(env,`SELECT id,space_id,label,role FROM shared_access WHERE key_hash=? AND ${active}`,await digest(key));
}
export async function collaboratorId(env,key){
 if(typeof key!=='string'||!UUID.test(key))return null;
 return first(env,`SELECT id,space_id,label,role FROM shared_access WHERE id=? AND ${active}`,key);
}
function mustOwner(a){if(a?.role!=='owner')fail(403,'Réservé au propriétaire');}
async function space(env,a,key,write=false){
 if(write&&!['owner','write'].includes(a.role))fail(403,'Accès en lecture seule');
 const row=await first(env,`SELECT s.* FROM shared_spaces s WHERE s.id=? AND ${guard(a,write)}`,id(key),...params(a));
 if(!row)fail(404,'Espace introuvable');
 return row;
}
export async function listSpaces(env,a){
 return all(env,`SELECT s.* FROM shared_spaces s WHERE ${guard(a)} ORDER BY created_at DESC,id LIMIT 100`,...params(a));
}
async function createSpace(env,a,data){
 mustOwner(a);object(data);
 const row={id:crypto.randomUUID(),label:string(data.label,100),kind:data.kind,created_at:now()};
 if(!['folder','project'].includes(row.kind))fail(400,'Type d’espace invalide');
 const saved=await first(env,'INSERT INTO shared_spaces(id,label,kind,created_at) SELECT ?,?,?,? WHERE (SELECT count(*) FROM shared_spaces)<100 RETURNING *',...Object.values(row));
 if(!saved)fail(409,'Limite de 100 espaces atteinte');
 return saved;
}
async function invite(env,a,key,data){
 mustOwner(a);await space(env,a,key);object(data);
 if(!['read','write'].includes(data.role))fail(400,'Droit invalide');
 const invitation=secret('sbi_'),expires=Date.now()+86400000;
 const row=await first(env,`INSERT INTO shared_access(id,space_id,label,role,invite_hash,expires_at,created_at)
 SELECT ?,?,?,?,?,?,? WHERE (SELECT count(*) FROM shared_access WHERE space_id=? AND revoked_at IS NULL AND (joined_at IS NOT NULL OR expires_at>?))<50
 RETURNING id,label,role,expires_at`,
 crypto.randomUUID(),key,string(data.label,80),data.role,await digest(invitation),expires,now(),key,Date.now());
 if(!row)fail(409,'Limite de 50 accès actifs ou invitations en cours pour cet espace');
 return {...row,invitation};
}
async function redeem(env,data){
 object(data);const v=data.invitation;
 if(typeof v!=='string'||!/^sbi_[a-f0-9]{64}$/.test(v))fail(400,'Invitation invalide ou expirée');
 const key=secret('sbm_');
 const row=await first(env,`UPDATE shared_access SET key_hash=?,invite_hash=NULL,joined_at=?
 WHERE invite_hash=? AND joined_at IS NULL AND revoked_at IS NULL AND expires_at>?
 RETURNING id,space_id,label,role`,await digest(key),now(),await digest(v),Date.now());
 if(!row)fail(400,'Invitation invalide, utilisée ou expirée');
 return {...row,key};
}
export async function entries(env,a,key,{limit=50,offset=0}={}){
 await space(env,a,key);
 if(!Number.isSafeInteger(limit)||limit<1||limit>50||!Number.isSafeInteger(offset)||offset<0||offset>10000)fail(400,'Pagination invalide');
 return all(env,`SELECT e.id,e.title,e.revision,e.updated_at,e.updated_by,substr(e.content,1,240) AS excerpt
 FROM shared_entries e JOIN shared_spaces s ON s.id=e.space_id WHERE s.id=? AND ${guard(a)}
 ORDER BY e.updated_at DESC,e.id LIMIT ? OFFSET ?`,key,...params(a),limit,offset);
}
export async function entry(env,a,key,entryId){
 const row=await first(env,`SELECT e.* FROM shared_entries e JOIN shared_spaces s ON s.id=e.space_id
 WHERE s.id=? AND e.id=? AND ${guard(a)}`,id(key),id(entryId),...params(a));
 if(!row)fail(404,'Fiche introuvable');
 return row;
}
export async function saveEntry(env,a,key,input,entryId){
 await space(env,a,key,true);object(input);
 const title=string(input.title,200),content=input.content;
 if(typeof content!=='string'||content.length>24000)fail(400,'Contenu invalide (24 000 caractères maximum)');
 const at=now();
 if(!entryId){
  const row=await first(env,`INSERT INTO shared_entries(id,space_id,title,content,created_at,updated_at,updated_by)
  SELECT ?,s.id,?,?,?,?,? FROM shared_spaces s WHERE s.id=? AND ${guard(a,true)}
  AND (SELECT count(*) FROM shared_entries WHERE space_id=s.id)<1000 RETURNING *`,crypto.randomUUID(),title,content,at,at,a.id,key,...params(a));
  if(!row)fail(409,'Accès modifié ou limite de 1 000 fiches atteinte');
  return row;
 }
 if(!Number.isSafeInteger(input.revision)||input.revision<1)fail(400,'Révision requise');
 const row=await first(env,`UPDATE shared_entries SET title=?,content=?,revision=revision+1,updated_at=?,updated_by=?
 WHERE id=? AND space_id=? AND revision=?
 AND EXISTS(SELECT 1 FROM shared_spaces s WHERE s.id=shared_entries.space_id AND ${guard(a,true)}) RETURNING *`,
 title,content,at,a.id,id(entryId),key,input.revision,...params(a));
 if(!row){await entry(env,a,key,entryId);fail(409,'La fiche a changé. Recharge-la avant d’enregistrer.');}
 return row;
}
export async function sharedHistory(env,a,key){
 await space(env,a,key);
 const ownerOnly=a.role==='owner'?'':"AND h.action IN ('create','update')";
 return all(env,`SELECT h.* FROM shared_history h JOIN shared_spaces s ON s.id=h.space_id
 WHERE s.id=? AND ${guard(a)} ${ownerOnly} ORDER BY h.id DESC LIMIT 50`,key,...params(a));
}
export async function shareRoute(req,env,a,url,body,json){
 const p=url.pathname.slice('/api/shared'.length),m=req.method;
 const origin=req.headers.get('Origin');
 if(origin!==null&&origin!==url.origin)fail(403,'Origine non autorisée');
 if(p==='/redeem'&&m==='POST')return json(await redeem(env,await body(req,4000)),201);
 if(!a)fail(401,'Clé d’accès requise ou révoquée');
 if(p==='/session'&&m==='GET')return json({actor:a});
 if(p==='/spaces'&&m==='GET')return json(await listSpaces(env,a));
 if(p==='/spaces'&&m==='POST')return json(await createSpace(env,a,await body(req,4000)),201);
 const parts=p.match(/^\/spaces\/([^/]+)\/(entries|history|access)(?:\/([^/]+))?$/);
 if(parts){
  const [,key,kind,child]=parts;id(key);
  if(kind==='entries'&&m==='GET')return json(child?await entry(env,a,key,child):await entries(env,a,key,{offset:Number(url.searchParams.get('offset')??0)}));
  if(kind==='entries'&&m==='POST'&&!child)return json(await saveEntry(env,a,key,await body(req)),201);
  if(kind==='entries'&&m==='PATCH'&&child)return json(await saveEntry(env,a,key,await body(req),child));
  if(kind==='history'&&m==='GET'&&!child)return json(await sharedHistory(env,a,key));
  if(kind==='access'){
   mustOwner(a);await space(env,a,key);
   if(m==='GET'&&!child)return json(await all(env,`SELECT ${accessColumns} FROM shared_access WHERE space_id=? ORDER BY created_at DESC,id LIMIT 100`,key));
   if(m==='POST'&&!child)return json(await invite(env,a,key,await body(req,4000)),201);
   if(m==='DELETE'&&child){
    const row=await first(env,'UPDATE shared_access SET revoked_at=?,invite_hash=NULL WHERE id=? AND space_id=? AND revoked_at IS NULL RETURNING id,revoked_at',now(),id(child),key);
    if(!row)fail(404,'Accès introuvable ou déjà révoqué');
    return json(row);
   }
  }
 }
 fail(404,'Route inconnue');
}
const k={type:'string',minLength:36,maxLength:36},title={type:'string',minLength:1,maxLength:200},content={type:'string',maxLength:24000};
export function sharedTools(actor){
 return [
  ['shared_list_spaces','Lister uniquement les espaces partagés auxquels cette connexion a accès',false,{},[],e=>listSpaces(e,actor)],
  ['shared_list_entries','Lister les fiches de cet espace partagé, sans les notes privées',false,{space_id:k,offset:{type:'integer',minimum:0,maximum:10000}},['space_id'],(e,a)=>entries(e,actor,a.space_id,{offset:a.offset})],
  ['shared_get_entry','Lire une fiche partagée par identifiant',false,{space_id:k,id:k},['space_id','id'],(e,a)=>entry(e,actor,a.space_id,a.id)],
  ['shared_create_entry','Créer une fiche dans un espace partagé',true,{space_id:k,title,content},['space_id','title','content'],(e,a)=>saveEntry(e,actor,a.space_id,a)],
  ['shared_update_entry','Modifier une fiche partagée avec sa révision actuelle',true,{space_id:k,id:k,revision:{type:'integer',minimum:1},title,content},['space_id','id','revision','title','content'],(e,a)=>saveEntry(e,actor,a.space_id,a,a.id)],
  ['shared_history','Consulter le journal des modifications de l’espace partagé',false,{space_id:k},['space_id'],(e,a)=>sharedHistory(e,actor,a.space_id)]
 ];
}
