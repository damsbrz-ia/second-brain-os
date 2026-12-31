import test from 'node:test';
import assert from 'node:assert/strict';
import {opticalFrame,startLarpBoot,LARP_BOOT_MS} from '../public/larp-boot.mjs';
test('LARP optical intro: deterministic bounded geometry, no data particles or external dependencies',()=>{
 for(const t of [0,.15,.4,.7,1]){
  const frame=opticalFrame(t);assert.deepEqual(frame,opticalFrame(t));assert.equal(frame.rings.length,11);
  for(const ring of frame.rings){assert.equal(ring.points.length,97);assert.ok(ring.points.flat().every(Number.isFinite));assert.ok(ring.alpha>=0&&ring.alpha<=1);}
  assert.ok(frame.fade>=0&&frame.fade<=1);
 }
 assert.equal(opticalFrame(0).open,0);assert.equal(opticalFrame(1).fade,0);
});
test('LARP intro: rendering, pixel cap, skip, reduced motion and resource cleanup',()=>{
 const ids=Object.fromEntries(['boot','boot-canvas','boot-skip','boot-video','boot-3d','boot-sound','login','app'].map(id=>[id,new EventTarget()]));
 for(const el of Object.values(ids)){el.hidden=true;el.inert=false;}ids.app.inert=true;
 let lines=0,strokes=0,queued,cleared=0,focus=0;ids['boot-canvas'].getContext=()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){lines++},stroke(){strokes++}});
 const doc=new EventTarget();doc.getElementById=id=>ids[id];doc.activeElement={isConnected:true,focus(){focus++}};
 const win=new EventTarget();const motion=new EventTarget();motion.matches=false;
 Object.assign(win,{innerWidth:390,innerHeight:844,devicePixelRatio:3,matchMedia:()=>motion,performance:{now:()=>0},requestAnimationFrame:f=>(queued=f,1),cancelAnimationFrame:()=>queued=null,setTimeout:()=>2,clearTimeout:()=>cleared++});
 const finish=startLarpBoot(doc,win);assert.equal(ids.boot.hidden,false);assert.equal(ids.login.inert,true);assert.ok(ids['boot-canvas'].width*ids['boot-canvas'].height<=1002000);
 queued(1400);assert.ok(lines>1000&&strokes>0);ids['boot-skip'].dispatchEvent(new Event('click'));finish();
 assert.equal(ids.boot.hidden,true);assert.equal(ids.login.inert,false);assert.equal(ids.app.inert,true);assert.equal(queued,null);assert.equal(cleared,1);assert.equal(focus,1);
 motion.matches=true;assert.equal(startLarpBoot(doc,win),undefined);assert.ok(LARP_BOOT_MS<5000);
 motion.matches=false;startLarpBoot(doc,win);queued(LARP_BOOT_MS+1);assert.equal(ids.boot.hidden,true);
});
