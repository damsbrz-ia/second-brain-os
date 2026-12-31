// Abstract optical instrument: geometry only, not a graph or a private-data loading screen.
export const LARP_BOOT_MS=4200;
const TAU=Math.PI*2;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>1-(1-clamp(t))**3;
export function opticalFrame(progress){
 const p=clamp(progress),open=ease(p/.32),fold=ease((p-.48)/.42);
 const yaw=.55+p*1.6,pitch=.38+.52*Math.sin(p*Math.PI);
 const rings=[];
 for(let k=0;k<11;k++){
  const radius=(.28+k*.061)*open;
  const tilt=k%2===0?.68:-.52;
  const points=[];
  for(let i=0;i<=96;i++){
   const t=i/96*TAU;
   const a=t+p*(.35+k*.025);
   const wobble=.07*Math.sin(a*3+k*.8)*(1-fold);
   const x=(radius+wobble)*Math.cos(a),z=(radius+wobble)*Math.sin(a);
   const y=(k-5)*.045*(1-fold)+Math.sin(a)*radius*Math.sin(tilt)*(1-fold);
   const X=Math.cos(yaw)*x+Math.sin(yaw)*z,Z=-Math.sin(yaw)*x+Math.cos(yaw)*z;
   const Y=Math.cos(pitch)*y-Math.sin(pitch)*Z,depth=Math.sin(pitch)*y+Math.cos(pitch)*Z;
   const perspective=2.8/(2.8-depth);
   points.push([X*perspective,Y*perspective,depth]);
  }
  rings.push({points,color:['#65eada','#789fff','#ca9aff','#efb179'][k%4],alpha:(.28+.07*(k%4))*open});
 }
 return {rings,open,fold,fade:1-ease((p-.91)/.09)};
}
export function startLarpBoot(doc,win){
 const root=doc.getElementById('boot'),canvas=doc.getElementById('boot-canvas'),skip=doc.getElementById('boot-skip');
 const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 if(!root||!canvas||!skip||doc.hidden||motion?.matches)return;
 let ctx;try{ctx=canvas.getContext('2d');}catch{}if(!ctx)return;
 const previous=doc.activeElement,underneath=['login','app'].map(id=>doc.getElementById(id)).filter(Boolean).map(el=>[el,el.inert]);
 const listeners=[];let stopped=false,frame=0,timer=0,width=0,height=0,last=-Infinity;
 function on(el,name,fn){el?.addEventListener?.(name,fn);listeners.push(()=>el?.removeEventListener?.(name,fn));}
 function finish(){if(stopped)return;stopped=true;win.cancelAnimationFrame(frame);win.clearTimeout(timer);for(const off of listeners.splice(0))off();root.hidden=true;for(const [el,inert] of underneath)el.inert=inert;if(previous?.isConnected)previous.focus?.();}
 function resize(){width=Math.max(1,win.innerWidth);height=Math.max(1,win.innerHeight);const d=Math.min(win.devicePixelRatio||1,1.5,Math.sqrt(1000000/(width*height)));canvas.width=Math.max(1,Math.round(width*d));canvas.height=Math.max(1,Math.round(height*d));ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);}
 function draw(now){
  if(stopped)return;const p=(now-start)/LARP_BOOT_MS;if(p>=1){finish();return;}if(now-last<30){frame=win.requestAnimationFrame(draw);return;}last=now;
  const f=opticalFrame(p),cx=width*.5,cy=height*.42,scale=Math.min(width*.51,height*.38);
  ctx.clearRect(0,0,width,height);ctx.lineJoin='round';
  for(const ring of f.rings){
   ctx.beginPath();for(let i=0;i<ring.points.length;i++){const [x,y]=ring.points[i];if(i===0)ctx.moveTo(cx+x*scale,cy+y*scale);else ctx.lineTo(cx+x*scale,cy+y*scale);}
   ctx.strokeStyle=ring.color;ctx.globalAlpha=ring.alpha*f.fade;ctx.lineWidth=3.5;ctx.stroke();ctx.globalAlpha=Math.min(1,ring.alpha*2.7)*f.fade;ctx.lineWidth=.85;ctx.stroke();
  }
  // Instrument reticle: four line segments, no artificial stars or nodes.
  ctx.globalAlpha=.55*f.open*f.fade;ctx.strokeStyle='#93b8c5';ctx.lineWidth=1;
  for(let i=0;i<4;i++){const t=i*TAU/4;ctx.beginPath();ctx.moveTo(cx+Math.cos(t)*scale*.93,cy+Math.sin(t)*scale*.93);ctx.lineTo(cx+Math.cos(t)*scale,cy+Math.sin(t)*scale);ctx.stroke();}
  ctx.globalAlpha=1;frame=win.requestAnimationFrame(draw);
 }
 resize();for(const [el] of underneath)el.inert=true;
 for(const id of ['boot-3d','boot-video','boot-sound']){const el=doc.getElementById(id);if(el)el.hidden=true;}
 canvas.hidden=false;root.hidden=false;skip.focus?.();on(skip,'click',finish);on(win,'resize',resize);on(win,'pagehide',finish);on(win,'keydown',e=>{if(e.key==='Escape')finish();});on(doc,'visibilitychange',()=>{if(doc.hidden)finish();});on(motion,'change',e=>{if(e.matches)finish();});
 const start=win.performance.now();timer=win.setTimeout(finish,LARP_BOOT_MS+150);frame=win.requestAnimationFrame(draw);return finish;
}
