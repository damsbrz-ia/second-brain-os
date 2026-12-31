import {Miniflare} from 'miniflare';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../src/push.mjs',import.meta.url),'utf8').replace(/export (?=const|function|async)/g,'')+
`
export default {async fetch(req,env){const {path,method,input,mode}=await req.json();const r=await pushRoute(env,path,method,input,mode==='throw'?async()=>{throw Error('test only');}:fetch);return Response.json(r.data,{status:r.status});}};`;
let outbound=0,mode='ok';
const mf=new Miniflare({workers:[{config:{name:'push-test',compatibilityDate:'2026-12-20',manifest:{mainModule:'index.js',modulesRoot:process.cwd(),modules:{'index.js':{type:'esm',contents:source}}},env:{DB:{type:'d1',id:'push-test'},OWNER_TOKEN:{type:'text',value:'test-only-owner-token-xxxxxxxxxxxxxxxxxxxxx'}}},dev:{outboundService:{type:'fetcher',handler:async request=>{
 outbound++;assert.equal(request.url,'https://web.push.apple.com/test-fixture');assert.equal(request.method,'POST');
 assert.equal(request.headers.get('content-encoding'),'aes128gcm');
 const body=new Uint8Array(await request.arrayBuffer());assert.equal(body[20],65);assert.ok(body.length>100);
 if(mode==='reject')return Response.json({reason:'BadJwtToken'},{status:403});
 if(mode==='unavailable')return Response.json({reason:'ServiceUnavailable'},{status:503});
 if(mode==='redirect')return new Response(null,{status:307,headers:{Location:'https://example.invalid/blocked'}});
 return new Response(null,{status:201});
}}}}]});
try{
 const db=await mf.getD1Database('DB');for(const sql of readFileSync(new URL('../migrations/0014_push.sql',import.meta.url),'utf8').split(';').filter(s=>s.trim()&&!s.includes(' ON nodes(')))await db.prepare(sql).run();
 const call=async(path,input,mode)=>{const r=await mf.dispatchFetch('http://localhost/',{method:'POST',body:JSON.stringify({path,method:'POST',input,mode})});return {status:r.status,data:await r.json()};};
 const setup=await call('push/setup',{});assert.equal(setup.status,200,JSON.stringify(setup));const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const subscription={endpoint:'https://web.push.apple.com/test-fixture',keys:{p256dh:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url'),auth:Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url')}};
 const d=await call('push/subscribe',{subscription,appointments:true,reports:true});assert.equal(d.status,200,JSON.stringify(d));
 const r=await call('push/test',{id:d.data.id});console.log(JSON.stringify(r));assert.equal(r.status,200,JSON.stringify(r));assert.equal(outbound,1);
 for(const [nextMode,code,status] of [['reject','SB-PUSH-HTTP-403',403],['unavailable','SB-PUSH-HTTP-503',503],['redirect','SB-PUSH-HTTP-307',307]]){
  await db.prepare('UPDATE push_devices SET last_test=0 WHERE id=?').bind(d.data.id).run();
  mode=nextMode;outbound=0;
  const failure=await call('push/test',{id:d.data.id});
  assert.equal(failure.status,502);assert.equal(failure.data.status,status);assert.equal(failure.data.code,code);assert.equal(outbound,1);
  if(mode==='reject')assert.match(failure.data.error,/BadJwtToken/);
  if(mode==='unavailable')assert.match(failure.data.error,/ServiceUnavailable/);
 }
 await db.prepare('UPDATE push_devices SET last_test=0 WHERE id=?').bind(d.data.id).run();
 const failure=await call('push/test',{id:d.data.id},'throw');assert.equal(failure.data.code,'SB-PUSH-NETWORK');assert.equal(failure.data.status,null);
 console.log('Workerd : 201, 403, 503 fournisseur, redirection bloquée et exception réseau distincts.');
}finally{await mf.dispose();}
