import {introBranches,growthProgress} from './neural-layout.mjs';

export const NEURAL_BOOT_MS=3800;
export function startNeuralBoot(doc,win){
 const root=doc.getElementById('boot'),canvas=doc.getElementById('boot-canvas'),skip=doc.getElementById('boot-skip');
 const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 if(!root||!canvas||!skip||doc.hidden||motion?.matches)return;
 let ctx;try{ctx=canvas.getContext('2d');}catch{}if(!ctx)return;
 const branches=introBranches(),previous=doc.activeElement;
 const underneath=['login','app'].map(id=>doc.getElementById(id)).filter(Boolean).map(el=>[el,el.inert]);
 const listeners=[];let stopped=false,frame=0,timer=0,width=0,height=0,last=-Infinity;
 function on(el,name,fn){el?.addEventListener?.(name,fn);listeners.push(()=>el?.removeEventListener?.(name,fn));}
 function finish(){
  if(stopped)return;stopped=true;win.cancelAnimationFrame(frame);win.clearTimeout(timer);
  for(const off of listeners.splice(0))off();root.hidden=true;
  for(const [el,inert] of underneath)el.inert=inert;
  if(previous?.isConnected)previous.focus?.();
 }
 function resize(){
  width=win.innerWidth;height=win.innerHeight;
  const d=Math.min(win.devicePixelRatio||1,1.5,Math.sqrt(1000000/Math.max(1,width*height)));
  canvas.width=Math.max(1,Math.round(width*d));canvas.height=Math.max(1,Math.round(height*d));
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
 }
 function draw(now){
  if(stopped)return;const t=(now-start)/NEURAL_BOOT_MS;if(t>=1){finish();return;}
  if(now-last<30){frame=win.requestAnimationFrame(draw);return;}last=now;
  const scale=Math.min(width*.44,height*.30),cx=width*.5,cy=height*.40;
  ctx.fillStyle='#151622';ctx.fillRect(0,0,width,height);
  // All strokes first, then illuminated synapses on top.
  ctx.lineWidth=.85;
  for(const b of branches){
   const f=growthProgress(b,t);if(f===0)continue;
   ctx.beginPath();ctx.moveTo(cx+b.x*scale,cy+b.y*scale);
   ctx.lineTo(cx+(b.x+(b.x2-b.x)*f)*scale,cy+(b.y+(b.y2-b.y)*f)*scale);
   ctx.strokeStyle=b.color;ctx.globalAlpha=f===1?.26:.75;ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(const b of branches){
   const f=growthProgress(b,t);if(f===0)continue;
   const x=cx+(b.x+(b.x2-b.x)*f)*scale,y=cy+(b.y+(b.y2-b.y)*f)*scale;
   ctx.beginPath();ctx.arc(x,y,b.r*(f<1?.75:1),0,Math.PI*2);ctx.fillStyle=b.color;ctx.fill();
  }
  ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.fillStyle='#d3e8b3';ctx.fill();
  frame=win.requestAnimationFrame(draw);
 }
 resize();for(const [el] of underneath)el.inert=true;
 for(const id of ['boot-3d','boot-video','boot-sound']){const el=doc.getElementById(id);if(el)el.hidden=true;}
 canvas.hidden=false;root.hidden=false;skip.focus?.();
 on(skip,'click',finish);on(win,'resize',resize);on(win,'pagehide',finish);
 on(win,'keydown',e=>{if(e.key==='Escape')finish();});
 on(doc,'visibilitychange',()=>{if(doc.hidden)finish();});
 on(motion,'change',e=>{if(e.matches)finish();});
 const start=win.performance.now();timer=win.setTimeout(finish,NEURAL_BOOT_MS+150);frame=win.requestAnimationFrame(draw);
 return finish;
}
