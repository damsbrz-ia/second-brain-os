import { Miniflare } from 'miniflare';
import { readFileSync } from 'node:fs';
import { createHash,randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
const issuer='http://localhost:8787', resource=issuer+'/mcp', callback='https://chatgpt.com/connector_platform_oauth_redirect';
const OWNER='TEST-ONLY-OWNER-TOKEN-DO-NOT-USE-0000000000000000';
const bundle=readFileSync(process.argv[2]||'.wrangler/oauth-test-bundle/index.js','utf8');
const mf=new Miniflare({workers:[{config:{name:'oauth-test',compatibilityDate:'2026-12-20',manifest:{mainModule:'index.js',modulesRoot:process.cwd(),modules:{'index.js':{type:'esm',contents:bundle}}},env:{OAUTH_KV:{type:'kv',id:'test-oauth-local-dedicated'},DB:{type:'d1',id:'test-db-local-dedicated'},MCP_ISSUER:{type:'text',value:issuer},OWNER_TOKEN:{type:'text',value:OWNER}}}}]});
async function req(path,options={}){return mf.dispatchFetch(issuer+path,{redirect:'manual',...options});}
async function postJson(path,data,token){return req(path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});}
async function postForm(path,data,origin=issuer){return req(path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Origin:origin,'Sec-Fetch-Site':origin===issuer?'same-origin':'cross-site'},body:new URLSearchParams(data).toString()});}
async function checkStatus(r,status,msg){if(r.status!==status){const body=await r.text();throw Error(msg+' expected '+status+' got '+r.status+': '+body.slice(0,200));}return r}
const rpc=(m,p={},token)=>postJson('/mcp',{jsonrpc:'2.0',id:1,method:m,params:p},token);
try{
 const db=await mf.getD1Database('DB');let statement='',trigger=false;const sql=[];
 for(const line of readFileSync(new URL('../migrations/0001_init.sql',import.meta.url),'utf8').split('\n')){if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){sql.push(statement.trim());statement='';trigger=false;}}
 for(const s of sql)await db.prepare(s).run();
 for(const s of readFileSync(new URL('../migrations/0002_oauth_consent.sql',import.meta.url),'utf8').split(';').filter(x=>x.trim()))await db.prepare(s).run();
 // Apply the 0003 migration one statement at a time, retaining trigger bodies.
 statement='';trigger=false;
 for(const line of readFileSync(new URL('../migrations/0003_automations.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 statement='';trigger=false;
 for(const line of readFileSync(new URL('../migrations/0004_documents.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 statement='';trigger=false;
 for(const line of readFileSync(new URL('../migrations/0005_backup.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 statement='';trigger=false;
 for(const line of readFileSync(new URL('../migrations/0006_collaboration.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 statement='';trigger=false;
 for(const line of readFileSync(new URL('../migrations/0007_shared_permissions.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const line of readFileSync(new URL('../migrations/0008_memory_usage.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const line of readFileSync(new URL('../migrations/0009_mission_usage.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const line of readFileSync(new URL('../migrations/0010_daily_digest.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const line of readFileSync(new URL('../migrations/0011_memory_evolution.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const line of readFileSync(new URL('../migrations/0012_token_optimizer.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const line of readFileSync(new URL('../migrations/0013_document_analysis.sql',import.meta.url),'utf8').split('\n')){if(!line.trim()||line.trim().startsWith('--'))continue;if(!statement.trim()&&/^CREATE TRIGGER/i.test(line.trim()))trigger=true;statement+=line+'\n';if(trigger?line.trim()==='END;':line.trim().endsWith(';')){await db.prepare(statement.trim()).run();statement='';trigger=false;}}
 for(const statement of readFileSync(new URL('../migrations/0014_push.sql',import.meta.url),'utf8').split(';').filter(s=>s.trim()))await db.prepare(statement).run();
 for(const statement of readFileSync(new URL('../migrations/0015_widget.sql',import.meta.url),'utf8').split(';').filter(s=>s.trim()))await db.prepare(statement).run();
 assert.equal((await req('/webhooks/github',{method:'POST'})).status,404);
 const md=await (await checkStatus(await req('/.well-known/oauth-authorization-server'),200,'AS metadata')).json();
 assert.equal(md.issuer,issuer);assert.equal(md.authorization_response_iss_parameter_supported,true);assert.ok(md.code_challenge_methods_supported.includes('S256'));assert.equal(md.registration_endpoint,issuer+'/oauth/register');
 const pm=await (await checkStatus(await req('/.well-known/oauth-protected-resource/mcp'),200,'resource metadata')).json();
 assert.equal(pm.resource,resource);
 const anon=await checkStatus(await rpc('tools/list'),401,'MCP anonymous');assert.match(anon.headers.get('www-authenticate'),/resource_metadata/);
 assert.equal((await req('/api/nodes')).status,401);
 const otherOrigin=await req('/mcp',{method:'POST',headers:{Origin:'https://other.invalid','Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'ping'})});assert.equal(otherOrigin.status,403);
 const bad=await postJson('/oauth/register',{redirect_uris:['https://attacker.invalid/callback'],token_endpoint_auth_method:'none'});assert.equal(bad.status,400);
 const registration=await checkStatus(await postJson('/oauth/register',{client_name:'ChatGPT test local',redirect_uris:[callback],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none'}),201,'register');const client=(await registration.json()).client_id;assert.ok(client);
 const badAudience=await req('/authorize?'+new URLSearchParams({client_id:client,redirect_uri:callback,response_type:'code',scope:'brain:read',state:'test-state',code_challenge:'a'.repeat(43),code_challenge_method:'S256',resource:'https://unrelated.example/mcp'}));assert.ok([400,302].includes(badAudience.status));if(badAudience.status===302)assert.ok(new URL(badAudience.headers.get('location')).searchParams.get('error'));
 console.log('PASS discovery, challenge, registration allowlist, and audience rejection');
 async function begin(scope='brain:read brain:write'){
  const verifier=randomBytes(32).toString('base64url'),challenge=createHash('sha256').update(verifier).digest('base64url'),state=randomBytes(12).toString('base64url');
  const params={client_id:client,redirect_uri:callback,response_type:'code',scope,state,code_challenge:challenge,code_challenge_method:'S256',resource};
  const intro=await checkStatus(await req('/authorize?'+new URLSearchParams(params)),200,'first-party start');
  assert.equal(intro.headers.getSetCookie().length,0);const introHtml=await intro.text();assert.match(introHtml,/Continuer vers l’autorisation/);assert.doesNotMatch(introHtml,/name="owner_key"/);
  const href=introHtml.match(/href="(\/authorize\?[^"]+)"/)?.[1].replace(/&#38;/g,'&');assert.ok(href);const next=new URL(href,issuer);assert.equal(next.origin,issuer);assert.equal(next.searchParams.get('state'),state);assert.equal(next.searchParams.get('sb_continue'),'1');
  const get=await checkStatus(await req(next.pathname+next.search),200,'authorize form');
  const html=await get.text(),handle=html.match(/name="handle" value="([^"]+)"/)?.[1];assert.match(handle,/^[a-f0-9]{64}$/);assert.equal(get.headers.getSetCookie().length,0);
  assert.doesNotMatch(html,/value="brain:write"[^>]*checked/);
  if(scope==='brain:read')assert.doesNotMatch(html,/value="brain:write"/);
  return {verifier,state,handle};
 }
 const denied=await begin();const wrongKey=await checkStatus(await postForm('/authorize',{handle:denied.handle,decision:'approve',owner_key:'bad-key'}),403,'wrong owner key');assert.match(await wrongKey.text(),/SB-OAUTH-KEY/);
 const noDecision=await checkStatus(await postForm('/authorize',{handle:denied.handle,owner_key:OWNER}),400,'missing decision');assert.match(await noDecision.text(),/SB-OAUTH-DECISION/);
 const cross=await checkStatus(await postForm('/authorize',{handle:denied.handle,decision:'approve',owner_key:OWNER},'https://attacker.invalid'),403,'cross origin');assert.match(await cross.text(),/SB-OAUTH-ORIGIN/);
 const invalid=await checkStatus(await postForm('/authorize',{handle:'a'.repeat(64),decision:'approve',owner_key:OWNER}),400,'invalid proof');assert.match(await invalid.text(),/SB-OAUTH-TRANSACTION/);
 const declined=await begin();const deny=await checkStatus(await postForm('/authorize',{handle:declined.handle,decision:'deny'}),302,'deny');assert.equal(new URL(deny.headers.get('location')).searchParams.get('error'),'access_denied');
 const replay=await checkStatus(await postForm('/authorize',{handle:declined.handle,decision:'approve',owner_key:OWNER}),400,'consumed consent');assert.match(await replay.text(),/SB-OAUTH-TRANSACTION/);
 const expired=await begin();await db.prepare('UPDATE oauth_consent SET expires_at=0').run();assert.equal((await postForm('/authorize',{handle:expired.handle,decision:'approve',owner_key:OWNER})).status,400);
 console.log('PASS login refusal, CSRF check, explicit deny');
 async function grant(write,scope,key=OWNER){
  const tx=await begin(scope);const form=new URLSearchParams({handle:tx.handle,decision:'approve',owner_key:key,scope:'brain:read'});if(write)form.append('scope','brain:write');
  const a=await checkStatus(await postForm('/authorize',form),302,'consent approved');const url=new URL(a.headers.get('location'));assert.equal(url.origin+url.pathname,callback);assert.equal(url.searchParams.get('state'),tx.state);assert.equal(url.searchParams.get('iss'),issuer);const code=url.searchParams.get('code');assert.ok(code);
  const token=await checkStatus(await postForm('/oauth/token',{grant_type:'authorization_code',client_id:client,code,redirect_uri:callback,code_verifier:tx.verifier,resource}),200,'token exchange');const tokens=await token.json();assert.ok(tokens.access_token&&tokens.refresh_token);return tokens;
 }
 const ro=await grant(true,'brain:read'); // l’écriture reste refusée si non demandée dans OAuth
 const roList=await (await checkStatus(await rpc('tools/list',{},ro.access_token),200,'read scope list')).json();assert.ok(roList.result.tools.length>0&&roList.result.tools.every(x=>x.annotations.readOnlyHint));
 const roWrite=await (await rpc('tools/call',{name:'create_node',arguments:{node:{type:'note',title:'blocked'}}},ro.access_token)).json();assert.ok(roWrite.error);
 assert.equal((await req('/api/nodes',{headers:{Authorization:'Bearer '+ro.access_token}})).status,401);
 const mission=await (await checkStatus(await rpc('tools/call',{name:'mission_context',arguments:{q:'fixture',per_type:1}},ro.access_token),200,'read mission context')).json();assert.ok(!mission.result.isError);assert.equal(JSON.parse(mission.result.content[0].text).per_type,1);
 const dup=await (await checkStatus(await rpc('tools/call',{name:'duplicate_candidates',arguments:{type:'note',title:'fixture'}},ro.access_token),200,'read duplicate candidates')).json();assert.deepEqual(JSON.parse(dup.result.content[0].text).candidates,[]);
 console.log('PASS readonly filtering, denial of writes and REST isolation');
 const emptyJournal=await (await checkStatus(await rpc('tools/call',{name:'automation_status',arguments:{}},ro.access_token),200,'read empty cron journal')).json();assert.deepEqual(JSON.parse(emptyJournal.result.content[0].text).runs,[]);
 const rw=await grant(true);
 const list=await (await rpc('tools/list',{},rw.access_token)).json();assert.ok(list.result.tools.some(t=>t.name==='create_node'));assert.ok(list.result.tools.some(t=>t.name==='create_folder'));
 const created=await (await rpc('tools/call',{name:'create_node',arguments:{node:{type:'note',title:'TEST LOCAL OAuth uniquement'}}},rw.access_token)).json();assert.ok(!created.result.isError);const node=JSON.parse(created.result.content[0].text);assert.ok(node.id);
 const fetched=await (await rpc('tools/call',{name:'get_node',arguments:{id:node.id}},rw.access_token)).json();assert.equal(JSON.parse(fetched.result.content[0].text).id,node.id);
 const meter=await db.prepare('SELECT sum(calls) AS calls FROM mcp_usage_daily').first();assert.ok(meter.calls>=1);assert.equal((await fetched.result.content[0].text).length>0,true);console.log('PASS real D1 MCP usage aggregation');
 const fresh=await checkStatus(await postForm('/oauth/token',{grant_type:'refresh_token',client_id:client,refresh_token:rw.refresh_token,resource}),200,'refresh');const refreshed=await fresh.json();assert.ok(refreshed.access_token);assert.equal((await rpc('tools/list',{},refreshed.access_token)).status,200);
 const cronWorker=await mf.getWorker('oauth-test');
 const cronResult=await cronWorker.scheduled({cron:'7 * * * *',scheduledTime:Date.now()});assert.equal(cronResult.outcome,'ok');
 const journal=await (await checkStatus(await rpc('tools/call',{name:'automation_status',arguments:{}},refreshed.access_token),200,'read cron journal')).json();assert.ok(!journal.result.isError);assert.equal(JSON.parse(journal.result.content[0].text).runs[0].scanned,1);
 console.log('PASS scheduled handler, real local D1 journal, OAuth read and write scopes and inactive webhook');
 console.log('PASS write/read tools, real local D1 data and refresh');
 const doc=await (await checkStatus(await postJson('/api/nodes',{type:'document',title:'Fixture document'},OWNER),201,'create document')).json();
 const up=await checkStatus(await postJson('/api/nodes/'+doc.id+'/file',{filename:'fixture.txt',data_base64:Buffer.from('énergie locale').toString('base64')},OWNER),201,'upload document');assert.equal((await up.json()).file.indexed_chars,14);
 const memory=await (await rpc('tools/call',{name:'search_memory',arguments:{q:'energie'}},rw.access_token)).json();assert.equal(JSON.parse(memory.result.content[0].text).results[0].id,doc.id);
 const docRead=await (await rpc('tools/call',{name:'document_info',arguments:{id:doc.id}},rw.access_token)).json();assert.equal(JSON.parse(docRead.result.content[0].text).file.text_excerpt,'énergie locale');
 console.log('PASS real local D1 attachment, FTS and authenticated MCP document tools');
 const manifest=await (await checkStatus(await req('/api/backup/manifest',{headers:{Authorization:'Bearer '+OWNER}}),200,'manifest')).json();
 assert.equal(manifest.counts.document_files,1);
 const exported=await (await checkStatus(await req('/api/export?table=document_files&revision='+manifest.revision,{headers:{Authorization:'Bearer '+OWNER}}),200,'export')).json();
 assert.equal(exported.rows[0].node_id,doc.id);
 assert.equal((await req('/api/backup/manifest',{headers:{Authorization:'Bearer '+rw.access_token}})).status,401);
 console.log('PASS owner-only local D1 backup manifest and export');
 const shared=await (await checkStatus(await postJson('/api/shared/spaces',{label:'Partage isolé',kind:'project'},OWNER),201,'create shared space')).json();
 const ns='/api/shared/spaces/'+shared.id;
 const makeGuest=async (role)=>{
  const invite=await (await checkStatus(await postJson(ns+'/access',{label:'Invité '+role,role},OWNER),201,'invite')).json();
  const invited=await (await checkStatus(await postJson('/api/shared/redeem',{invitation:invite.invitation}),201,'redeem')).json();
  const tokens=await grant(true,undefined,invited.key);
  return {invite,invited,tokens};
 };
 const guest=await makeGuest('write');
 const reader=await makeGuest('read');
 const bearer=guest.tokens.access_token;
 const ownerList=await (await rpc('tools/list',{},refreshed.access_token)).json();
 assert.ok(ownerList.result.tools.some(x=>x.name==='get_node'));assert.ok(ownerList.result.tools.every(x=>!x.name.startsWith('shared_')));
 const guestList=await (await rpc('tools/list',{},bearer)).json();
 assert.ok(guestList.result.tools.some(x=>x.name==='shared_create_entry'));assert.ok(guestList.result.tools.every(x=>x.name.startsWith('shared_')));
 const readerList=await (await rpc('tools/list',{},reader.tokens.access_token)).json();
 assert.ok(readerList.result.tools.every(x=>x.annotations.readOnlyHint&&x.name.startsWith('shared_')));
 const refused=await (await rpc('tools/call',{name:'get_node',arguments:{id:doc.id}},bearer)).json();assert.ok(refused.error);
 const beforeGuest=(await db.prepare('SELECT sum(calls) AS calls FROM mcp_usage_daily').first()).calls;
 const saved=await (await rpc('tools/call',{name:'shared_create_entry',arguments:{space_id:shared.id,title:'Essai partagé',content:'Fiche fictive'}},bearer)).json();
 assert.equal((await db.prepare('SELECT sum(calls) AS calls FROM mcp_usage_daily').first()).calls,beforeGuest);
 const v=JSON.parse(saved.result.content[0].text);assert.equal(v.space_id,shared.id);
 assert.equal((await req('/api/nodes',{headers:{Authorization:'Bearer '+guest.invited.key}})).status,401);
 const ownerHeaders={Authorization:'Bearer '+OWNER};
 const snapshot=await (await checkStatus(await req(ns+'/backup',{headers:ownerHeaders}),200,'shared snapshot')).json();
 assert.equal(snapshot.entries.length,1);assert.equal(snapshot.entries[0].content,'Fiche fictive');
 assert.ok(!JSON.stringify(snapshot).includes('key_hash'));assert.ok(!JSON.stringify(snapshot).includes(guest.invited.key));
 assert.equal((await req(ns+'/backup',{headers:{Authorization:'Bearer '+guest.invited.key}})).status,403);
 const restoreId=crypto.randomUUID(),payload={label:'Copie locale',restore_id:restoreId,backup:snapshot};
 const restored=await (await checkStatus(await postJson('/api/shared/restore',payload,OWNER),201,'restore atomic')).json();assert.equal(restored.restored,1);
 assert.equal((await postJson('/api/shared/restore',payload,OWNER)).status,409);
 const copy='/api/shared/spaces/'+restoreId;
 const restoredEntries=await (await req(copy+'/entries',{headers:ownerHeaders})).json();assert.equal(restoredEntries.length,1);assert.notEqual(restoredEntries[0].id,v.id);
 assert.deepEqual(await (await req(copy+'/access',{headers:ownerHeaders})).json(),[]);
 assert.equal((await req(copy+'/entries',{headers:{Authorization:'Bearer '+guest.invited.key}})).status,404);
 assert.equal((await postJson('/api/shared/restore',payload,guest.invited.key)).status,403);
 const brokenId=crypto.randomUUID();
 await db.prepare("CREATE TRIGGER test_restore_failure BEFORE INSERT ON shared_entries WHEN new.space_id='"+brokenId+"' BEGIN SELECT RAISE(ABORT,'local_forced_failure'); END;").run();
 assert.equal((await postJson('/api/shared/restore',{...payload,restore_id:brokenId},OWNER)).status,500);
 assert.equal(await db.prepare('SELECT id FROM shared_spaces WHERE id=?').bind(brokenId).first(),null);
 await db.prepare('DROP TRIGGER test_restore_failure').run();
 const down=await req(ns+'/access/'+guest.invite.id,{method:'PATCH',headers:{...ownerHeaders,'Content-Type':'application/json'},body:JSON.stringify({role:'read'})});assert.equal(down.status,200);
 const downgraded=await (await rpc('tools/list',{},bearer)).json();assert.ok(downgraded.result.tools.every(x=>x.annotations.readOnlyHint));
 const deniedWrite=await (await rpc('tools/call',{name:'shared_create_entry',arguments:{space_id:shared.id,title:'Interdit',content:'x'}},bearer)).json();assert.ok(deniedWrite.error);
 const downHist=await (await req(ns+'/history',{headers:ownerHeaders})).json();assert.equal(downHist[0].action,'downgrade');
 console.log('PASS local D1 shared snapshot, atomic clone, isolated permissions, replay refusal and immediate OAuth downgrade');
 assert.equal((await req(ns+'/access/'+guest.invite.id,{method:'DELETE',headers:{Authorization:'Bearer '+OWNER}})).status,200);
 assert.equal((await rpc('tools/list',{},bearer)).status,401);
 const afterRevoke=await postForm('/oauth/token',{grant_type:'refresh_token',client_id:client,refresh_token:guest.tokens.refresh_token,resource});
 assert.equal(afterRevoke.status,400);
 assert.equal((await rpc('tools/list',{},reader.tokens.access_token)).status,200);
 console.log('PASS individual OAuth grants, separated toolsets, read-only permissions and revoked grant');
 const mp=await (await postJson('/api/nodes',{type:'project',title:'Fixture missions'},OWNER)).json();
 const missionCall=async(name,args,token=refreshed.access_token)=>{const j=await (await rpc('tools/call',{name,arguments:args},token)).json();assert.ok(!j.error&&!j.result.isError,JSON.stringify(j));return JSON.parse(j.result.content[0].text);};
 const createdMission=await missionCall('start_mission',{project_id:mp.id,request_id:'local-oauth-mission',title:'Fixture mission',objective:'Vérification OAuth',kind:'research'});
 const missionRead=await grant(true,'brain:read');
 assert.equal((await missionCall('prepare_mission',{id:createdMission.node.id},missionRead.access_token)).mission_kind,'research');
 assert.equal((await db.prepare("SELECT calls FROM mcp_mission_usage_daily WHERE kind='research'").first()).calls,2);
 const forbidden=await (await rpc('tools/call',{name:'start_mission',arguments:{project_id:mp.id,request_id:'no',title:'No',objective:'No',kind:'research'}},missionRead.access_token)).json();assert.ok(forbidden.error);
 assert.ok(!(await (await rpc('tools/list',{},reader.tokens.access_token)).json()).result.tools.some(t=>t.name==='start_mission'));
 console.log('PASS mission MCP OAuth owner/read permissions, guest isolation and D1 category aggregate');
 const smart=await missionCall('smart_prepare_mission',{id:createdMission.node.id,max_chars:2500},missionRead.access_token);assert.ok(JSON.stringify(smart).length<=2500);assert.equal(smart.mission_id,createdMission.node.id);
 const digest=await missionCall('daily_digest',{},missionRead.access_token);assert.equal(digest.rows.length,1);
 assert.equal((await req('/api/galaxy')).status,401);
 const galaxy=await (await req('/api/galaxy',{headers:{Authorization:'Bearer '+OWNER}})).json();assert.ok(galaxy.rows.some(n=>n.id===mp.id));assert.ok(galaxy.rows.every(n=>!('content' in n)));
 assert.ok(!(await (await rpc('tools/list',{},reader.tokens.access_token)).json()).result.tools.some(t=>t.name==='smart_prepare_mission'));
 console.log('PASS V0.13 real D1 graph projection, daily Cron digest, smart mission OAuth and guest isolation');
 const health=await missionCall('memory_health',{type:'project'},missionRead.access_token);assert.ok(health.rows.some(n=>n.id===mp.id));assert.ok(health.rows.every(n=>!('content' in n)));
 const evolution=await missionCall('memory_evolution',{},missionRead.access_token);assert.equal(evolution.rows.length,1);assert.equal(evolution.rows[0].partial,false);
 assert.equal((await req('/api/memory-health')).status,401);
 const guestTools=(await (await rpc('tools/list',{},reader.tokens.access_token)).json()).result.tools;assert.ok(!guestTools.some(t=>['memory_health','memory_evolution'].includes(t.name)));
 console.log('PASS V0.15 real D1 memory health, Cron evolution, OAuth read and guest isolation');
 const releaseWrite=await grant(true);
 const release=await missionCall('create_release',{project_id:mp.id,version:'0.17',title:'Fixture version'},releaseWrite.access_token);
 const proof=await missionCall('save_report',{node:{title:'Preuve locale',content:'Résultat local de test',project_id:mp.id}},releaseWrite.access_token);
 const stage=await missionCall('validate_release_stage',{id:release.release.id,revision:release.release.revision,stage:'development',action:'validate',report_id:proof.id,reason:'Développement constaté localement',confirmed:true},releaseWrite.access_token);
 assert.equal(stage.percent,33);
 const releaseRead=await grant(true,'brain:read');
 const releaseBoard=await missionCall('release_board',{project_id:mp.id},releaseRead.access_token);assert.equal(releaseBoard.versions[0].percent,33);
 assert.ok((await (await rpc('tools/call',{name:'validate_release_stage',arguments:{id:stage.id,revision:stage.revision,stage:'tests',action:'validate',report_id:proof.id,reason:'Test',confirmed:true}},releaseRead.access_token)).json()).error);
 assert.ok(!guestTools.some(t=>['release_board','create_release','validate_release_stage','release_history','project_progress_history','validate_roadmap_task'].includes(t.name)));
 const progressHistory=await missionCall('project_progress_history',{project_id:mp.id},releaseRead.access_token);assert.ok(progressHistory.events.length>0);
 console.log('PASS V0.17 OAuth D1 version, preuves, historique, lecture et isolation');
 const memoryWrite=await grant(true);
 const mem1=await missionCall('save_knowledge',{node:{title:'Test local backup',content:'Même texte'}},memoryWrite.access_token);
 const mem2=await missionCall('save_knowledge',{node:{title:'Test local backup',content:'Même texte'}},memoryWrite.access_token);
 const memoryRead=await grant(true,'brain:read');
 const matches=await missionCall('search_memory',{q:'sauvegarde'},memoryRead.access_token);
 assert.ok(matches.results.some(n=>n.id===mem1.id));
 const quality=await missionCall('memory_review',{id:mem1.id},memoryRead.access_token);
 assert.ok(quality.duplicates.some(n=>n.id===mem2.id));
 const reviewArgs={id:mem1.id,revision:mem1.revision,confirmed:true};
 assert.ok((await (await rpc('tools/call',{name:'mark_memory_reviewed',arguments:reviewArgs},memoryRead.access_token)).json()).error);
 const memoryWrite2=await grant(true);
 const reviewed=await missionCall('mark_memory_reviewed',reviewArgs,memoryWrite2.access_token);
 const consolidated=await missionCall('archive_memory_duplicate',{id:mem1.id,revision:reviewed.revision,keep_id:mem2.id,keep_revision:mem2.revision,confirmed:true},memoryWrite2.access_token);
 assert.equal(consolidated.status,'archived');
 assert.ok(!(await missionCall('search_memory',{q:'sauvegarde'},memoryWrite2.access_token)).results.some(n=>n.id===mem1.id));
 assert.ok(!guestTools.some(t=>['mark_memory_reviewed','archive_memory_duplicate','memory_review'].includes(t.name)));
 console.log('PASS V0.18 local D1 concept search, duplicate archive, review, OAuth scopes and guest isolation');
 const doc19Response=await req('/api/nodes',{method:'POST',headers:{Authorization:'Bearer '+OWNER,'Content-Type':'application/json'},body:JSON.stringify({type:'document',title:'Fixture PDF V019'})});assert.equal(doc19Response.status,201);const doc19=await doc19Response.json();
 const doc19Path='/api/nodes/'+doc19.id+'/file',doc19Headers={Authorization:'Bearer '+OWNER,'Content-Type':'application/json'};
 const attached19=await req(doc19Path,{method:'POST',headers:doc19Headers,body:JSON.stringify({filename:'test.pdf',data_base64:Buffer.from('%PDF-1.4\n%%EOF').toString('base64')})});assert.equal(attached19.status,201);const attachedFile=(await attached19.json()).file;
 const a19={sha256:attachedFile.sha256,revision:0,confirmed:true,text:'[Page 1]\nSpectroscopie documentaire unique.',analysis:{method:'pdf-text',language:'fra',pages_total:1,pages_processed:1,ocr_pages:0,partial:false}};
 const indexed19=await req(doc19Path+'-analysis',{method:'POST',headers:doc19Headers,body:JSON.stringify(a19)});assert.equal(indexed19.status,200);
 const doc19Read=await grant(true,'brain:read');
 assert.equal((await missionCall('document_digest',{id:doc19.id},doc19Read.access_token)).excerpts[0].page,1);
 assert.ok((await missionCall('search_memory',{q:'spectroscopie'},doc19Read.access_token)).results.some(n=>n.id===doc19.id));
 assert.ok(!guestTools.some(t=>t.name==='document_digest'));
 console.log('PASS V0.19 local D1 confirmed index, FTS and OAuth document digest, guest isolation');
 const search20=await missionCall('search_documents',{q:'spectroscopie documentaire',match:'phrase',format:'pdf'},doc19Read.access_token);assert.equal(search20.results[0].id,doc19.id);
 const read20=await missionCall('read_document_section',{id:doc19.id,section:0},doc19Read.access_token);assert.equal(read20.page,1);assert.ok(read20.text.includes('Spectroscopie'));
 const passages20=await missionCall('find_document_passages',{id:doc19.id,q:'spectroscopie'},doc19Read.access_token);assert.equal(passages20.results[0].page,1);
 assert.ok(!guestTools.some(t=>['search_documents','read_document_section','find_document_passages'].includes(t.name)));
 console.log('PASS V0.20 OAuth D1 document search, section reader, passages, guest isolation');
 const note21=await (await postJson('/api/nodes',{type:'knowledge',title:'Fixture recherche',content:'Spectroscopie documentaire unique.'},OWNER)).json();
 const ctx21=await missionCall('research_context',{q:'spectroscopie',max_chars:1500},doc19Read.access_token);
 assert.ok(ctx21.sources.some(r=>r.id===doc19.id&&r.source==='attachment'));assert.ok(ctx21.sources.some(r=>r.id===note21.id&&r.source==='content'));assert.ok(JSON.stringify(ctx21).length<=1500);
 const compare21=await missionCall('compare_research_documents',{q:'spectroscopie',ids:[doc19.id,note21.id]},doc19Read.access_token);assert.deepEqual(compare21.documents.map(r=>r.status),['matched','unavailable']);
 assert.ok(!guestTools.some(t=>['research_context','compare_research_documents'].includes(t.name)));
 console.log('PASS V0.21 OAuth D1 cross-source research, comparison, budget and guest isolation');
 const pilot22=await missionCall('pilot_briefing',{days:7,limit:10,max_chars:8000},doc19Read.access_token);assert.ok(pilot22.totals.projects>=1);assert.ok(pilot22.projects.some(x=>x.id===mp.id));assert.ok(JSON.stringify(pilot22).length<=8000);
 const pilotCompact=await missionCall('pilot_briefing',{days:1,max_chars:1500},doc19Read.access_token);assert.ok(JSON.stringify(pilotCompact).length<=1500);assert.ok(!guestTools.some(t=>t.name==='pilot_briefing'));assert.equal((await req('/api/pilot')).status,401);
 console.log('PASS V0.22 OAuth D1 live briefing, scope, isolation and budget');
 const wfWrite=await grant(true);
 const wfTemplate=await missionCall('workflow_engine_create',{request_id:'oauth-wf',title:'Workflow OAuth fixture',steps:[{kind:'manual',title:'Manual'},{kind:'approval',title:'Approval'}]},wfWrite.access_token);
 const wfRun=await missionCall('workflow_engine_start',{request_id:'oauth-run',template_id:wfTemplate.template.id,project_id:mp.id},wfWrite.access_token);
 assert.equal(wfRun.run.state,'waiting');const wfNext=await missionCall('workflow_engine_transition',{id:wfRun.run.id,revision:wfRun.run.revision,action:'complete',result:'OAuth test',confirmed:true},wfWrite.access_token);
 assert.equal(wfNext.cursor,1);const wfApprove={id:wfNext.id,revision:wfNext.revision,action:'approve',result:'Local owner fixture',confirmed:true};
 const wfDenied=await (await rpc('tools/call',{name:'workflow_engine_transition',arguments:wfApprove},wfWrite.access_token)).json();assert.ok(wfDenied.error||wfDenied.result?.isError);
 const approved=await req('/api/workflow-engine/transition',{method:'PATCH',headers:doc19Headers,body:JSON.stringify(wfApprove)});assert.equal(approved.status,200);assert.equal((await approved.json()).state,'done');
 const wfRead=await grant(true,'brain:read');assert.equal((await missionCall('workflow_engine_run',{id:wfNext.id},wfRead.access_token)).state,'done');
 assert.ok(!guestTools.some(t=>t.name.startsWith('workflow_engine_')));
 console.log('PASS V0.23 OAuth D1 workflow reads, writes, owner approval and guest isolation');
 const agentWrite=await grant(true);
 const agentMission=await missionCall('start_mission',{project_id:mp.id,request_id:'agent-oauth-mission',title:'Agent mission',objective:'Fixture',kind:'research'},agentWrite.access_token);
 const prof=await missionCall('agent_create',{request_id:'agent-oauth',title:'Researcher',role:'Research',kinds:['research'],default_budget:1000},agentWrite.access_token);
 const suggestion=await missionCall('agent_recommend',{mission_id:agentMission.node.id},agentWrite.access_token);assert.equal(suggestion.candidates[0].id,prof.profile.id);
 const assigned=await missionCall('agent_assign',{mission_id:agentMission.node.id,agent_id:prof.profile.id},agentWrite.access_token);
 const started=await missionCall('agent_transition',{id:assigned.assignment.id,revision:assigned.assignment.revision,action:'start',reason:'Fixture',confirmed:true},agentWrite.access_token);assert.equal(started.state,'running');
 const ar=await missionCall('record_mission_report',{mission_id:agentMission.node.id,request_id:'agent-oauth-report',title:'Report',work_done:'Local work',results:'Test'},agentWrite.access_token);
 const submitted=await missionCall('agent_transition',{id:started.id,revision:started.revision,action:'submit',reason:'Fixture',confirmed:true,report_id:ar.node.id,estimated_tokens:400},agentWrite.access_token);
 const approval={id:submitted.id,revision:submitted.revision,action:'approve',reason:'Local owner',confirmed:true};
 const agentDenied=await (await rpc('tools/call',{name:'agent_transition',arguments:approval},agentWrite.access_token)).json();assert.ok(agentDenied.error||agentDenied.result?.isError);
 const accepted=await req('/api/agents/transition',{method:'PATCH',headers:doc19Headers,body:JSON.stringify(approval)});assert.equal(accepted.status,200);assert.equal((await accepted.json()).state,'approved');
 const agentRead=await grant(true,'brain:read');assert.equal((await missionCall('agent_assignment',{id:submitted.id},agentRead.access_token)).estimated_used,400);assert.ok(!guestTools.some(t=>t.name.startsWith('agent_')));
 console.log('PASS V0.24 OAuth D1 agent profile, mission assignment, report, budget and owner validation; guest isolation');
 console.log('OAuth end-to-end: all local checks passed.');
}finally{await mf.dispose();}

