import {encryptSharedBackup,decryptSharedBackup,MAX_SHARED_BACKUP} from './shared-backup.mjs';
const $=id=>document.getElementById('share-'+id);
let key='',actor=null,selected=null,opened=null,offset=0,dirty=false,epoch=0,working=false;
let invitation=new URLSearchParams(location.hash.slice(1)).get('invitation');
if(!/^sbi_[a-f0-9]{64}$/.test(invitation??''))invitation=null;
if(location.hash)history.replaceState(null,'',location.pathname);
$('redeem').hidden=!invitation;$('login').hidden=!!invitation;
const status=s=>{$('status').textContent=s};
const date=s=>new Date(s).toLocaleString('fr-FR',{timeZone:'Europe/Paris'});
const accessName={read:'Lecture seule',write:'Lecture et écriture',owner:'Propriétaire'};
const actionLabel={create:'Création',update:'Modification',invite:'Invitation',join:'Acceptation',revoke:'Révocation',downgrade:'Droits réduits',restore:'Restauration'};
function make(tag,text,cls){const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;}
function btn(text,fn,cls='secondary'){const b=make('button',text,cls);b.type='button';b.onclick=fn;return b;}
function writable(){return ['owner','write'].includes(actor?.role);}
function hideSecret(){$('secret-value').value='';$('secret').hidden=true;}
function showSecret(title,value,help){
 $('secret-title').textContent=title;$('secret-value').value=value;$('secret-help').textContent=help;$('secret').hidden=false;
 $('secret').scrollIntoView?.({block:'nearest'});
}
function closeSheet(){opened=null;dirty=false;$('sheet').hidden=true;$('title').value='';$('content').value='';}
function clearBackupFields(){for(const id of ['backup-password','backup-confirm','restore-password','backup-file','restore-name'])$(id).value='';}
function lock(){
 key='';actor=null;selected=null;epoch++;closeSheet();hideSecret();clearBackupFields();$('key').value='';
 for(const id of ['select','items','access','history'])$(id).replaceChildren();
 $('room').hidden=true;$('lock').hidden=false;
}
async function request(path,method='GET',data){
 const r=await fetch('/api/shared'+path,{method,cache:'no-store',headers:{...(key?{Authorization:'Bearer '+key}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});
 const value=await r.json().catch(()=>({error:'Réponse indisponible'}));
 if(!r.ok){if(r.status===401&&actor)lock();throw Error(value.error||'Erreur '+r.status);}
 return value;
}
const path=()=>'/spaces/'+selected;
async function run(fn){
 if(working)return;
 working=true;status('Chargement…');
 try{const msg=await fn();status(msg??'');}
 catch(e){status(e.message);}
 finally{working=false;}
}
async function login(){
 const s=await request('/session');actor=s.actor;epoch++;
 $('identity').textContent=actor.label+' · '+accessName[actor.role];$('room').hidden=false;$('lock').hidden=true;$('new').hidden=actor.role!=='owner';$('key').value='';
 await refresh();
}
async function refresh(){
 if(!actor)return;
 const version=epoch,session=await request('/session');if(version!==epoch||!actor)return;actor=session.actor;$('identity').textContent=actor.label+' · '+accessName[actor.role];const spaces=await request('/spaces');
 if(!actor||version!==epoch)return;
 if(!spaces.some(x=>x.id===selected)){selected=spaces[0]?.id??null;closeSheet();}
 $('select').replaceChildren(...spaces.map(x=>{const o=make('option',x.label+' · '+(x.kind==='project'?'Projet':'Dossier'));o.value=x.id;return o;}));
 if(selected)$('select').value=selected;
 $('empty').hidden=!!selected;$('selected').hidden=!selected;$('owner').hidden=actor.role!=='owner';$('restore-panel').hidden=actor.role!=='owner';$('add').hidden=!writable();
 if(!selected)return;
 await loadContent();
}
async function loadContent(append=false){
 const version=epoch,id=selected;
 if(!id)return;
 const base='/spaces/'+id;const next=append?offset:0;
 const [notes,events,grants]=await Promise.all([request(base+'/entries?offset='+next),append?null:request(base+'/history'),!append&&actor.role==='owner'?request(base+'/access'):null]);
 if(!actor||version!==epoch||id!==selected)return;
 const box=$('items');
 if(!append){box.replaceChildren();if(!notes.length)box.append(make('p','Aucune fiche.','muted'));}
 for(const n of notes){const b=btn(n.title+' · r'+n.revision,()=>run(()=>openSheet(n.id)),'secondary share-list-item');box.append(b);}
 offset=next+notes.length;$('more').hidden=notes.length<50;
 if(events)$('history').replaceChildren(...(events.length?events.map(h=>make('p',date(h.happened_at)+' · '+h.actor_label+' · '+(actionLabel[h.action]||h.action)+(h.revision?' (r'+h.revision+')':''))):[make('p','Aucune modification enregistrée.','muted')]));
 if(grants)$('access').replaceChildren(...grants.map(g=>{
  const label=g.revoked_at?'Révoqué':g.joined_at?'Actif':g.expires_at>Date.now()?'Invitation en cours':'Expiré';
  const row=make('div','','share-list-row');row.append(make('span',g.label+' · '+accessName[g.role]+' · '+label));
  if(!g.revoked_at&&label!=='Expiré'&&g.role==='write')row.append(btn('Passer en lecture seule',()=>{if(confirm('Retirer immédiatement le droit d’écriture ? Pour le rétablir, une nouvelle invitation sera nécessaire.'))void run(async()=>{await request(base+'/access/'+g.id,'PATCH',{role:'read'});await loadContent();return 'Droits réduits.';});}));
  if(!g.revoked_at&&label!=='Expiré')row.append(btn('Révoquer',()=>{if(confirm('Révoquer cet accès ? La clé et le plugin de cet invité cesseront de fonctionner.'))void run(async()=>{await request(base+'/access/'+g.id,'DELETE');hideSecret();await loadContent();return 'Accès révoqué.';});}));
  return row;
 }));
}
function discard(){return !dirty||confirm('Fermer la fiche sans enregistrer ?');}
async function openSheet(id){
 if(!discard())return;
 const mark=epoch,space=selected;
 const n=id?await request(path()+'/entries/'+id):null;
 if(mark!==epoch||space!==selected||!actor)return;
 opened=n;dirty=false;$('title').value=n?.title??'';$('content').value=n?.content??'';
 $('title').readOnly=!writable();$('content').readOnly=!writable();$('save').hidden=!writable();
 $('sheet-title').textContent=n?'Fiche · révision '+n.revision:'Nouvelle fiche';$('sheet').hidden=false;$('title').focus();
}
$('login').onsubmit=e=>{e.preventDefault();void run(async()=>{key=$('key').value;try{await login();}catch(e){lock();throw e;}});};
$('redeem').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(!invitation)return;
 const a=await request('/redeem','POST',{invitation});
 invitation=null;$('redeem').hidden=true;$('login').hidden=false;key=a.key;
 showSecret('Ta clé d’invité',a.key,'Conserve-la dans un endroit privé. Elle ne s’affichera plus et peut aussi servir à connecter ton ChatGPT.');
 await login();return 'Invitation acceptée.';
});};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('secret-value').value);status('Copié.');}catch{$('secret-value').select();status('Sélectionne puis copie manuellement.');}};
$('hide-secret').onclick=hideSecret;
$('logout').onclick=()=>{if(!working&&discard())lock();};
$('refresh').onclick=()=>run(refresh);
$('select').onchange=()=>{if(working||!discard()){$('select').value=selected??'';return;}epoch++;selected=$('select').value;closeSheet();clearBackupFields();hideSecret();void run(()=>loadContent());};
$('new').onsubmit=e=>{e.preventDefault();void run(async()=>{const item=await request('/spaces','POST',{label:$('name').value,kind:$('kind').value});$('name').value='';selected=item.id;epoch++;closeSheet();await refresh();return 'Espace vide créé.';});};
$('invite').onsubmit=e=>{e.preventDefault();void run(async()=>{
 const a=await request(path()+'/access','POST',{label:$('label').value,role:$('role').value});
 const url=new URL('/collaboration.html',location.origin);url.hash=new URLSearchParams({invitation:a.invitation}).toString();
 showSecret('Lien privé, utilisable une fois',url.href,'Valable 24 h. Toute personne qui l’obtient peut l’utiliser avant ton invité. Transmets-le uniquement à la personne prévue.');
 $('label').value='';await loadContent();return 'Invitation prête. Rien n’a été envoyé.';
});};
$('more').onclick=()=>run(()=>loadContent(true));$('add').onclick=()=>run(()=>openSheet());
$('close').onclick=()=>{if(!working&&discard())closeSheet();};
$('editor').oninput=()=>{dirty=true;};
$('editor').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(!writable())return;
 await request(path()+'/entries'+(opened?'/'+opened.id:''),opened?'PATCH':'POST',{title:$('title').value,content:$('content').value,...(opened?{revision:opened.revision}:{})});
 closeSheet();await loadContent();return 'Enregistré.';
});};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&actor&&!working&&!dirty)void run(refresh);});

