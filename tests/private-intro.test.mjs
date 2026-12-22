import test from 'node:test';
import assert from 'node:assert/strict';
import {validIntro,savePrivateIntro,readPrivateIntro,removePrivateIntro,startPrivateVideo,startPreferredBoot,MAX_INTRO_BYTES} from '../public/private-intro.mjs';
import worker from '../src/worker.mjs';

const movie=new Blob(['synthetic test bytes'],{type:'video/mp4'});
function database(){
 const records=new Map();let initialized=false,closes=0;
 const index={open(){
  const req={};queueMicrotask(()=>{
   const db={close(){closes++;},objectStoreNames:{contains:()=>initialized},createObjectStore(){initialized=true;},
    transaction(_,mode){const tx={abort(){},objectStore(){return {
     get:key=>op(()=>records.get(key)),put:(blob,key)=>op(()=>{records.set(key,blob);return key;}),delete:key=>op(()=>records.delete(key))
    }}};
     function op(action){const r={};queueMicrotask(()=>{r.result=action();r.onsuccess?.();tx.oncomplete?.()});return r;}
     return tx;
    }};
   req.result=db;if(!initialized)req.onupgradeneeded?.();req.onsuccess?.();
  });return req;
 }};
 return {index,records,closes:()=>closes};
}
test('La vidéo privée est enregistrée, lue et supprimée dans IndexedDB seulement',async()=>{
 const {index,records,closes}=database(),win={indexedDB:index,setTimeout,clearTimeout};
 assert.equal(await readPrivateIntro(win),null);
 await savePrivateIntro(win,movie);assert.equal(records.size,1);assert.equal(await (await readPrivateIntro(win)).text(),'synthetic test bytes');
 await removePrivateIntro(win);assert.equal(await readPrivateIntro(win),null);
 assert.equal(closes(),5);
 assert.equal(validIntro(new Blob(['x'],{type:'text/plain'})),false);
 assert.equal(validIntro(new Blob([],{type:'video/mp4'})),false);
 assert.equal(validIntro(new Blob([new Uint8Array(MAX_INTRO_BYTES+1)],{type:'video/mp4'})),false);
 await assert.rejects(savePrivateIntro(win,new Blob(['x'])),/MP4/);
 await assert.rejects(readPrivateIntro({setTimeout,clearTimeout}),/indisponible/);
});
class El extends EventTarget{
 constructor(hidden=false){super();this.hidden=hidden;this.inert=false;this.isConnected=true;}
 focus(){this.focused=true;}removeAttribute(){this.src='';}
}
function playback({reject=false,reduce=false}={}){
 const ids=Object.fromEntries(['boot','boot-video','boot-skip','boot-sound','boot-caption','boot-canvas','boot-3d','login','app'].map(id=>[id,new El(['boot','boot-video','boot-sound','boot-3d'].includes(id))]));
 const video=ids['boot-video'];video.duration=17.4;video.play=()=>reject?Promise.reject(new Error('autoplay blocked')):Promise.resolve();video.pause=()=>video.paused=true;video.load=()=>{};
 ids.app.inert=true;
 const doc=Object.assign(new EventTarget(),{getElementById:id=>ids[id],activeElement:new El(),hidden:false});
 const timeouts=new Map(),urls=[],revoked=[];let serial=0;
 const motion=Object.assign(new EventTarget(),{matches:reduce});
 const win=Object.assign(new EventTarget(),{matchMedia:()=>motion,URL:{createObjectURL(blob){assert.equal(blob,movie);urls.push('blob:local');return 'blob:local'},revokeObjectURL(url){revoked.push(url)}},
 setTimeout(fn,ms){timeouts.set(++serial,{fn,ms});return serial;},clearTimeout(id){timeouts.delete(id);}});
 return {doc,win,ids,video,urls,revoked,timeouts,motion};
}
test('Lecture de 17,4 secondes intacte, muette au départ, son volontaire, nettoyage à la fin',()=>{
 const {doc,win,ids,video,revoked,timeouts}=playback();let fallback=0;
 const finish=startPrivateVideo(doc,win,movie,()=>fallback++);
 assert.equal(ids.boot.hidden,false);assert.equal(video.muted,true);assert.equal(video.playsInline,true);
 assert.equal(ids['boot-caption'].hidden,true);assert.equal(ids.login.inert,true);
 video.dispatchEvent(new Event('playing'));assert.ok([...timeouts.values()].some(t=>t.ms===19200));
 ids['boot-sound'].dispatchEvent(new Event('click'));assert.equal(video.muted,false);
 video.dispatchEvent(new Event('ended'));finish();
 assert.equal(ids.boot.hidden,true);assert.equal(ids.login.inert,false);assert.equal(ids.app.inert,true);
 assert.equal(ids['boot-caption'].hidden,false);assert.equal(video.paused,true);assert.deepEqual(revoked,['blob:local']);assert.equal(timeouts.size,0);assert.equal(fallback,0);
});
test('Autoplay bloqué : fallback unique ; passer ou quitter ne relance rien',async()=>{
 const f=playback({reject:true});let fallback=0;
 startPrivateVideo(f.doc,f.win,movie,()=>fallback++);await Promise.resolve();await Promise.resolve();
 assert.equal(fallback,1);assert.equal(f.ids.boot.hidden,true);assert.equal(f.revoked.length,1);
 const g=playback();startPrivateVideo(g.doc,g.win,movie,()=>fallback++);
 g.ids['boot-skip'].dispatchEvent(new Event('click'));g.video.dispatchEvent(new Event('error'));
 assert.equal(g.ids.boot.hidden,true);assert.equal(fallback,1);
 const h=playback();startPrivateVideo(h.doc,h.win,movie,()=>fallback++);
 h.video.dispatchEvent(new Event('playing'));h.doc.hidden=true;h.doc.dispatchEvent(new Event('visibilitychange'));
 assert.equal(h.ids.boot.hidden,true);assert.equal(h.revoked.length,1);assert.equal(fallback,1);
});
test('Mouvement réduit et stockage indisponible ne bloquent pas le démarrage',async()=>{
 const f=playback({reduce:true});let fallback=0;
 await startPreferredBoot(f.doc,f.win,()=>fallback++);assert.equal(fallback,0);assert.equal(f.urls.length,0);
 const g=playback();await startPreferredBoot(g.doc,g.win,()=>fallback++);assert.equal(fallback,1);
});
test('La politique statique autorise les médias blob locaux sans élargir les scripts ou la connexion',async()=>{
 const r=await worker.fetch(new Request('https://test.local/'),{ASSETS:{fetch:async()=>new Response('shell')}});
 const csp=r.headers.get('content-security-policy');
 assert.ok(csp.includes("media-src 'self' blob:"));assert.ok(csp.includes("script-src 'self'"));assert.ok(csp.includes("connect-src 'self'"));
});
