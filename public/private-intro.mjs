// Device-only opening video. No network request, account key, filename or
// content is transmitted. This database is independent of the memory vault.
export const MAX_INTRO_BYTES=25*1024*1024;
export const MAX_INTRO_SECONDS=60;
const DB='sbos-private-intro-v1',STORE='media',KEY='opening';
const reduced=win=>Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
export function validIntro(blob){
 return blob instanceof Blob&&blob.type==='video/mp4'&&blob.size>0&&blob.size<=MAX_INTRO_BYTES;
}
// Resolve writes only after the transaction commits; close/abort on failure or timeout.
function localTransaction(win,mode,operation,timeout){
 return new Promise((resolve,reject)=>{
  let db,tx,done=false,value;
  const finish=(error)=>{if(done)return;done=true;win.clearTimeout(timer);if(error){try{tx?.abort()}catch{}}db?.close();error?reject(error):resolve(value);};
  const timer=win.setTimeout(()=>finish(new Error('Stockage local indisponible.')),timeout);
  try{
   if(!win.indexedDB)throw new Error('Stockage local indisponible.');
   const open=win.indexedDB.open(DB,1);
   open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains(STORE))open.result.createObjectStore(STORE)};
   open.onerror=()=>finish(open.error||new Error('Stockage local indisponible.'));
   open.onblocked=()=>finish(new Error('Stockage local momentanément bloqué.'));
   open.onsuccess=()=>{
    if(done){open.result.close();return;}
    db=open.result;db.onversionchange=()=>finish(new Error('Stockage local modifié.'));
    try{
     tx=db.transaction(STORE,mode);
     tx.oncomplete=()=>finish();
     tx.onerror=()=>finish(tx.error||new Error('Échec du stockage local.'));
     tx.onabort=()=>finish(tx.error||new Error('Opération locale annulée.'));
     const request=operation(tx.objectStore(STORE));
     request.onsuccess=()=>{value=request.result;};
     request.onerror=()=>finish(request.error||new Error('Échec du stockage local.'));
    }catch(error){finish(error);}
   };
  }catch(error){finish(error);}
 });
}
export async function readPrivateIntro(win,timeout=450){
 const blob=await localTransaction(win,'readonly',store=>store.get(KEY),timeout);
 return validIntro(blob)?blob:null;
}
export async function savePrivateIntro(win,blob){
 if(!validIntro(blob))throw new Error('Choisis une vidéo MP4 de 25 Mo maximum.');
 await localTransaction(win,'readwrite',store=>store.put(blob,KEY),3500);
}
export async function removePrivateIntro(win){
 await localTransaction(win,'readwrite',store=>store.delete(KEY),3500);
}
// Probe metadata locally, before replacing the previous working video.
export function checkVideo(doc,win,blob){
 if(!validIntro(blob))return Promise.reject(new Error('Choisis une vidéo MP4 de 25 Mo maximum.'));
 return new Promise((resolve,reject)=>{
  let video,url,timer,done=false;
  const end=(error)=>{
   if(done)return;done=true;win.clearTimeout(timer);
   if(video){video.removeAttribute('src');try{video.load()}catch{}}
   if(url)win.URL.revokeObjectURL(url);
   error?reject(error):resolve();
  };
  try{
   video=doc.createElement('video');video.preload='metadata';video.muted=true;video.playsInline=true;
   video.onloadedmetadata=()=>{
    const ok=Number.isFinite(video.duration)&&video.duration>0&&video.duration<=MAX_INTRO_SECONDS&&video.videoWidth>0&&video.videoHeight>0;
    end(ok?null:new Error('La vidéo doit être lisible et durer 60 secondes maximum.'));
   };
   video.onerror=()=>end(new Error('Cette vidéo ne peut pas être lue sur cet appareil.'));
   timer=win.setTimeout(()=>end(new Error('Impossible de vérifier la vidéo.')),4000);
   url=win.URL.createObjectURL(blob);video.src=url;video.load();
  }catch(error){end(error);}
 });
}
export function startPrivateVideo(doc,win,blob,fallback){
 const root=doc.getElementById('boot'),video=doc.getElementById('boot-video'),skip=doc.getElementById('boot-skip'),
  sound=doc.getElementById('boot-sound'),caption=doc.getElementById('boot-caption'),
  canvas=doc.getElementById('boot-canvas'),gpu=doc.getElementById('boot-3d');
 if(!root||!video||!skip||!sound||!caption||!canvas||!validIntro(blob)||reduced(win)||doc.hidden)return false;
 let url;try{url=win.URL.createObjectURL(blob)}catch{return false;}
 const previous=doc.activeElement,underneath=['login','app'].map(id=>doc.getElementById(id)).filter(Boolean).map(el=>[el,el.inert]);
 const originalHidden=[canvas,gpu,caption].filter(Boolean).map(el=>[el,el.hidden]);
 let stopped=false,played=false,startTimer,endTimer,stallTimer;const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 const listeners=[];
 function on(target,name,handler){target?.addEventListener?.(name,handler);listeners.push(()=>target?.removeEventListener?.(name,handler));}
 function finish(useFallback=false){
  if(stopped)return;stopped=true;
  for(const timer of [startTimer,endTimer,stallTimer])win.clearTimeout(timer);
  for(const remove of listeners.splice(0))remove();
  try{video.pause();video.removeAttribute('src');video.load()}catch{}
  win.URL.revokeObjectURL(url);video.hidden=true;sound.hidden=true;root.hidden=true;
  for(const [el,hidden] of originalHidden)el.hidden=hidden;
  for(const [el,inert] of underneath)el.inert=inert;
  if(previous?.isConnected)previous.focus?.();
  if(useFallback&&!played&&!doc.hidden&&!reduced(win))fallback?.();
 }
 function failed(){finish(!played);}
 function start(){
  if(stopped||played)return;played=true;win.clearTimeout(startTimer);
  const duration=video.duration;
  if(!Number.isFinite(duration)||duration<=0||duration>MAX_INTRO_SECONDS){finish();return;}
  endTimer=win.setTimeout(()=>finish(),Math.ceil(duration*1000)+1800);
 }
 function waiting(){win.clearTimeout(stallTimer);stallTimer=win.setTimeout(failed,2400);}
 function playing(){win.clearTimeout(stallTimer);start();}
 for(const [el] of underneath)el.inert=true;
 for(const [el] of originalHidden)el.hidden=true;
 video.hidden=false;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=false;
 root.hidden=false;sound.hidden=false;sound.textContent='Activer le son';skip.focus?.();
 on(video,'playing',playing);on(video,'waiting',waiting);on(video,'stalled',waiting);
 on(video,'ended',()=>finish());on(video,'error',failed);on(skip,'click',()=>finish());
 on(sound,'click',()=>{video.muted=!video.muted;sound.textContent=video.muted?'Activer le son':'Couper le son';});
 on(win,'keydown',event=>{if(event.key==='Escape')finish();});
 on(win,'pagehide',()=>finish());on(doc,'visibilitychange',()=>{if(doc.hidden)finish();});
 on(motion,'change',event=>{if(event.matches)finish();});
 startTimer=win.setTimeout(failed,1800);
 try{video.src=url;Promise.resolve(video.play()).catch(failed);}catch{failed();}
 return finish;
}
export async function startPreferredBoot(doc,win,fallback){
 if(reduced(win)||doc.hidden)return;
 let blob;try{blob=await readPrivateIntro(win)}catch{}
 if(reduced(win)||doc.hidden)return;
 if(blob&&startPrivateVideo(doc,win,blob,fallback))return;
 fallback();
}
export function mountPrivateIntroSettings(root,doc,win){
 const make=(tag,text)=>{const el=doc.createElement(tag);if(text)el.textContent=text;return el;};
 const input=make('input');input.type='file';input.accept='video/mp4,.mp4';input.setAttribute('aria-label','Choisir une vidéo MP4 pour l’ouverture');
 const remove=make('button','Retirer la vidéo');remove.type='button';remove.className='secondary';
 const status=make('p','Vérification du stockage local…');status.setAttribute('role','status');
 const info=make('p','Vidéo MP4 (25 Mo, 60 s maximum). Elle reste dans ce navigateur, sans envoi au serveur. L’ouverture est muette par défaut ; le son est activable pendant la lecture. Effacer les données du site retire la vidéo.');
 input.disabled=true;remove.disabled=true;root.append(info,input,remove,status);
 const feedback=blob=>{status.textContent=blob?'Vidéo privée configurée sur cet appareil. Elle sera jouée à la prochaine ouverture.':'Animation standard active. Choisis ta vidéo pour la remplacer.';remove.disabled=!blob;};
 void readPrivateIntro(win,1200).then(blob=>{input.disabled=false;feedback(blob);},()=>{status.textContent='Stockage privé indisponible dans ce navigateur. L’animation standard reste active.';});
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];if(!file)return;
  input.disabled=true;remove.disabled=true;status.textContent='Vérification de la vidéo sur cet appareil…';
  try{
   if(file.size>MAX_INTRO_BYTES||(!file.type.startsWith('video/')&&!/\.mp4$/i.test(file.name))||!(/\.mp4$/i.test(file.name)||file.type==='video/mp4'))throw new Error('Choisis une vidéo MP4 de 25 Mo maximum.');
   // Only the bytes and MIME are stored, not the original filename.
   const blob=file.slice(0,file.size,'video/mp4');await checkVideo(doc,win,blob);await savePrivateIntro(win,blob);feedback(blob);
  }catch(error){
   status.textContent=error.message||'La vidéo n’a pas été enregistrée.';
   try{remove.disabled=!(await readPrivateIntro(win,1000));}catch{}
  }finally{input.value='';input.disabled=false;}
 });
 remove.addEventListener('click',async()=>{
  input.disabled=true;remove.disabled=true;
  try{await removePrivateIntro(win);feedback(null);}catch(error){status.textContent=error.message;remove.disabled=false;}
  finally{input.disabled=false;}
 });
}