$('backup-form').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(actor?.role!=='owner'||!selected)return;
 const password=$('backup-password').value,confirmation=$('backup-confirm').value,mark=epoch;
 $('backup-password').value='';$('backup-confirm').value='';
 if(password===key||password.length<16||password!==confirmation)throw Error('Choisis une phrase distincte, identique dans les deux champs (16 caractères minimum).');
 const snapshot=await request(path()+'/backup');
 const sealed=await encryptSharedBackup(snapshot,password);
 if(epoch!==mark||actor?.role!=='owner')return;
 const url=URL.createObjectURL(new Blob([sealed],{type:'application/octet-stream'}));
 const a=document.createElement('a');a.href=url;a.download='second-brain-espace-'+new Date().toISOString().slice(0,10)+'.sbspace';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 return 'Sauvegarde préparée : '+snapshot.entries.length+' fiches. Vérifie le fichier dans Fichiers.';
});};
$('restore-form').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(actor?.role!=='owner')return;
 if(!discard())return;
 const f=$('backup-file').files?.[0],password=$('restore-password').value,label=$('restore-name').value.trim(),mark=epoch;
 $('restore-password').value='';
 if(!f||f.size>MAX_SHARED_BACKUP+60)throw Error('Fichier collaboratif invalide ou trop volumineux.');
 const backup=await decryptSharedBackup(await f.arrayBuffer(),password);
 if(epoch!==mark||actor?.role!=='owner')return;
 if(!confirm('Sauvegarde vérifiée : '+backup.entries.length+' fiches. Créer un nouvel espace « '+label+' » sans aucun membre ni ancienne permission ?'))return 'Restauration annulée.';
 const restored=await request('/restore','POST',{label,restore_id:crypto.randomUUID(),backup});
 if(epoch!==mark||actor?.role!=='owner')return;
 clearBackupFields();closeSheet();selected=restored.id;epoch++;await refresh();return 'Nouvel espace restauré : '+restored.restored+' fiches, aucun membre.';
});};
globalThis.addEventListener?.('pagehide',event=>{if(event.persisted)lock();});
