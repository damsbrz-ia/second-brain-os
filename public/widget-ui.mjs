const el=(tag,text)=>{const a=document.createElement(tag);if(text)a.textContent=text;return a;};
export async function renderWidget(panel,api,stillCurrent){
 const info=el('p','');info.setAttribute('role','status');
 const button=(title,fn)=>{const b=el('button',title);b.type='button';b.className='secondary';b.onclick=async()=>{if(!stillCurrent())return;b.disabled=true;try{await fn();}catch(e){if(stillCurrent())info.textContent=e.message;}finally{b.disabled=false;}};return b;};
 const secret=el('textarea');secret.readOnly=true;secret.rows=3;secret.hidden=true;secret.setAttribute('aria-label','Clé limitée au widget');
 const clear=()=>{secret.value='';secret.hidden=true;};
 const copy=button('Copier la clé affichée',async()=>{if(!secret.value)throw Error('Génère une clé widget.');await navigator.clipboard.writeText(secret.value);info.textContent='Clé copiée. Colle-la dans Scriptable, jamais dans le code.';clear();copy.hidden=true;});copy.hidden=true;
 const status=async()=>{const r=await api('widget/access');if(stillCurrent())info.textContent=r.configured?'Clé widget configurée.':'Aucune clé widget active.';};
 panel.append(el('p','Scriptable gratuit sur iPhone. Les widgets affichent des compteurs et une carte anonyme, sans titres ni contenus. iOS décide des rafraîchissements.'),info,button('Générer / renouveler la clé widget',async()=>{
  if(!confirm('Une nouvelle clé révoque immédiatement la précédente. Continuer ?'))return;
  const r=await api('widget/access','POST',{});if(!stillCurrent())return;secret.value=r.token;secret.hidden=false;copy.hidden=false;info.textContent='Cette clé est visible une seule fois. Copie-la dans Scriptable.';
 }),secret,copy,button('Révoquer la clé widget',async()=>{if(!confirm('Désactiver les widgets ?'))return;await api('widget/access','DELETE');clear();copy.hidden=true;await status();}));
 const script=el('textarea');script.readOnly=true;script.rows=8;script.hidden=true;script.setAttribute('aria-label','Script du widget');
 panel.append(button('Afficher le script à copier',async()=>{const r=await fetch('/second-brain-widget.js?v=1.2.1');if(!r.ok)throw Error('Script indisponible');const code=await r.text();if(stillCurrent()){script.value=code;script.hidden=false;copyScript.hidden=false;}}),script);
 const copyScript=button('Copier le script',async()=>{await navigator.clipboard.writeText(script.value);info.textContent='Script copié. Remplace le code de ton script Scriptable existant (clé conservée).';});copyScript.hidden=true;panel.append(copyScript);
 const install=el('a','Installer Scriptable');install.href='https://apps.apple.com/fr/app/scriptable/id1405459188';install.target='_blank';install.rel='noopener noreferrer';panel.append(install,el('p','Dans Scriptable : remplace le code du script existant et lance-le ; la clé enregistrée est conservée. Pour une première installation, crée un script et configure la clé. Ajoute un widget Scriptable et choisis ce script. Paramètre : dashboard ou galaxie.'));await status();
}
