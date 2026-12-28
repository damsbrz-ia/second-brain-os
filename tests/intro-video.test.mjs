import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {startVideoIntro,INTRO_SRC,INTRO_DURATION} from '../public/intro-video.mjs';
import worker from '../src/worker.mjs';
class El extends EventTarget{
 constructor(hidden=false){super();this.hidden=hidden;this.inert=false;this.isConnected=true;}
 focus(){this.focused=true;}removeAttribute(){this.src='';}
}
function playback({reject=false,reduce=false}={}){
 const ids=Object.fromEntries(['boot','boot-video','boot-skip','boot-sound','boot-caption','boot-canvas','boot-3d','login','app'].map(id=>[id,new El(['boot','boot-video','boot-sound','boot-3d'].includes(id))]));
 const video=ids['boot-video'];video.duration=INTRO_DURATION;video.play=()=>reject?Promise.reject(new Error('autoplay blocked')):Promise.resolve();video.pause=()=>video.paused=true;video.load=()=>{};ids.app.inert=true;
 const doc=Object.assign(new EventTarget(),{getElementById:id=>ids[id],activeElement:new El(),hidden:false});
 const timeouts=new Map();let serial=0;
 const motion=Object.assign(new EventTarget(),{matches:reduce});
 const win=Object.assign(new EventTarget(),{matchMedia:()=>motion,
 setTimeout(fn,ms){timeouts.set(++serial,{fn,ms});return serial;},clearTimeout(id){timeouts.delete(id);}});
 return {doc,win,ids,video,timeouts,motion};
}
test('L’intro publique est un asset fixe, du même site, et le fichier fourni reste intact',()=>{
 assert.equal(INTRO_SRC,'/intro-sb-os.mp4');assert.equal(INTRO_DURATION,17.4);
 const path=new URL('../public/intro-sb-os.mp4',import.meta.url),file=readFileSync(path);
 assert.equal(statSync(path).size,2375462);
 assert.equal(createHash('sha1').update('blob '+file.length+'\0').update(file).digest('hex'),'3ac1638f753209bc09fbcb3d1573ff23ab1a00ff');
 assert.ok(file.subarray(4,8).equals(Buffer.from('ftyp')));
 const app=readFileSync(new URL('../public/app.mjs',import.meta.url),'utf8');
 assert.ok(!app.includes('mountPrivateIntroSettings'));
});
test('Intro immédiate avant connexion, durée intacte, muette par défaut, son volontaire, fin et nettoyage',()=>{
 const {doc,win,ids,video,timeouts}=playback();let fallback=0;
 const finish=startVideoIntro(doc,win,()=>fallback++);
 assert.equal(ids.boot.hidden,false);assert.equal(video.src,INTRO_SRC);assert.equal(video.muted,true);assert.equal(video.playsInline,true);
 assert.equal(ids['boot-caption'].hidden,true);assert.equal(ids.login.inert,true);
 video.dispatchEvent(new Event('playing'));assert.ok([...timeouts.values()].some(t=>t.ms===19200));
 ids['boot-sound'].dispatchEvent(new Event('click'));assert.equal(video.muted,false);
 video.dispatchEvent(new Event('ended'));finish();
 assert.equal(ids.boot.hidden,true);assert.equal(ids.login.inert,false);assert.equal(ids.app.inert,true);
 assert.equal(ids['boot-caption'].hidden,false);assert.equal(video.paused,true);assert.equal(video.src,'');assert.equal(timeouts.size,0);assert.equal(fallback,0);
});
test('Autoplay bloqué, réseau trop lent et erreur média déclenchent un seul repli',async()=>{
 const f=playback({reject:true});let fallback=0;
 startVideoIntro(f.doc,f.win,()=>fallback++);await Promise.resolve();await Promise.resolve();
 assert.equal(fallback,1);assert.equal(f.ids.boot.hidden,true);
 const g=playback();startVideoIntro(g.doc,g.win,()=>fallback++);[...g.timeouts.values()].find(x=>x.ms===4200).fn();
 g.video.dispatchEvent(new Event('error'));assert.equal(fallback,2);assert.equal(g.ids.boot.hidden,true);
});
test('Passer, quitter ou mouvement réduit ne relancent rien',()=>{
 let fallback=0;const g=playback();startVideoIntro(g.doc,g.win,()=>fallback++);
 g.ids['boot-skip'].dispatchEvent(new Event('click'));g.video.dispatchEvent(new Event('error'));
 assert.equal(g.ids.boot.hidden,true);assert.equal(fallback,0);
 const h=playback();startVideoIntro(h.doc,h.win,()=>fallback++);h.video.dispatchEvent(new Event('playing'));
 h.doc.hidden=true;h.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(h.ids.boot.hidden,true);
 const f=playback({reduce:true});startVideoIntro(f.doc,f.win,()=>fallback++);assert.equal(f.video.src,undefined);assert.equal(fallback,0);
});
test('CSP statique : uniquement médias du site, sans ouverture scripts ou connexions',async()=>{
 const response=await worker.fetch(new Request('https://test.local/'),{ASSETS:{fetch:async()=>new Response('shell')}});
 const csp=response.headers.get('content-security-policy');
 assert.ok(csp.includes("media-src 'self';"));assert.ok(csp.includes("img-src 'self' data: blob:;"));assert.ok(csp.includes("worker-src 'self';"));assert.ok(!csp.match(/script-src[^;]*blob:/));
 assert.ok(csp.includes("script-src 'self'"));assert.ok(csp.includes("connect-src 'self'"));
});
