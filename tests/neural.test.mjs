import {test} from 'node:test';
import assert from 'node:assert/strict';
import {neuralLayout,neuralPoint,introBranches,growthProgress} from '../public/neural-layout.mjs';
import {startNeuralBoot,NEURAL_BOOT_MS} from '../public/neural-boot.mjs';
test('Carte neuronale : groupes déterministes, projet central, aucune fiche perdue',()=>{
 const nodes=[{id:'p',type:'project',title:'Projet'},{id:'a',type:'note',project_id:'p'},{id:'b',type:'skill'},{id:'c',type:'skill'}];
 const a=neuralLayout(nodes),b=neuralLayout([...nodes].reverse());
 assert.deepEqual(a.positions,b.positions);assert.equal(a.positions.size,4);assert.equal(a.clusters.length,2);
 const p=a.clusters.find(c=>c.hub==='p');assert.deepEqual(a.positions.get('p'),{x:p.x,y:p.y,z:0});
 for(const c of a.clusters)for(const n of c.members){const v=a.positions.get(n.id);assert.ok(Math.hypot(v.x-c.x,v.y-c.y)<=c.radius);}
 const [x,y]=a.clusters;assert.ok(Math.hypot(x.x-y.x,x.y-y.y)>x.radius+y.radius);
});
test('Carte neuronale : plafond de 3000 groupes, coordonnées finies et projection tactile',()=>{
 const nodes=Array.from({length:3000},(_,i)=>({id:String(i),type:'project',title:String(i)}));
 const {positions}=neuralLayout(nodes);assert.equal(positions.size,3000);
 for(const p of positions.values())assert.ok(Math.hypot(p.x,p.y)<=1.27);
 const p=positions.get('10');const q=neuralPoint(p,{zoom:3,target:p},390,500);assert.equal(q.x,195);assert.equal(q.y,250);assert.ok(Math.abs(q.scale-397.8)<1e-8);
});
test('Intro : branches déterministes, croissance bornée, enfants après parents',()=>{
 const branches=introBranches();assert.deepEqual(branches,introBranches());assert.ok(branches.length>300);
 for(const b of branches){assert.equal(growthProgress(b,0),0);assert.equal(growthProgress(b,1),1);if(b.x||b.y){const parent=branches.find(a=>a.x2===b.x&&a.y2===b.y);assert.ok(parent);assert.ok(b.start+1e-10>=parent.start+parent.duration);}}
});
test('Intro : réduction des mouvements respectée',()=>{
 assert.equal(startNeuralBoot({getElementById:()=>({hidden:true})},{matchMedia:()=>({matches:true})}),undefined);
 assert.ok(NEURAL_BOOT_MS<5000);
});
test('Intro : dessin, passage, restauration et annulation',()=>{
 const ids=Object.fromEntries(['boot','boot-canvas','boot-skip','boot-video','boot-3d','boot-sound','login','app'].map(id=>[id,new EventTarget()]));
 for(const el of Object.values(ids)){el.hidden=true;el.inert=false;}ids.app.inert=true;
 let lines=0,queued,cleared=0;ids['boot-canvas'].getContext=()=>({setTransform(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){lines++},stroke(){},arc(){},fill(){}});
 const doc=new EventTarget();doc.getElementById=id=>ids[id];const win=new EventTarget();
 Object.assign(win,{innerWidth:390,innerHeight:844,performance:{now:()=>0},requestAnimationFrame:f=>(queued=f,1),cancelAnimationFrame:()=>queued=null,setTimeout:()=>2,clearTimeout:()=>cleared++});
 const finish=startNeuralBoot(doc,win);assert.equal(ids.boot.hidden,false);assert.equal(ids.login.inert,true);
 queued(1400);assert.ok(lines>0);
 ids['boot-skip'].dispatchEvent(new Event('click'));finish();assert.equal(ids.boot.hidden,true);assert.equal(ids.login.inert,false);assert.equal(ids.app.inert,true);assert.equal(cleared,1);assert.equal(queued,null);
});
