import test from 'node:test';
import assert from 'node:assert/strict';
import {orbit,startBoot,BOOT_MS} from '../public/boot.mjs';
test('Trajectoire du trou noir converge vers le centre',()=>{let prev=Infinity;for(let i=0;i<=100;i++){const p=orbit(i/100,0,100);const r=p.scale;assert.ok(r<=prev);prev=r;}assert.deepEqual(orbit(1,0,100),{x:-0,y:0,scale:0});assert.equal(BOOT_MS,6500);});
test('Animation respecte la réduction des mouvements',()=>{const el={hidden:true};assert.equal(startBoot({getElementById:()=>el},{matchMedia:()=>({matches:true})}),undefined);assert.equal(el.hidden,true);});
import {mesh,trajectory} from '../public/boot-webgl.mjs';
test('V0.16 : trois maillages volumétriques avec normales et couleurs',()=>{
 for(let i=0;i<3;i++){const m=mesh(i);assert.equal(m.length%27,0);assert.ok(m.length>=324);assert.ok(m.every(Number.isFinite));const z=Array.from(m).filter((_,j)=>j%9===2);assert.ok(Math.max(...z)>Math.min(...z));}
});
test('V0.16 : orbite 3D converge et disparaît à l’horizon',()=>{
 for(let i=0;i<27;i++){const start=trajectory(0,i),mid=trajectory(.5,i),end=trajectory(1,i);assert.ok(Math.hypot(...mid.center)<Math.hypot(...start.center));assert.equal(Math.hypot(...end.center),0);assert.equal(end.fade,0);assert.equal(end.size,0);}
});
test('V0.16 : arrêt du repli, verrouillage temporaire et restitution des contrôles',()=>{
 const handlers=new Map(),skipHandlers=new Map(),docHandlers=new Map();
 let cancelled=0,cleared=0,focus=0;const login={inert:false},app={inert:true},root={hidden:true};
 const canvas={hidden:false,getContext:()=>({setTransform(){}})};
 const gpu={hidden:true,getContext:()=>null,addEventListener(){},removeEventListener(){}};
 const skip={focus(){focus++},addEventListener:(n,f)=>skipHandlers.set(n,f),removeEventListener:n=>skipHandlers.delete(n)};
 const doc={getElementById:id=>({'boot':root,'boot-canvas':canvas,'boot-3d':gpu,'boot-skip':skip,login,app}[id]),addEventListener:(n,f)=>docHandlers.set(n,f),removeEventListener:n=>docHandlers.delete(n),activeElement:{isConnected:true,focus(){focus++}}};
 const win={innerWidth:390,innerHeight:844,devicePixelRatio:3,matchMedia:()=>({matches:false}),performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame:()=>cancelled++,setTimeout:()=>2,clearTimeout:()=>cleared++,addEventListener:(n,f)=>handlers.set(n,f),removeEventListener:n=>handlers.delete(n)};
 const finish=startBoot(doc,win);assert.equal(root.hidden,false);assert.equal(canvas.hidden,false);assert.equal(gpu.hidden,true);assert.equal(login.inert,true);assert.ok(gpu.height<=901);
 skipHandlers.get('click')();finish();assert.equal(root.hidden,true);assert.equal(login.inert,false);assert.equal(app.inert,true);assert.equal(cancelled,1);assert.equal(cleared,1);assert.equal(focus,2);assert.equal(handlers.size,0);assert.equal(skipHandlers.size,0);assert.equal(docHandlers.size,0);
});
