import {createBootRenderer} from './boot-webgl.mjs';
import {startPreferredBoot} from './private-intro.mjs';
export const BOOT_MS=6500;
export function orbit(t,angle,radius){const p=Math.min(1,Math.max(0,t)),r=radius*(1-p)**1.35;return {x:Math.cos(angle+p*8)*r,y:Math.sin(angle+p*8)*r*.58,scale:Math.max(0,1-p)};}
export function startBoot(doc,win){
 const root=doc.getElementById('boot'),canvas=doc.getElementById('boot-canvas'),skip=doc.getElementById('boot-skip');
 if(!root||!canvas||!skip||win.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const gpu=doc.getElementById('boot-3d');let renderer=null;
 try{if(gpu)renderer=createBootRenderer(gpu);}catch{}
 let ctx=null;try{ctx=canvas.getContext('2d');}catch{}if(!renderer&&!ctx)return;
 if(gpu)gpu.hidden=!renderer;canvas.hidden=Boolean(renderer);
 let frame,timer,stopped=false,width,height,lastDraw=-Infinity;
 function resize(){const d=Math.min(win.devicePixelRatio||1,1.5);width=win.innerWidth;height=win.innerHeight;canvas.width=Math.ceil(width*d);canvas.height=Math.ceil(height*d);ctx?.setTransform(d,0,0,d,0,0);if(gpu){const factor=Math.min(d,900/Math.max(width,height));gpu.width=Math.max(1,Math.ceil(width*factor));gpu.height=Math.max(1,Math.ceil(height*factor));}}
 const stars=Array.from({length:85},()=>[Math.random(),Math.random(),Math.random()]);
 const shapes=Array.from({length:48},(_,i)=>({angle:i*2.39996,r:.35+Math.random()*.55,delay:Math.random()*.44,type:i%3}));
 function finish(){if(stopped)return;stopped=true;win.cancelAnimationFrame(frame);win.clearTimeout(timer);win.removeEventListener('resize',resize);win.removeEventListener('pagehide',finish);skip.removeEventListener('click',finish);root.hidden=true;renderer?.dispose();gpu?.removeEventListener("webglcontextlost",fallback);win.removeEventListener("keydown",key);doc.removeEventListener?.("visibilitychange",visibility);for(const [el,inert] of underneath)el.inert=inert;if(previous?.isConnected)previous.focus?.();}
 function symbol(type){ctx.fillStyle='#ffae71';ctx.strokeStyle='#ffcd9d';ctx.lineWidth=1.1;
  if(type===0){ctx.strokeRect(-13,-8,26,16);ctx.beginPath();ctx.moveTo(-7,8);ctx.lineTo(-10,13);ctx.lineTo(0,8);ctx.stroke();for(let i=-5;i<=5;i+=5){ctx.beginPath();ctx.arc(i,0,1.1,0,Math.PI*2);ctx.fill();}}
  else if(type===1){ctx.strokeRect(-8,-12,16,24);for(let y=-6;y<=6;y+=4){ctx.fillRect(-5,y,10,1);}}
  else{ctx.strokeRect(-13,-10,12,20);ctx.strokeRect(1,-10,12,20);for(let y=-6;y<=5;y+=4){ctx.fillRect(-10,y,6,1);ctx.fillRect(4,y,6,1);}}
 }
 function fallback(e){e?.preventDefault();renderer?.dispose();renderer=null;if(gpu)gpu.hidden=true;canvas.hidden=false;if(!ctx)finish();}
 function key(e){if(e.key==='Escape')finish();}function visibility(){if(doc.hidden)finish();}
 const previous=doc.activeElement,underneath=['login','app'].map(id=>doc.getElementById(id)).filter(Boolean).map(el=>[el,el.inert]);for(const [el] of underneath)el.inert=true;
 resize();root.hidden=false;skip.focus?.();gpu?.addEventListener('webglcontextlost',fallback);win.addEventListener('keydown',key);doc.addEventListener?.('visibilitychange',visibility);skip.addEventListener('click',finish);win.addEventListener('resize',resize);win.addEventListener('pagehide',finish);const start=win.performance.now();
 function draw(now){if(stopped)return;const elapsed=now-start,p=elapsed/BOOT_MS;if(p>=1){finish();return;}if(now-lastDraw<30){frame=win.requestAnimationFrame(draw);return;}lastDraw=now;if(renderer){try{if(renderer.draw(p)){frame=win.requestAnimationFrame(draw);return;}}catch{}fallback();if(stopped)return;}const x=width/2,y=height*.44,R=Math.min(width,height)*.155;
 ctx.fillStyle='#070608';ctx.fillRect(0,0,width,height);
 for(const [a,b,c] of stars){ctx.fillStyle='rgba(255,230,205,'+(.12+c*.6)+')';ctx.fillRect(a*width,b*height,1+c,1+c);}
 ctx.save();ctx.translate(x,y);ctx.rotate(-.27);
 const glow=ctx.createRadialGradient(0,0,R*.8,0,0,R*3.1);glow.addColorStop(0,'#000');glow.addColorStop(.28,'#a74215');glow.addColorStop(.5,'#4e1b14');glow.addColorStop(1,'#07060800');ctx.fillStyle=glow;ctx.fillRect(-R*3.1,-R*3.1,R*6.2,R*6.2);
 for(let i=0;i<19;i++){ctx.beginPath();ctx.ellipse(0,0,R*(1.15+i*.073),R*(.42+i*.028),0,0,Math.PI*2);ctx.strokeStyle='rgba(255,'+(95+i*5)+',32,'+(.14+(19-i)*.018)+')';ctx.lineWidth=1.2+i*.14;ctx.stroke();}
 for(let i=0;i<15;i++){const a=p*12+i*2.39996;ctx.beginPath();ctx.ellipse(0,0,R*(1.22+i*.056),R*(.46+i*.032),0,a,a+.53);ctx.strokeStyle=i%3===0?'#ffd3a0':'rgba(255,123,42,.75)';ctx.lineWidth=1.4;ctx.stroke();}
 ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fillStyle='#000';ctx.fill();ctx.strokeStyle='#fa9b51';ctx.lineWidth=2;ctx.stroke();
 for(let i=0;i<shapes.length;i++){const a=shapes[i],t=(p-a.delay)/.54;if(t<0||t>=1)continue;const q=orbit(t,a.angle,Math.max(width,height)*a.r);if(Math.hypot(q.x,q.y)<R*.96)continue;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a.angle+t*8);ctx.scale(.45+q.scale,.45+q.scale);ctx.globalAlpha=Math.min(1,t*8)*(1-t);symbol(a.type);ctx.restore();}
 ctx.restore();frame=win.requestAnimationFrame(draw);}
 timer=win.setTimeout(finish,BOOT_MS+150);frame=win.requestAnimationFrame(draw);
 return finish;
}
if(typeof document!=='undefined'&&typeof window!=='undefined')void startPreferredBoot(document,window,()=>startBoot(document,window));

