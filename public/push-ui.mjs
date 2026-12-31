const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
const keyBytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export async function renderPush(panel,api,stillCurrent){
 const message=el('p');message.setAttribute('role','status');
 const controls=el('div'),devices=el('div');
 panel.append(message,controls,devices);
 const standalone=globalThis.matchMedia?.('(display-mode: standalone)')?.matches||navigator.standalone===true;
 if(!standalone||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
  message.textContent='Pour recevoir les notifications sur iPhone, ajoute le site à l’écran d’accueil dans Safari, puis ouvre son icône.';
  try{const state=await api('push');if(!stillCurrent())return;for(const d of state.devices){
   const b=el('button','Révoquer '+d.label+' · '+d.created_at.slice(0,10));b.type='button';b.className='secondary';
   b.onclick=async()=>{if(!stillCurrent())return;b.disabled=true;try{await api('push/remove','POST',{id:d.id});b.remove();message.textContent='Appareil révoqué.';}catch(e){b.disabled=false;message.textContent=e.message;}};
   devices.append(b);
  }}catch(e){message.textContent=e.message;}return;
 }

 let registration=null,state=null,busy=false;
 const action=(label,fn)=>{const b=el('button',label);b.type='button';b.className='secondary';b.onclick=async()=>{if(busy||!stillCurrent())return;busy=true;b.disabled=true;try{const notice=await fn();if(stillCurrent()){await refresh();if(typeof notice==='string')message.textContent=notice;}}catch(e){if(stillCurrent())message.textContent=e.message;}finally{busy=false;b.disabled=false;}};return b;};
 async function refresh(){
  state=await api('push');if(!stillCurrent())return;
  controls.replaceChildren();devices.replaceChildren();
  if(!state.configured){
   message.textContent='Notifications désactivées. Prépare la connexion sécurisée, puis autorise iOS.';
   controls.append(action('Préparer les notifications',async()=>{await api('push/setup','POST',{});registration=await navigator.serviceWorker.register('/push-sw.js',{scope:'/',updateViaCache:'none'});registration=await navigator.serviceWorker.ready;}));return;
  }
  registration=await navigator.serviceWorker.register('/push-sw.js',{scope:'/',updateViaCache:'none'});
  registration=await navigator.serviceWorker.ready;if(!stillCurrent())return;
  const current=await registration.pushManager.getSubscription();
  let currentId=null;try{currentId=localStorage.getItem('sb-push-device');}catch{}
  const saved=current?state.devices.find(d=>d.id===currentId):null;
  const appointments=el('input');appointments.type='checkbox';appointments.checked=saved?!!saved.appointments:true;
  const reports=el('input');reports.type='checkbox';reports.checked=saved?!!saved.reports:true;
  for(const [input,text] of [[appointments,'Rendez-vous dans les 30 prochaines minutes'],[reports,'Nouveaux rapports']]){const label=el('label');label.append(input,document.createTextNode(' '+text));controls.append(label);}
  message.textContent=saved?'Cet appareil est inscrit auprès du serveur. Envoie un test pour vérifier la réception.':Notification.permission==='denied'?'Notifications refusées. Autorise-les depuis Réglages iOS, puis reviens ici.':'Autorise les notifications pour recevoir les rappels, même si le site est fermé.';
  controls.append(action(saved?'Enregistrer les préférences':'Autoriser les notifications',async()=>{
   const permission=await Notification.requestPermission();
   if(permission!=='granted')throw Error('Permission non accordée.');
   if(!stillCurrent())return;
   let subscription=await registration.pushManager.getSubscription();
   const desired=keyBytes(state.public_key);
   if(subscription&&subscription.options.applicationServerKey){
    const existing=new Uint8Array(subscription.options.applicationServerKey);
    if(existing.length!==desired.length||existing.some((v,i)=>v!==desired[i])){await subscription.unsubscribe();subscription=null;}
   }
   if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:desired});
   if(!stillCurrent())return;
   const result=await api('push/subscribe','POST',{subscription:subscription.toJSON(),appointments:appointments.checked,reports:reports.checked});
   try{localStorage.setItem('sb-push-device',result.id);}catch{}
  }));
  if(Notification.permission==='granted'){
   controls.append(action('Tester sur cet iPhone (local)',async()=>{
    await registration.showNotification('Second Brain OS',{body:'Test local de l’affichage iOS.',icon:'/apple-touch-icon.png',data:{url:'/'}});
    return 'Test local demandé à iOS. Il ne vérifie pas le réseau Apple.';
   }));
  }
  if(current||saved){
   controls.append(action('Réparer l’inscription',async()=>{
    if(saved)await api('push/remove','POST',{id:saved.id});
    if(current&&!(await current.unsubscribe()))throw Error('Désinscription non confirmée. Réessaie.');
    try{localStorage.removeItem('sb-push-device');}catch{}
    return 'Inscription réinitialisée. Appuie sur Autoriser les notifications, puis Envoyer un test.';
   }));
  }
  for(const d of state.devices){
   const row=el('div');row.className='panel';
   row.append(el('strong',d.label+(d.id===currentId?' · Cet appareil':'')),el('p',d.last_status||'Aucun envoi enregistré'));
   row.append(action('Envoyer un test',async()=>{const result=await api('push/test','POST',{id:d.id});return result.detail+(result.persistenceWarning?' Historique non enregistré.':'');}),action('Désactiver cet appareil',async()=>{
    await api('push/remove','POST',{id:d.id});
    if(d.id===currentId){await (await registration.pushManager.getSubscription())?.unsubscribe();try{localStorage.removeItem('sb-push-device');}catch{}}
   }));devices.append(row);
  }
 }
 try{await refresh();}catch(e){message.textContent=e.message;}
}
