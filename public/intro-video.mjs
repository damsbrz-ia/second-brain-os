// Fixed opening animation: a same-origin static MP4, no file selection or upload.
export const INTRO_SRC='/intro-sb-os.mp4';
export const INTRO_DURATION=17.4;
const reduced=win=>Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
export function startVideoIntro(doc,win,fallback){
 if(reduced(win)||doc.hidden)return;
 const root=doc.getElementById('boot'),video=doc.getElementById('boot-video'),
 skip=doc.getElementById('boot-skip'),sound=doc.getElementById('boot-sound'),
 caption=doc.getElementById('boot-caption'),canvas=doc.getElementById('boot-canvas'),
 gpu=doc.getElementById('boot-3d');
 if(!root||!video||!skip||!sound||!caption||!canvas){fallback?.();return;}
 const previous=doc.activeElement,
 underneath=['login','app'].map(id=>doc.getElementById(id)).filter(Boolean).map(el=>[el,el.inert]),
 hiddenStates=[canvas,gpu,caption].filter(Boolean).map(el=>[el,el.hidden]);
 let stopped=false,played=false,startTimer,endTimer,stallTimer;
 const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)'),listeners=[];
 function on(target,name,handler){target?.addEventListener?.(name,handler);listeners.push(()=>target?.removeEventListener?.(name,handler));}
 function finish(useFallback=false){
  if(stopped)return;stopped=true;
  for(const timer of [startTimer,endTimer,stallTimer])win.clearTimeout(timer);
  for(const remove of listeners.splice(0))remove();
  try{video.pause();video.removeAttribute('src');video.load()}catch{}
  video.hidden=true;sound.hidden=true;root.hidden=true;
  for(const [el,hidden] of hiddenStates)el.hidden=hidden;
  for(const [el,inert] of underneath)el.inert=inert;
  if(previous?.isConnected)previous.focus?.();
  if(useFallback&&!played&&!doc.hidden&&!reduced(win))fallback?.();
 }
 function failed(){finish(!played);}
 function playing(){
  if(stopped)return;win.clearTimeout(stallTimer);
  if(played)return;
  // Validate metadata; bound the opening even if the media or network stalls.
  if(!Number.isFinite(video.duration)||Math.abs(video.duration-INTRO_DURATION)>.3){failed();return;}
  played=true;win.clearTimeout(startTimer);
  endTimer=win.setTimeout(()=>finish(),Math.ceil(video.duration*1000)+1800);
 }
 function waiting(){win.clearTimeout(stallTimer);stallTimer=win.setTimeout(failed,3500);}
 for(const [el] of underneath)el.inert=true;
 for(const [el] of hiddenStates)el.hidden=true;
 video.hidden=false;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=false;
 root.hidden=false;sound.hidden=false;sound.textContent='Activer le son';skip.focus?.();
 on(video,'playing',playing);on(video,'waiting',waiting);on(video,'stalled',waiting);
 on(video,'ended',()=>finish());on(video,'error',failed);on(skip,'click',()=>finish());
 on(sound,'click',()=>{video.muted=!video.muted;sound.textContent=video.muted?'Activer le son':'Couper le son';});
 on(win,'keydown',event=>{if(event.key==='Escape')finish();});
 on(win,'pagehide',()=>finish());on(doc,'visibilitychange',()=>{if(doc.hidden)finish();});
 on(motion,'change',event=>{if(event.matches)finish();});
 // On a slow connection, never trap the user on a black screen.
 startTimer=win.setTimeout(failed,4200);
 try{video.src=INTRO_SRC;Promise.resolve(video.play()).catch(failed);}catch{failed();}
 return finish;
}
