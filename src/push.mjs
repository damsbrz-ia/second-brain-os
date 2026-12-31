// Web Push: RFC 8291 (aes128gcm), RFC 8292 (VAPID). No external SDK or API subscription.
const enc=new TextEncoder(),subtle=crypto.subtle;
export const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export function unb64(s){if(typeof s!=='string'||!/^[-_A-Za-z0-9]+$/.test(s)||s.length>2000)throw Error('Base64url invalide');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}
const concat=(...xs)=>{const a=new Uint8Array(xs.reduce((n,x)=>n+x.length,0));let i=0;for(const x of xs){a.set(x,i);i+=x.length;}return a;};
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const hkdf=async(ikm,salt,info,bits)=>new Uint8Array(await subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),bits));
export function allowedEndpoint(value){
 try{const u=new URL(value);return typeof value==='string'&&value.length<=2048&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(u.hostname.endsWith('.push.apple.com')||u.hostname==='web.push.apple.com'||u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com')&&u.pathname.length>1&&u.href===value;}catch{return false;}
}
const db=(env,s,...a)=>env.DB.prepare(s).bind(...a);
const first=(env,s,...a)=>db(env,s,...a).first(),run=(env,s,...a)=>db(env,s,...a).run();
const all=async(env,s,...a)=>(await db(env,s,...a).all()).results;
const stamp=async env=>b64(await subtle.digest('SHA-256',enc.encode('sb push stamp '+env.OWNER_TOKEN)));
const wrapKey=async env=>subtle.importKey('raw',await subtle.digest('SHA-256',enc.encode('sb push encryption '+env.OWNER_TOKEN)),'AES-GCM',false,['encrypt','decrypt']);
async function config(env){const c=await first(env,'SELECT * FROM push_config WHERE id=1');return c?.stamp===await stamp(env)?c:null;}
async function initialize(env){
 let c=await config(env);if(c)return c;
 const pair=await subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const public_key=b64(await subtle.exportKey('raw',pair.publicKey)),iv=random(12);
 const encrypted_key=b64(concat(iv,new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv},await wrapKey(env),enc.encode(JSON.stringify(await subtle.exportKey('jwk',pair.privateKey)))))));
 // Rotation of owner token invalidates all previous device registrations.
 const st=await stamp(env);
 await env.DB.batch([db(env,'DELETE FROM push_deliveries WHERE EXISTS(SELECT 1 FROM push_config WHERE stamp<>?)',st),db(env,'DELETE FROM push_devices WHERE EXISTS(SELECT 1 FROM push_config WHERE stamp<>?)',st),db(env,'INSERT INTO push_config VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,public_key=excluded.public_key,encrypted_key=excluded.encrypted_key WHERE push_config.stamp<>excluded.stamp',st,public_key,encrypted_key)]);
 return config(env);
}
export async function encryptPush(device,message){
 const client=unb64(device.p256dh),auth=unb64(device.auth);
 if(client.length!==65||client[0]!==4||auth.length!==16)throw Error('Clés push invalides');
 const peer=await subtle.importKey('raw',client,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const ephemeral=await subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const pub=new Uint8Array(await subtle.exportKey('raw',ephemeral.publicKey));
 const shared=new Uint8Array(await subtle.deriveBits({name:'ECDH',public:peer},ephemeral.privateKey,256));
 const ikm=await hkdf(shared,auth,concat(enc.encode('WebPush: info\0'),client,pub),256);
 const salt=random(16),cek=await hkdf(ikm,salt,enc.encode('Content-Encoding: aes128gcm\0'),128),nonce=await hkdf(ikm,salt,enc.encode('Content-Encoding: nonce\0'),96);
 const plaintext=concat(enc.encode(JSON.stringify(message)),Uint8Array.of(2));
 if(plaintext.length>1000)throw Error('Message trop long');
 const encrypted=new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv:nonce},await subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),plaintext));
 return concat(salt,Uint8Array.of(0,0,16,0,65),pub,encrypted);
}
export async function vapidToken(endpoint,jwk,now=Date.now()){
 const payload=b64(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+3600,sub:'https://second-brain-os.d-bidalliersou.workers.dev'})));
 const unsigned=b64(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})))+'.'+payload;
 const key=await subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 return unsigned+'.'+b64(await subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(unsigned)));
}
// Keep protocol errors distinct from exceptions; never expose tokens, endpoints or raw errors.
const PUSH_REASONS=new Set(['BadTtl','BadUrgency','BadWebPushRequest','BadWebPushTopic','VapidPkHashMismatch','IdleTimeout','BadAuthorizationHeader','BadJwtToken','BadVapidPublicKey','BadPath','MethodNotAllowed','PayloadTooLarge','TooManyRequests','InternalServerError','ServiceUnavailable','Shutdown']);
async function rejectionReason(response){
 try{
  // Apple returns a small JSON body. Bound the amount read even if the server misbehaves.
  if(!response.body)return '';
  const reader=response.body.getReader(),decoder=new TextDecoder();let text='',size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048)return '';text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}
  finally{try{await reader.cancel();}catch{}}
  const reason=JSON.parse(text).reason;return PUSH_REASONS.has(reason)?reason:'';
 }catch{return '';}
}
async function send(env,c,d,message,fetcher=fetch){
 let result={accepted:false,status:null,code:'SB-PUSH-ENDPOINT',detail:'Adresse push invalide. Réinscris cet appareil.'};
 let stage='KEY',timer;
 if(allowedEndpoint(d.endpoint)){
  try{
   const packed=unb64(c.encrypted_key),jwk=JSON.parse(new TextDecoder().decode(await subtle.decrypt({name:'AES-GCM',iv:packed.slice(0,12)},await wrapKey(env),packed.slice(12))));
   stage='VAPID';const jwt=await vapidToken(d.endpoint,jwk);
   stage='ENCRYPT';const body=await encryptPush(d,message);
   stage='NETWORK';const controller=new AbortController();timer=setTimeout(()=>controller.abort(),12000);
   const response=await fetcher(d.endpoint,{method:'POST',redirect:'manual',headers:{Authorization:'vapid t='+jwt+', k='+c.public_key,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:message.tag==='sb-test'?'900':'300',Urgency:message.tag==='sb-test'?'high':'normal'},body,signal:controller.signal});
   const status=response.status,accepted=status>=200&&status<300;
   // A cleanup error must not turn a confirmed HTTP acceptance into a failed send.
   const reason=accepted?'':await rejectionReason(response);
   if(accepted){try{await response.body?.cancel();}catch{}}
   result={accepted,status,code:'SB-PUSH-HTTP-'+status,detail:accepted?'Accepté par le service push (HTTP '+status+'). Réception iPhone à vérifier.':'Service push : HTTP '+status+(reason?' · '+reason:'')+(status===503?' · Service temporairement indisponible. Réessaie plus tard.':status===404||status===410?' · Inscription expirée. Réactive les notifications.':reason==='VapidPkHashMismatch'?' · Répare l’inscription.':'')};
  }catch{
   result={accepted:false,status:null,code:'SB-PUSH-'+stage,detail:stage==='NETWORK'?'Connexion au service push interrompue ; envoi non confirmé.':'Erreur interne lors de la préparation du push ('+stage+').'};
  }finally{clearTimeout(timer);}
 }
 try{
  if(result.status===404||result.status===410)await run(env,'DELETE FROM push_devices WHERE id=?',d.id);
  else await run(env,'UPDATE push_devices SET last_status=? WHERE id=?',result.detail+' ['+result.code+']',d.id);
 }catch{result.persistenceWarning=true;}
 return result;
}
const error=(status,error)=>({status,data:{error}});
const ok=data=>({status:200,data});
export async function pushRoute(env,path,method,input,fetcher=fetch){
 if(path==='push'&&method==='GET'){
  const c=await config(env);
  return ok({configured:!!c,public_key:c?.public_key??null,devices:c?await all(env,'SELECT id,label,appointments,reports,created_at,last_status FROM push_devices ORDER BY created_at'):[]});
 }
 if(path==='push/setup'&&method==='POST'){const c=await initialize(env);return ok({public_key:c.public_key});}
 const c=await config(env);if(!c)return error(409,'Initialise les notifications.');
 if(path==='push/subscribe'&&method==='POST'){
  const d=input?.subscription;
  if(!allowedEndpoint(d?.endpoint))return error(400,'Service push non autorisé');
  try{const p=unb64(d.keys?.p256dh);if(p.length!==65||p[0]!==4||unb64(d.keys?.auth).length!==16)throw Error();await subtle.importKey('raw',p,{name:'ECDH',namedCurve:'P-256'},false,[]);}catch{return error(400,'Clés push invalides');}
  const prior=await first(env,'SELECT id FROM push_devices WHERE endpoint=?',d.endpoint);
  const id=prior?.id||crypto.randomUUID();
  await run(env,'INSERT INTO push_devices(id,endpoint,p256dh,auth,label,created_at,appointments,reports) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM push_devices WHERE endpoint=?) OR (SELECT count(*) FROM push_devices)<3 ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth,label=excluded.label,appointments=excluded.appointments,reports=excluded.reports',id,d.endpoint,d.keys.p256dh,d.keys.auth,'Appareil personnel',new Date().toISOString(),Number(input.appointments===true),Number(input.reports===true),d.endpoint);
  const saved=await first(env,'SELECT id FROM push_devices WHERE endpoint=?',d.endpoint);
  return saved?ok({id:saved.id}):error(409,'Limite de 3 appareils atteinte.');
 }
 const id=input?.id;
 if(typeof id!=='string'||id.length>100)return error(400,'Appareil invalide');
 const d=await first(env,'SELECT * FROM push_devices WHERE id=?',id);
 if(!d)return error(404,'Appareil absent');
 if(path==='push/remove'&&method==='POST'){await run(env,'DELETE FROM push_devices WHERE id=?',id);return ok({removed:true});}
 if(path==='push/test'&&method==='POST'){
  const now=Date.now(),claim=await run(env,'UPDATE push_devices SET last_test=? WHERE id=? AND last_test<?',now,id,now-60000);
  if(!claim.meta.changes)return error(429,'Attends une minute entre deux tests.');
  const result=await send(env,c,d,{title:'Second Brain OS',body:'Notification de test. Ouvre ton espace personnel.',tag:'sb-test'},fetcher);
  return result.accepted?ok(result):{status:502,data:{...result,error:result.detail+' ['+result.code+']'}};
 }
 return error(404,'Action inconnue');
}
export const PUSH_CRON='*/5 * * * *';
export async function scheduledPush(env,time=Date.now(),fetcher=fetch){
 const c=await config(env);if(!c)return;
 const devices=await all(env,'SELECT * FROM push_devices LIMIT 3');if(!devices.length)return;
 const at=new Date(time).toISOString(),soon=new Date(time+30*60000).toISOString(),recent=new Date(time-30*60000).toISOString();
 await run(env,'DELETE FROM push_deliveries WHERE attempted_at<?',time-7*86400000);
 for(const d of devices){
  const events=await all(env,`WITH candidates AS (SELECT CASE WHEN type='appointment' THEN 'appointment:'||id||':'||json_extract(metadata,'$.start') ELSE 'report:'||id END AS event_key,type
  FROM nodes WHERE deleted_at IS NULL AND status NOT IN ('archived','done') AND type='appointment' AND ?=1 AND json_extract(metadata,'$.start')>=? AND json_extract(metadata,'$.start')<=?
  UNION ALL SELECT 'report:'||id,type FROM nodes WHERE deleted_at IS NULL AND status<>'archived' AND type='report' AND ?=1 AND created_at>=? AND created_at>? AND created_at<=?
   ) SELECT event_key,type FROM candidates WHERE NOT EXISTS(SELECT 1 FROM push_deliveries WHERE device_id=? AND event_key=candidates.event_key) ORDER BY event_key LIMIT 10`,d.appointments,at,soon,d.reports,recent,d.created_at,at,d.id);
  const claimed=[];for(const e of events){const r=await run(env,'INSERT OR IGNORE INTO push_deliveries VALUES(?,?,?)',d.id,e.event_key,time);if(r.meta.changes)claimed.push(e);}
  if(!claimed.length)continue;
  const appointments=claimed.filter(e=>e.type==='appointment').length,reports=claimed.length-appointments;
  await send(env,c,d,{title:'Second Brain OS',body:[appointments?appointments+' rendez-vous imminent(s)':null,reports?reports+' nouveau(x) rapport(s)':null].filter(Boolean).join(' · ')+'. Ouvre ton espace personnel.',tag:'sb-update'},fetcher);
  // Claim before sending: no repeat on Cron replay or ambiguous network result.
 }
}
