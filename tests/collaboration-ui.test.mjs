import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../src/worker.mjs';

class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.value='';this.hidden=false;this.textContent='';}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 focus(){}
 click(){}
 async submit(){return this.onsubmit?.({preventDefault(){}});}
}
const wait=async fn=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,5));}throw Error('État attendu non atteint.');};
test('V0.9 interface : création, invitation et clé d’invité sans exposition du coffre',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../migrations/0006_collaboration.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('../migrations/0007_shared_permissions.sql',import.meta.url),'utf8'));
 const env={OWNER_TOKEN:'z'.repeat(48),DB:{async batch(stmts){sql.exec('BEGIN');try{for(const st of stmts)await st.run();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}},prepare(q){return{bind(...p){const s=sql.prepare(q);return {async all(){return {results:s.all(...p)};},async first(){return s.get(...p)??null;},async run(){return s.run(...p);}};}};}},ASSETS:{fetch:async()=>new Response('shell')}};
 const html=readFileSync(new URL('../public/collaboration.html',import.meta.url),'utf8');
 function setup(hash=''){
  const elements=Object.fromEntries([...html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g)].map(m=>[m[2],Object.assign(new Element(m[1]),{hidden:m[0].includes(' hidden')})]));
  const prefix=k=>elements['share-'+k];
  globalThis.document={getElementById:id=>elements[id],createElement:t=>new Element(t),addEventListener(){}};
  globalThis.location={origin:'https://fixture.invalid',pathname:'/collaboration.html',hash};
  globalThis.history={replaceState(){globalThis.location.hash='';}};
  globalThis.fetch=async (path,options)=>worker.fetch(new Request(globalThis.location.origin+path,options),env);
  return prefix;
 }
 const keys=['document','location','history','fetch','confirm'];const globals=Object.fromEntries(keys.map(k=>[k,globalThis[k]]));
 try{
  let $=setup();
  await import('../public/collaboration.mjs?owner');
  $('key').value=env.OWNER_TOKEN;await $('login').submit();
  await wait(()=>!$('room').hidden&&$('status').textContent==='');
  $('name').value='Projet partagé';$('kind').value='project';await $('new').submit();
  await wait(()=>$('status').textContent==='Espace vide créé.');
  $('label').value='Camille Test';$('role').value='read';await $('invite').submit();
  await wait(()=>$('status').textContent==='Invitation prête. Rien n’a été envoyé.');
  const url=new URL($('secret-value').value);assert.equal(url.search,'');assert.match(url.hash,/^#invitation=sbi_/);
  // Test export puis restauration via les vrais handlers, D1 simulée par SQLite isolée.
  const originalSpace=$('select').value;
  let captured;const makeUrl=URL.createObjectURL,revoke=URL.revokeObjectURL,timer=globalThis.setTimeout;
  globalThis.confirm=()=>true;
  URL.createObjectURL=b=>{captured=b;return 'blob:fixture';};URL.revokeObjectURL=()=>{};
  globalThis.setTimeout=(fn,ms,...a)=>ms===30000?0:timer(fn,ms,...a);
  try{
   $('backup-password').value=$('backup-confirm').value='phrase secrète de test local';
   await $('backup-form').submit();await wait(()=>!!captured&&$('status').textContent.startsWith('Sauvegarde préparée'));
   assert.equal($('backup-password').value,'');
   $('backup-file').files=[captured];$('restore-password').value='phrase secrète de test local';$('restore-name').value='Copie isolée';
   await $('restore-form').submit();await wait(()=>$('status').textContent.startsWith('Nouvel espace restauré'));
   assert.notEqual($('select').value,originalSpace);assert.equal(sql.prepare('SELECT count(*) AS n FROM shared_spaces').get().n,2);
   assert.equal(sql.prepare('SELECT count(*) AS n FROM shared_access WHERE space_id=?').get($('select').value).n,0);
  }finally{URL.createObjectURL=makeUrl;URL.revokeObjectURL=revoke;globalThis.setTimeout=timer;}
  $('logout').onclick();assert.equal($('secret-value').value,'');
  $=setup(url.hash);await import('../public/collaboration.mjs?guest');
  assert.equal(globalThis.location.hash,'');assert.equal($('redeem').hidden,false);
  await $('redeem').submit();
  await wait(()=>$('status').textContent==='Invitation acceptée.');
  assert.match($('secret-value').value,/^sbm_/);
  assert.equal($('owner').hidden,true);assert.equal($('restore-panel').hidden,true);assert.equal($('new').hidden,true);assert.equal($('add').hidden,true);
  const a=sql.prepare('SELECT * FROM shared_access').get();assert.equal(a.invite_hash,null);assert.notEqual(a.key_hash,$('secret-value').value);
 }finally{for(const k of keys)if(globals[k]===undefined)delete globalThis[k];else globalThis[k]=globals[k];sql.close();}
});
