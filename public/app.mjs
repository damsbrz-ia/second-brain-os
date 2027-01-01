import {renderWidget} from './widget-ui.mjs?v=1.2.1';
import {renderPush} from './push-ui.mjs?v=1.1.1';
import {COLORS,collectGalaxy,mountGalaxy} from './galaxy.mjs?v=1.4-capture';
import {collectBackup,encryptBackup,decryptBackup,verifyBackup,MAX_BACKUP} from './backup.mjs';
import {parisLocal,parisCandidates,localToIso,monthGrid,monthBounds,coversDay,statuses,projectFolders,statusFolder,countRows,markdownBlocks,inlineTokens} from './ui-logic.mjs';
const $=id=>document.getElementById(id);
const types={note:'Note',project:'Projet',knowledge:'Connaissance',skill:'Skill',appointment:'Rendez-vous',document:'Document',goal:'Objectif',task:'Tâche',decision:'Décision',report:'Rapport'};
const icons={note:'▤',project:'◈',knowledge:'✳',skill:'⚡',appointment:'◷',document:'▧',goal:'◎',task:'✓',decision:'◇',report:'▥'};
const defaults={project:'projects-ongoing',knowledge:'knowledge',skill:'skills',appointment:'appointments-next',document:'documents',goal:'goals',task:'projects',decision:'decisions',report:'reports',note:'knowledge'};
let key='',scope='',isOwner=false,folders=[],view='home',current=null,items=[],page=0,busy=false,searching=false;
const make=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a};
const button=(text,fn,cls='secondary')=>{const b=make('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
function status(t=''){$('status').textContent=t}
async function api(path,method='GET',data,signal){const r=await fetch('/api/'+path,{method,signal,headers:{Authorization:'Bearer '+key,...(data!==undefined?{'Content-Type':'application/json'}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});const j=await r.json();if(!r.ok)throw Error(j.error||'Erreur '+r.status);return j}
function appendOptions(select,entries){select.replaceChildren();for(const [v,label] of entries){const o=make('option',label);o.value=v;select.append(o)}}
const displayDate=iso=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(iso));
function insights(counts,request,run){
 const grid=make('div',undefined,'insights');
 const history=make('section',undefined,'panel trend'),mix=make('section',undefined,'panel mix');
 const recent=make('section',undefined,'panel studio-recent');recent.append(make('h2','Dernières fiches'));grid.append(history,recent,mix);$('dashboard').append(grid);
 const total=countRows(counts);
 mix.append(make('h2','Répartition des fiches'));
 if(!total)mix.append(make('p','Crée ta première fiche pour voir la répartition.'));
 else{
  const ring=make('div',undefined,'ring'),legend=make('ul',undefined,'legend'),stops=[];
  const center=make('span');center.append(make('b',total.toLocaleString('fr-FR')),make('small',total===1?'fiche':'fiches'));ring.append(center);
  let offset=0;
  Object.entries(types).map(([id,label])=>[label,countRows(counts,id),COLORS[id]]).filter(([,n])=>n)
   .sort((a,b)=>b[1]-a[1]).forEach(([label,n,color])=>{
    stops.push(color+' '+offset/total*100+'% '+(offset+n)/total*100+'%');offset+=n;
    const row=make('li'),dot=make('i');dot.style.background=color;
    row.append(dot,make('span',label),make('b',n.toLocaleString('fr-FR')));legend.append(row);
   });
  ring.style.background='conic-gradient('+stops.join(',')+')';
  const body=make('div',undefined,'mix-body');body.append(ring,legend);mix.append(body);
 }
 history.append(make('h2','Évolution de la mémoire'));
 const caption=make('p','Lecture des mesures…');history.append(caption);
 // Independent of the list and counters. A late response cannot update another view.
 request('memory-evolution').then(({rows})=>{
  if(run!==sequence)return;
  const samples=rows.slice(0,7).reverse();
  if(!samples.length){caption.textContent='En attente du premier relevé quotidien.';return}
  caption.textContent='Fiches au moment du relevé · Paris'+(samples.some(s=>s.partial)?' · ≥ indique un minimum':'');
  const max=Math.max(1,...samples.map(s=>s.node_count)),bars=make('ol',undefined,'columns');
  for(const s of samples){
   const bar=make('li'),fill=make('div'),day=make('time',s.day.slice(5).split('-').reverse().join('/'));
   day.dateTime=s.day;bar.style.setProperty('--level',s.node_count/max*100+'%');
   bar.append(day,make('b',(s.partial?'≥':'')+s.node_count),fill);bars.append(bar);
  }
  history.append(bars);
 }).catch(()=>{if(run===sequence)caption.textContent='Relevés indisponibles pour le moment.'});
 return recent;
}
function nav(){const n=$('nav');n.replaceChildren();const added=new Set();function add(name,id,sub=false){const b=button(name,()=>go(id),'');b.className=(view===id?'active ':'')+(sub?'sub':'');if(view===id)b.setAttribute('aria-current','page');n.append(b);added.add(id);}
n.append(make('p','Organisation','nav-section'));add('⌂  Accueil','home');add('◉  Pilotage','pilot');add('✓  Tâches','tasks');add('◉  Missions','missions');add('↪  Workflows','workflow-engine');add('◉  Agents','agents');n.append(make('p','Exploration','nav-section'));add('✦  Galaxie','galaxy');add('◎  Intelligence','intelligence');add('⌕  Recherche assistée','research');add('★  Favoris','favorites');add('◷  Calendrier','calendar');add('▣  Corbeille','trash');function descend(parent,depth=0){for(const f of folders.filter(f=>f.parent_id===parent&&!added.has(f.id))){add((depth?'↳  ':'▰  ')+f.name,f.id,depth>0);descend(f.id,depth+1)}}n.append(make('p','Bibliothèque','nav-section'));const order=['projects','knowledge','skills','appointments','documents','goals','decisions','reports','history','relations','settings'];for(const k of order){const f=folders.find(f=>f.id===k);if(f){add('▰  '+f.name,k);descend(k,1)}}descend(null);const mobile=$('mobile-nav');mobile.replaceChildren();for(const [symbol,label,id] of [['⌂','Accueil','home'],['◈','Projets','projects'],['✦','Galaxie','galaxy'],['◷','Agenda','calendar']]){const b=button('',()=>go(id),view===id||view.startsWith(id+'-')||(id==='projects'&&view.startsWith('project:'))?'active':'');b.append(make('span',symbol),make('small',label));mobile.append(b)} }
async function refreshFolders(){folders=await api('folders');nav();}
function writable(){return scope==='write'}
function sizeSidebar(){const edge=$('app-header').getBoundingClientRect?.().bottom;if(Number.isFinite(edge)&&edge>0)$('sidebar').style.setProperty('--sidebar-top',Math.ceil(edge)+'px');}
function setSidebar(open){const active=$('sidebar').classList.toggle('open',open);$('menu-btn').setAttribute('aria-expanded',String(active));if(active)sizeSidebar();}
async function go(id,{galaxyMode='neural'}={}){galaxyStart=galaxyMode;view=id;searching=false;projectType='task';taskState='';$('tag-filter').value='';$('state-filter').value='';$('search').value='';$('type-filter').value='';setSidebar(false);page=0;items=[];nav();globalThis.scrollTo?.(0,0);await load();}
function panel(title,description){const el=make('div',undefined,'panel');el.append(make('h2',title),make('p',description));$('dashboard').append(el);return el}
function itemCard(n,{catalog=false}={}){
 const b=button('',()=>view==='trash'?restore(n):n.type==='project'?go('project:'+n.id):n.external_id?.startsWith('release-v1:')?go('project:'+n.project_id):openEditor(n),'item'+(catalog?' catalog-card':''));
 b.setAttribute('data-node-type',n.type);b.setAttribute('data-node-status',n.status||'');
 const main=make('div',undefined,'item-content'),symbol=make('span',icons[n.type]||'▤','item-icon');
 const tags=(n.tags||[]).join(' · ');
 if(catalog){
  const head=make('div',undefined,'catalog-head');head.append(symbol,make('span',types[n.type]||n.type,'catalog-type'),make('span',n.favorite?'★':'›','catalog-arrow'));
  const foot=make('div',undefined,'catalog-foot');
  main.append(make('strong',n.title));
  if(typeof n.content==='string'&&n.content.trim()){const preview=n.content.trim().replace(/\s+/g,' ');main.append(make('p',preview.slice(0,160)+(preview.length>160?'…':''),'catalog-preview'));}
  if(n.type==='appointment'&&n.metadata?.start)main.append(make('small',displayDate(n.metadata.start)+' → '+displayDate(n.metadata.end)));
  if(n.type==='project'){main.append(make('small',n.progress==null?'Aucune tâche enregistrée':n.progress+' % des tâches terminées'));if(Number.isFinite(n.progress)){const bar=make('div',undefined,'progress'),fill=make('span');fill.style.width=Math.max(0,Math.min(100,n.progress))+'%';bar.append(fill);main.append(bar);}}
  if(n.type==='task'&&n.metadata?.deadline)main.append(make('small','Échéance : '+n.metadata.deadline));
  if(tags)main.append(make('small',tags,'catalog-tags'));
  foot.append(make('span',statuses[n.status]||n.status,'state-chip'),make('small',displayDate(n.updated_at)));
  b.append(head,main,foot);return b;
 }
 main.append(make('strong',n.title),make('small',[types[n.type],tags,displayDate(n.updated_at)].filter(Boolean).join(' · ')));
 if(n.type==='appointment'&&n.metadata?.start)main.append(make('small',displayDate(n.metadata.start)+' → '+displayDate(n.metadata.end)));
 if(n.type==='project'){main.append(make('small',n.progress==null?'Aucune tâche enregistrée':n.progress+' % des tâches terminées'));}else main.append(make('small',statuses[n.status]||n.status));
 if(n.type==='task'&&n.metadata?.deadline)main.append(make('small','Échéance : '+n.metadata.deadline));
 b.append(symbol,main,make('span',n.favorite?'★':'›','muted'));return b;
}
function projectCard(n,progress=n.progress){const b=button('',()=>go('project:'+n.id),'project-card');b.append(make('span',statuses[n.status]||n.status,'state-chip'),make('strong',n.title),make('small',progress==null?'Aucune tâche enregistrée':progress+' % des tâches terminées'));if(progress!=null){const bar=make('div',undefined,'progress');const fill=make('span');fill.style.width=Math.max(0,Math.min(100,progress))+'%';bar.append(fill);b.append(bar)}return b}
function section(title,description=''){return panel(title,description)}
const releaseStages={development:'Développement',tests:'Tests',deployment:'Déploiement'};
async function renderReleases(projectId,request,run){
 const data=await request('releases?project_id='+encodeURIComponent(projectId));requestCurrent(run);
 const p=section('Versions et feuille de route','Une version compte comme une tâche. Les trois étapes doivent être validées avec un rapport du projet.');
 const message=make('p','');message.setAttribute('role','status');
 const count=make('p',data.counts.done+' / '+data.counts.total+' versions terminées');p.append(count);
 const stack=make('div',undefined,'release-stack');p.append(stack);
 function field(label,control){const el=make('label',label,'release-field');el.append(control);return el;}
 function action(label,fn,cls='secondary'){const b=button(label,async()=>{b.disabled=true;message.textContent='';try{await fn();}catch(e){message.textContent=e.message;}finally{b.disabled=false;}},cls);return b;}
 function renderVersion(v,reports){
  const card=make('div',undefined,'release-card');card.append(make('strong',v.title),make('p',v.percent+' % · '+v.stages.filter(s=>s.evidence).length+'/3 étapes validées'));
  const bar=make('div',undefined,'progress'),fill=make('span');fill.style.width=v.percent+'%';bar.append(fill);card.append(bar);
  for(const [i,s] of v.stages.entries()){
   const row=make('div',undefined,'release-stage');row.append(make('strong',(s.evidence?'✓ ':'○ ')+releaseStages[s.stage]));
   if(s.evidence){row.append(make('small',s.evidence.report_title+' · '+displayDate(s.evidence.confirmed_at)),make('p',s.evidence.reason));}
   if(writable()&&(s.evidence||v.stages.slice(0,i).every(x=>x.evidence))){
    const details=make('details',undefined,'release-edit');details.append(make('summary',s.evidence?'Rouvrir cette étape':'Valider cette étape'));
    const reason=make('textarea');reason.rows=2;reason.maxLength=1200;reason.placeholder=s.evidence?'Motif de réouverture':'Résultat réellement constaté';
    let report,manual;
    if(!s.evidence){report=make('select');appendOptions(report,[['','Choisir un rapport'],...reports.map(r=>[r.id,r.title])]);manual=make('input');manual.placeholder='ID d’un rapport plus ancien (facultatif)';details.append(field('Rapport du projet',report),field('Autre rapport par identifiant',manual));}
    details.append(field('Justification',reason),action(s.evidence?'Confirmer la réouverture':'Confirmer la validation',async()=>{
     const reportId=manual?.value.trim()||report?.value;
     if(!reason.value.trim()||(!s.evidence&&!reportId))throw Error('Rapport et justification requis.');
     if(!confirm(s.evidence?'Rouvrir cette étape et toutes les suivantes ?':'Confirmer ce résultat réellement constaté ?'))return;
     await api('release-stage','PATCH',{id:v.id,revision:v.revision,stage:s.stage,action:s.evidence?'reopen':'validate',reason:reason.value,confirmed:true,...(s.evidence?{}:{report_id:reportId})});await load();
    },s.evidence?'secondary':'primary'));row.append(details);
   }else if(!s.evidence)row.append(make('small','Étape précédente à valider.'));
   card.append(row);
  }
  const journal=make('div',undefined,'release-history');card.append(action('Historique de la version',async()=>{const h=await api('release-history?id='+encodeURIComponent(v.id));journal.replaceChildren();for(const e of h.events)journal.append(make('p',displayDate(e.at)+' · '+e.percent+' % · '+(e.change?releaseStages[e.change.stage]+' : '+(e.change.action==='validate'?'validation':'réouverture')+' — '+e.change.reason:e.action)));}),journal);
  stack.append(card);
 }
 if(!data.versions.length)stack.append(make('p','Aucune version suivie. Les anciens rapports ne sont pas transformés automatiquement en validations.'));
 for(const v of data.versions)renderVersion(v,data.reports);
 let next=data.next_offset;
 const more=action('Versions suivantes',async()=>{const page=await api('releases?project_id='+encodeURIComponent(projectId)+'&offset='+next);for(const v of page.versions)renderVersion(v,page.reports);next=page.next_offset;more.hidden=next===null;});more.hidden=next===null;p.append(more);
 if(writable()){
  const form=make('details',undefined,'release-edit');form.append(make('summary','＋ Planifier une version'));
  const version=make('input'),title=make('input');version.placeholder='0.17';version.maxLength=40;title.placeholder='Intitulé de la version';title.maxLength=180;
  form.append(field('Version',version),field('Intitulé',title),action('Créer la version',async()=>{await api('releases','POST',{project_id:projectId,version:version.value,title:title.value});await load();},'primary'));p.append(form);
 }
 const history=make('div',undefined,'release-history');p.append(action('Historique de la progression globale',async()=>{const h=await api('project-progress-history?project_id='+encodeURIComponent(projectId));history.replaceChildren();if(h.notice)history.append(make('p',h.notice));if(!h.events.length&&!h.limited)history.append(make('p','Aucune révision de tâche.'));for(const e of h.events)history.append(make('p',displayDate(e.happened_at)+' · '+(e.percent===null?'—':e.percent+' %')+' · '+e.done+'/'+e.total+' · '+e.title));}),history,message);
}
function relatedButton(id,label){return button(label,async()=>{if(!confirmDiscard())return;try{await openEditor(await api('nodes/'+id))}catch(e){if($('dialog').open)$('editor-error').textContent=e.message;else status(e.message)}},'text-link')}
let catalogMode='catalog';
function renderItems(){const el=$('items');const eligible=searching||view==='favorites'||(view.startsWith('project:')&&projectType!=='task')||folders.some(f=>f.id===view)&&!['history','relations','settings','trash'].includes(view);const catalog=eligible&&catalogMode==='catalog';$('catalog-switch').hidden=!eligible;$('catalog-grid').setAttribute('aria-pressed',String(catalog));$('catalog-list').setAttribute('aria-pressed',String(!catalog));el.setAttribute('data-presentation',catalog?'catalog':'list');el.replaceChildren();for(const n of items){if(n.type==='task'&&!n.external_id?.startsWith('release-v1:')&&n.status!=='archived'&&writable()&&view!=='trash'){const row=make('div',undefined,'task-row');const toggle=button(n.status==='done'?'✓':'○',async()=>{toggle.disabled=true;try{await api('nodes/'+n.id,'PATCH',{revision:n.revision,status:n.status==='done'?'active':'done'});await load()}catch(e){status(e.message);toggle.disabled=false}},'task-check');toggle.setAttribute('aria-label',n.status==='done'?'Réouvrir '+n.title:'Terminer '+n.title);row.append(toggle,itemCard(n));el.append(row)}else el.append(itemCard(n,{catalog}));}if(!items.length)el.append(make('div',view==='trash'?'La corbeille est vide.':'Aucun élément.','empty-state'));}
let sequence=0, calendarDate=new Date(parisLocal(new Date()).slice(0,10)+'T00:00Z'),selectedDay=null,projectSummary=null,projectType='task',taskState='',editorDirty=false,editorSequence=0,documentController=null;
function requestCurrent(run){if(run!==sequence)throw new Error('STALE_VIEW')}
function setPage(name,crumb){$('page-title').textContent=name;$('breadcrumb').textContent=crumb;}
function quick(label,id){return button(label,()=>go(id),'quick-link')}
function setTools(){const el=$('view-tools');el.replaceChildren();return el}
function calendarRender(){
 $('items').setAttribute('data-presentation','list');
 const tools=setTools();const month=make('div',undefined,'month-head');
 const year=calendarDate.getUTCFullYear(),m=calendarDate.getUTCMonth();
 month.append(button('‹',()=>switchMonth(-1),'icon-btn'),make('strong',new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}).format(calendarDate)),button('›',()=>switchMonth(1),'icon-btn'));tools.append(month);
 const grid=make('div',undefined,'month-grid');for(const day of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])grid.append(make('span',day,'weekday'));
 const today=parisLocal(new Date()).slice(0,10);
 for(const d of monthGrid(year,m)){const hits=items.filter(n=>coversDay(n,d.date));const b=button('',()=>{selectedDay=d.date;if(!d.inMonth){calendarDate=new Date(d.date+'T00:00Z');void load()}else calendarRender()},'day'+(d.inMonth?'':' outside')+(selectedDay===d.date?' selected':'')+(today===d.date?' today':''));b.setAttribute('aria-label',d.date+' : '+hits.length+' rendez-vous chargés');b.append(make('span',String(d.day)));if(hits.length)b.append(make('small',String(hits.length),'day-count'));grid.append(b)}tools.append(grid);
 const heading=make('div',undefined,'section-head');heading.append(make('h2',selectedDay?'Rendez-vous du '+selectedDay.split('-').reverse().join('/'):'Rendez-vous du mois'));if(selectedDay)heading.append(button('Tout le mois',()=>{selectedDay=null;calendarRender()}));if(writable())heading.append(button('＋ Rendez-vous',()=>openEditor(null,{type:'appointment',day:selectedDay||today}),'primary'));tools.append(heading);
 $('items').replaceChildren();const visible=selectedDay?items.filter(n=>coversDay(n,selectedDay)):items;for(const n of visible)$('items').append(itemCard(n));if(!visible.length)$('items').append(make('div','Aucun rendez-vous dans les résultats chargés.','empty-state'));
}
function switchMonth(delta){calendarDate=new Date(Date.UTC(calendarDate.getUTCFullYear(),calendarDate.getUTCMonth()+delta,1));selectedDay=null;page=0;void load();}
let viewRequest=null,galaxyCleanup=null,galaxyKnown=null,galaxyStart='neural';
async function renderUsage(request,run){
 const root=panel('Consommation MCP','Estimation des tokens échangés avec Second Brain OS, pas des tokens internes de ChatGPT.');
 if(view==='home')root.className='panel command-usage';
 try{const data=await request('usage');requestCurrent(run);
 const metrics=make('div',undefined,'stats usage-stats');for(const [label,k] of [['Aujourd’hui','day'],['Cette semaine','week'],['Ce mois','month'],['Depuis le début','all_time']]){
 const t=data.totals[k],card=make('div',undefined,'metric');card.append(make('small',label),make('b','≈ '+t.total_estimate.toLocaleString('fr-FR')),make('small',t.calls+' appels · '+(t.input_bytes+t.output_bytes).toLocaleString('fr-FR')+' octets'),make('small','Entrée ≈ '+t.input_estimate.toLocaleString('fr-FR')+' · sortie ≈ '+t.output_estimate.toLocaleString('fr-FR')));metrics.append(card);
 }root.append(metrics,make('p','Europe/Paris · semaine depuis lundi · depuis '+displayDate(data.started_at)+'. Mesure à partir de la V0.11, sans reprise de l’historique. Invités, échecs et conversations hors MCP exclus. Les compteurs peuvent être incomplets en cas d’erreur de journalisation.'),button('Actualiser les compteurs',()=>load()));
 }catch(e){if(run===sequence)root.append(make('p','Compteurs indisponibles : '+e.message));}
}
async function renderTokenOptimizer(request,run){
 const root=panel('Optimisation des tokens','Définis le budget de mémoire transmis à ChatGPT. Le texte complet reste disponible par identifiant.');
 try{
  const data=await request('token-optimizer');requestCurrent(run);
  const modes=[['eco','Éco','Questions courantes'],['intelligent','Intelligent','Projets et missions'],['deep','Approfondi','Analyse et audit']];
  const group=make('div',undefined,'token-modes'),feedback=make('p','','muted');feedback.setAttribute('role','status');
  let active=data.mode,working=false;
  const controls=modes.map(([mode,label,detail])=>{
   const b=button('',async()=>{
    if(working||mode===active)return;working=true;for(const x of controls)x.disabled=true;
    try{const saved=await api('token-optimizer','PATCH',{mode});if(run!==sequence)return;active=saved.mode;feedback.textContent='Mode enregistré pour les prochaines recherches MCP.';}
    catch(e){if(run===sequence)feedback.textContent=e.message;}
    finally{working=false;if(run===sequence)refresh();}
   },'token-mode secondary');
   b.append(make('strong',label),make('small',data.profiles[mode].max_chars.toLocaleString('fr-FR')+' caractères'),make('small',detail));b.setAttribute('aria-label',label+' : '+detail);return b;
  });
  function refresh(){controls.forEach((b,i)=>{const selected=active===modes[i][0];b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));b.disabled=!data.available||working;});}
  refresh();group.append(...controls);root.append(group,feedback);
  if(!data.available)feedback.textContent='Migration 0012 à appliquer pour enregistrer le mode. Éco est utilisé par défaut.';
  if(!data.tracking_available)return;
  const totals=data.total,metrics=make('div',undefined,'stats');
  for(const [label,value] of [['Appels ce mois',totals.calls],['Sortie MCP ≈ tokens',Math.ceil(totals.output_bytes/4)],['Octets évités par révision',totals.conditional_saved_bytes]]){const m=make('div',undefined,'metric');m.append(make('small',label),make('b',value.toLocaleString('fr-FR')));metrics.append(m);}
  root.append(metrics,make('h3','Outils les plus consommateurs'));
  if(!data.tools.length)root.append(make('p','Pas encore de mesure depuis l’activation du suivi.'));
  else {const table=make('div',undefined,'token-tools');for(const t of data.tools.slice(0,8)){const row=make('div',undefined,'token-tool');row.append(make('strong',t.tool),make('small',t.mode+' · '+t.calls+' appel(s)'),make('span',Math.ceil(t.output_bytes/4).toLocaleString('fr-FR')+' ≈ tokens de sortie'));table.append(row);}root.append(table);}
  root.append(make('p','Comparaison des budgets : Éco transmet au maximum 87,5 % de caractères en moins qu’Approfondi. Les octets réellement évités ci-dessus concernent uniquement les lectures conditionnelles. Pas de mesure des tokens internes de ChatGPT.'));
 }catch(e){if(run===sequence)root.append(make('p','Optimiseur indisponible : '+e.message));}
}
let pilotDraft=null;
const missionKinds={development:'Développement',research:'Recherche',design:'Design',writing:'Rédaction',organization:'Organisation',other:'Autre'};
async function renderMissionBoard(request,run){
 const data=await request('missions');requestCurrent(run);
 const root=panel('Suivi des missions',data.notice),metrics=make('div',undefined,'stats');
 for(const [k,v] of Object.entries(statuses)){const m=make('div',undefined,'metric');m.append(make('small',v),make('b',String(data.counts.find(x=>x.status===k)?.total||0)));metrics.append(m)}root.append(metrics);
 for(const n of data.missions){const line=make('div',undefined,'panel');line.append(relatedButton(n.id,n.title),make('p',n.project_title+' · '+missionKinds[n.mission_kind]+' · '+statuses[n.status]+' · '+n.reports+' rapport(s)'));const preview=make('div');const prepare=button('Préparer le contexte',async()=>{prepare.disabled=true;try{const c=await api('smart-prepare?id='+encodeURIComponent(n.id));if(run!==sequence)return;preview.replaceChildren(make('p','Sélection : '+c.query),make('p',c.notice));if(c.coverage?.missing_in_selection?.length)preview.append(make('p','Non trouvé dans cette sélection : '+c.coverage.missing_in_selection.map(t=>types[t]).join(', ')+'. À vérifier.'));if(c.workflow)preview.append(make('p',c.workflow.changed?'Workflow modifié : relire avant utilisation.':'Workflow associé'),relatedButton(c.workflow.id,'Consulter le workflow'));for(const [type,rows] of Object.entries(c.context?.groups||{}))if(rows.length){preview.append(make('h3',types[type]||type));for(const row of rows)preview.append(relatedButton(row.id,row.title));}preview.append(make('p','Contexte borné à '+c.max_chars+' caractères.'));}catch(e){if(run===sequence)preview.replaceChildren(make('p',e.message));}finally{prepare.disabled=false}});line.append(prepare,preview);root.append(line);}
 if(!data.missions.length)root.append(make('p','Aucune mission enregistrée.'));
 const workflows=panel('Workflows','Méthodes enregistrées, à appliquer par un assistant disposant des outils nécessaires.');
 for(const w of data.workflows)workflows.append(relatedButton(w.id,w.title+' · '+(w.version||'Sans version')));
 if(!data.workflows.length)workflows.append(make('p','Aucun workflow enregistré.'));
 if(writable()){
  const projects=await request('nodes?type=project&limit=100');requestCurrent(run);
  const form=make('div',undefined,'mission-form');
  const field=(root,label,tag='input')=>{const el=make(tag),l=make('label',label);l.append(el);root.append(l);return el};
  const title=field(form,'Titre'),objective=field(form,'Objectif','textarea'),project=field(form,'Projet existant (100 premiers)','select'),kind=field(form,'Catégorie','select'),workflow=field(form,'Workflow facultatif','select');
  appendOptions(project,[['','Choisir un projet'],...projects.map(p=>[p.id,p.title])]);appendOptions(kind,Object.entries(missionKinds));appendOptions(workflow,[['','Aucun'],...data.workflows.map(w=>[w.id,w.title])]);
  if(pilotDraft){const draft=pilotDraft;pilotDraft=null;if(!projects.some(p=>p.id===draft.project_id)){const option=make('option',draft.project_title);option.value=draft.project_id;project.append(option);}project.value=draft.project_id;title.value=draft.title;objective.value=draft.objective;kind.value=draft.kind;}

  const requestId=crypto.randomUUID(),create=button('Créer la mission',async()=>{create.disabled=true;try{await api('missions','POST',{request_id:requestId,title:title.value,objective:objective.value,project_id:project.value,kind:kind.value,workflow_id:workflow.value||undefined});await load()}catch(e){status(e.message);create.disabled=false}},'primary');
  form.append(create);root.append(form);
  const wf=make('div',undefined,'mission-form'),wt=field(wf,'Nom du workflow'),wi=field(wf,'Instructions','textarea'),wv=field(wf,'Version');wv.value='1.0';const wid=crypto.randomUUID();
  const save=button('Créer le workflow',async()=>{save.disabled=true;try{await api('workflows','POST',{request_id:wid,title:wt.value,instructions:wi.value,version:wv.value});await load()}catch(e){status(e.message);save.disabled=false}},'primary');wf.append(save);workflows.append(wf);
 }
 if(isOwner){const stats=panel('MCP par catégorie de mission','Estimations des appels explicitement associés à une mission, depuis V0.12.');try{const u=await request('mission-usage');requestCurrent(run);for(const [k,l] of [['day','Aujourd’hui'],['week','Cette semaine'],['month','Ce mois'],['all_time','Depuis V0.12']]){const rows=u.totals[k];stats.append(make('h3',l));if(!rows.length)stats.append(make('p','Aucun appel enregistré.'));for(const r of rows)stats.append(make('p',missionKinds[r.kind]+' : ≈ '+(r.input_estimate+r.output_estimate).toLocaleString('fr-FR')+' tokens · '+r.calls+' appels'));}}catch(e){if(run===sequence)stats.append(make('p',e.message));}}
}
const reviewLabels={stale_memory:'À relire (90 jours)',exact_duplicate:'Doublon de contenu à comparer',empty_content:'Contenu vide',missing_source:'Source non renseignée',missing_validation:'Critères de validation absents',missing_version:'Version non renseignée',divergent_title:'Variantes de même titre à comparer',project_no_skill:'Aucun skill associé',project_no_knowledge:'Aucune connaissance associée',unlinked:'Aucun lien confirmé ni projet associé'};
function renderEvolution(root,data){
 root.append(make('p',data.notice));if(!data.rows.length){root.append(make('p','Aucun instantané. Le prochain Cron réussi prendra la première mesure.'));return;}
 const recent=data.rows[0],previous=data.rows[1];
 const metrics=make('div',undefined,'stats');for(const [name,value] of [['Fiches',recent.node_count],['Liens confirmés',recent.confirmed_count],['Suggestions',recent.suggested_count]]){const m=make('div',undefined,'metric');m.append(make('small',name),make('b',(recent.partial?'≥ ':'')+value));metrics.append(m)}root.append(metrics);
 if(previous&&!recent.partial&&!previous.partial){const diff=recent.node_count-previous.node_count;root.append(make('p','Variation nette depuis le '+previous.day+' : '+(diff>0?'+':'')+diff+' fiche(s).'));}
 const max=Math.max(1,...data.rows.map(x=>x.node_count));const list=make('div',undefined,'evolution-list');
 for(const r of data.rows.slice().reverse()){const row=make('div',undefined,'evolution-row'),bar=make('div',undefined,'evolution-track'),fill=make('span');fill.style.width=(100*r.node_count/max)+'%';bar.append(fill);row.append(make('small',r.day),bar,make('strong',(r.partial?'≥ ':'')+r.node_count));list.append(row);}root.append(list);
 const detail=make('details');detail.append(make('summary','Composition du dernier instantané · '+recent.day));for(const [type,count] of Object.entries(recent.counts))detail.append(make('p',(types[type]||type)+' : '+count));root.append(detail);
}
async function renderHealth(request,run){
 const root=panel('Mémoire autonome','Contrôles structurels et cartographie des skills. Signalements à vérifier, pas un jugement de fiabilité.');
 const select=make('select');select.setAttribute('aria-label','Filtrer les fiches à analyser');appendOptions(select,[['','Tous les types'],...Object.entries(types)]);const results=make('div');let cursor=null,revision=null,local=0;
 const refresh=async(next=false)=>{const ticket=++local;const params=new URLSearchParams();if(select.value)params.set('type',select.value);if(next&&cursor){params.set('after',cursor);params.set('revision',revision);}results.replaceChildren(make('p','Analyse en cours…'));try{const data=await request('memory-health?'+params);requestCurrent(run);if(ticket!==local)return;cursor=data.next;revision=data.revision;results.replaceChildren(make('p',data.rows.length+' fiches analysées sur cette page. '+data.rows.filter(x=>x.flags.length).length+' à examiner.'));
 if(!data.rows.length)results.append(make('p','Aucune fiche correspondante.'));
 for(const n of data.rows){const item=make('div',undefined,'health-row');item.append(relatedButton(n.id,n.title+' · '+types[n.type]));if(n.type==='skill')item.append(make('p','Projets associés : '+(n.project_count_partial?'25+':n.project_count)));item.append(make('p',n.flags.length?n.flags.map(f=>reviewLabels[f]||f).join(' · '):'Aucun signalement structurel sur cette fiche.'));results.append(item);}
 if(cursor)results.append(button('Page suivante',()=>refresh(true)));}catch(e){if(run===sequence&&ticket===local)results.replaceChildren(make('p',e.message),button('Recommencer l’analyse',()=>refresh()));}};
 select.addEventListener('change',()=>refresh());root.append(select,button('Recommencer l’analyse',()=>refresh()),results);await refresh();
 const log=await request('automations');requestCurrent(run);const latest=log.runs[0];if(latest){const p=panel('Dernier contrôle autonome','Lot partiel, enregistré le '+displayDate(latest.completed_at)+' ; la mémoire peut avoir évolué depuis.');p.append(make('p',latest.scanned+' fiches analysées · '+latest.findings.length+' signalements · '+latest.repaired+' réparations de liens explicites.'));for(const f of latest.findings){const flags=Object.entries(reviewLabels).filter(([k])=>f[k]).map(([,v])=>v);if(flags.length)p.append(relatedButton(f.id,types[f.type]+' · '+flags.join(' · ')));}}
}
const pilotUrgency={overdue:'En retard',today:'Aujourd’hui',upcoming:'Échéance proche',later:'Ultérieurement',undated:'Sans échéance',invalid:'Date invalide'};
const pilotAdvice={review_overdue:'Faire le point sur le retard',prepare_deadline:'Préparer cette échéance',review_blocker:'Identifier le blocage',correct_deadline:'Corriger la date',set_deadline:'Définir une échéance si nécessaire',review_priority:'Revoir la priorité',plan_tasks:'Planifier les premières tâches',review_links:'Vérifier les liens de mémoire',review_tasks:'Choisir la prochaine tâche',review_project_status:'Vérifier le statut du projet'};
const pilotLink={knowledge:'Connaissances',skill:'Skills',decision:'Décisions',report:'Rapports'};
async function renderPilot(request,run){
 const root=panel('Briefing du jour','Calculé à l’ouverture, depuis les fiches du coffre. Aucun changement automatique.');
 const horizon=make('select'),message=make('p'),body=make('div',undefined,'pilot-body');
 horizon.setAttribute('aria-label','Horizon du pilotage');appendOptions(horizon,[['1','Aujourd’hui'],['7','7 jours'],['30','30 jours']]);horizon.value='7';message.setAttribute('role','status');
 let generation=0;const refresh=button('Actualiser le briefing',()=>refreshData(),'primary');
 root.append(horizon,refresh,message,body);
 async function refreshData(){
  const local=++generation;refresh.disabled=true;message.textContent='Calcul…';body.replaceChildren();
  try{
   const data=await request('pilot?'+new URLSearchParams({days:horizon.value,limit:'8',max_chars:'12000'}));requestCurrent(run);if(local!==generation)return;
   message.textContent='Du '+data.day+' au '+data.through+' · Europe/Paris · agenda sur '+horizon.value+' jour(s) glissant(s)';
   const stats=make('div',undefined,'stats pilot-stats');for(const [k,label] of [['overdue','En retard'],['today','Aujourd’hui'],['upcoming','Échéances proches'],['tasks','Tâches ouvertes'],['projects','Projets ouverts'],['goals','Objectifs ouverts']]){const card=make('div',undefined,'metric');card.append(make('small',label),make('b',String(data.totals[k])));stats.append(card);}body.append(stats);
   if(data.totals.invalid||data.totals.undated)body.append(make('p',data.totals.undated+' sans échéance · '+data.totals.invalid+' date(s) invalide(s).'));
   function group(title,key,description,render){const g=make('section',undefined,'pilot-section');g.append(make('h3',title));if(description)g.append(make('p',description));const rows=data[key];for(const row of rows)g.append(render(row));if(!rows.length)g.append(make('p',data.truncated[key]?'Aucun résultat dans cette sélection bornée.':'Aucun élément.'));if(data.truncated[key])g.append(make('small','Sélection partielle ; consulte les dossiers pour voir le reste.'));body.append(g);}
   function item(r){const card=make('div',undefined,'document-result pilot-entry');card.append(make('strong',r.title),make('small',types[r.type]+' · '+(statuses[r.status]||r.status)+' · Importance '+r.importance+'/5'),make('p',pilotUrgency[r.urgency]+(r.deadline?' · '+r.deadline:'')),make('small','Suggestion : '+pilotAdvice[r.suggestion]),relatedButton(r.id,'Consulter la fiche'));return card;}
   group('Priorités','priorities','Retards d’abord, puis aujourd’hui et échéances proches ; importance et date départagent les éléments.',item);
   group('Projets et couverture mémoire','projects','Les liens manquants ne prouvent pas que la connaissance est absente.',r=>{const card=make('div',undefined,'document-result pilot-entry');card.append(make('strong',r.title),make('small',r.progress===null?'Aucune tâche enregistrée':r.tasks_done+'/'+r.tasks_total+' tâches terminées · '+r.progress+' %'),make('p',r.tasks_open+' tâche(s) ouverte(s) · '+pilotUrgency[r.urgency]+(r.deadline?' · '+r.deadline:'')));if(r.progress!==null){const bar=make('div',undefined,'progress');const fill=make('span');fill.style.width=r.progress+'%';bar.append(fill);card.append(bar);}card.append(make('p',r.missing_links.length?'Sans lien actif : '+r.missing_links.map(k=>pilotLink[k]).join(', '):'Tous les types de liens suivis sont présents.'),make('small','Suggestion : '+pilotAdvice[r.suggestion]),button('Ouvrir le projet',()=>go('project:'+r.id),'text-link'));if(writable())card.append(button('Préparer cette mission',()=>{pilotDraft={project_id:r.id,project_title:r.title,title:pilotAdvice[r.suggestion]+' — '+r.title,objective:'Vérifier la situation réelle du projet et '+pilotAdvice[r.suggestion].toLowerCase()+'. Consulter les sources avant toute action.',kind:r.suggested_mission_kind};return go('missions');}));return card;});
   group('Objectifs','goals','Statuts et dates réels ; aucun pourcentage estimé.',item);
   group('Rendez-vous','appointments','En cours ou à venir dans l’intervalle glissant · '+data.totals.appointments+' au total.',r=>{const card=make('div',undefined,'document-result');card.append(make('strong',r.title),make('p',displayDate(r.start)+' → '+displayDate(r.end)),relatedButton(r.id,'Ouvrir le rendez-vous'));return card;});
   const actions=make('div',undefined,'quick-actions');actions.append(button('Préparer une mission',()=>go('missions')),button('Rechercher une connaissance',()=>go('research')));body.append(actions);
  }catch(e){if(run===sequence&&local===generation)message.textContent=e.message;}finally{if(local===generation)refresh.disabled=false;}
 }
 horizon.addEventListener('change',()=>refreshData());await refreshData();
}
let engineFocus=null;
const wfKinds={check_knowledge:'Compter les connaissances',read_skill:'Retrouver un skill',manual:'Étape manuelle',approval:'Validation propriétaire'};
const wfConditions={always:'Toujours',knowledge_present:'Si connaissance associée',knowledge_missing:'Si aucune connaissance associée'};
const wfStates={active:'En cours',waiting:'En attente',failed:'En erreur',done:'Terminée',cancelled:'Annulée',pending:'À venir',skipped:'Ignorée',rejected:'Refusée'};
async function renderWorkflowEngine(request,run){
 const root=panel('Workflows structurés','Lectures internes, étapes manuelles et validations. Aucun code ni service externe exécuté.');
 const feedback=make('p');feedback.setAttribute('role','status');root.append(feedback);
 root.className='panel operation-panel';const board=make('div',undefined,'operation-board'),detail=make('div',undefined,'operation-detail');detail.append(make('p','Sélectionne un élément pour consulter ses informations et actions.'));root.append(board,detail);
 const projects=writable()?(await request('nodes?type=project&limit=100')).filter(p=>!['done','archived'].includes(p.status)):[];
 requestCurrent(run);
 const field=(label,control)=>{const l=make('label',label,'release-field');l.append(control);return l;};
 const input=(max)=>{const i=make('input');i.maxLength=max;return i;};
 const select=entries=>{const el=make('select');appendOptions(el,entries);return el;};
 const change=async(b,fn)=>{b.disabled=true;feedback.textContent='Enregistrement…';try{await fn();requestCurrent(run);feedback.textContent='Enregistré';}catch(e){if(run===sequence)feedback.textContent=e.message;}finally{b.disabled=false;}};
 const projectSelect=()=>select([['','Choisir un projet'],...projects.map(p=>[p.id,p.title])]);
 let detailTicket=0;
 async function show(kind,id){
  const ticket=++detailTicket;detail.replaceChildren(make('p','Chargement…'));
  try{
   const data=await request('workflow-engine/'+kind+'?id='+encodeURIComponent(id));requestCurrent(run);if(ticket!==detailTicket)return;
   detail.replaceChildren(make('h3',data.title));
   if(kind==='template')detail.append(make('p',data.trigger==='daily'?'Déclencheur quotidien activé':'Déclencheur manuel'));
   else detail.append(make('p',wfStates[data.state]||data.state),relatedButton(data.project_id,'Ouvrir le projet'));
   for(const step of data.steps){
    const row=make('div',undefined,'document-result');row.append(make('strong',step.title),make('p',wfKinds[step.kind]+' · '+wfConditions[step.condition]));
    if(step.instructions)row.append(make('p',step.instructions));if(step.skill_id)row.append(relatedButton(step.skill_id,'Consulter le skill'));
    if(step.status)row.append(make('p',(wfStates[step.status]||step.status)+' · '+step.attempts+' tentative(s)'));
    if(step.result)row.append(make('p',step.result));if(step.evidence)row.append(make('small',step.evidence==='owner'?'Validation propriétaire':'Résultat déclaré'));detail.append(row);
   }
   if(kind==='template'&&writable()&&data.status!=='archived'){
    const p=projectSelect();if(data.schedule_project_id)p.value=data.schedule_project_id;
    const mission=input(100);const requestId=crypto.randomUUID();
    const start=button('Lancer le workflow',()=>change(start,async()=>{if(!p.value)throw Error('Choisis un projet.');const r=await api('workflow-engine/start','POST',{request_id:requestId,template_id:id,project_id:p.value,...(mission.value.trim()?{mission_id:mission.value.trim()}:{})});engineFocus={kind:'run',id:r.run.id};await load();}),'primary');
    detail.append(field('Projet',p),field('ID de mission (facultatif)',mission),start);
    if(isOwner){const daily=button(data.trigger==='daily'?'Désactiver le quotidien':'Activer le quotidien',()=>change(daily,async()=>{const trigger=data.trigger==='daily'?'manual':'daily';if(trigger==='daily'&&!p.value)throw Error('Choisis un projet.');if(!confirm(trigger==='daily'?'Autoriser une exécution par jour sur ce projet ?':'Désactiver les déclenchements quotidiens ?'))return;await api('workflow-engine/schedule','PATCH',{id,revision:data.revision,trigger,project_id:p.value,confirmed:true});engineFocus={kind,id};await load();}));detail.append(daily);}
   }
   if(kind==='run'){
    const step=data.steps[data.cursor];
    if(writable()&&step&&!['done','cancelled'].includes(data.state)){
     const reason=make('textarea');reason.maxLength=500;reason.rows=3;detail.append(field('Résultat ou motif',reason));
     const actions=[];if(data.state==='failed'&&step.attempts<5)actions.push(['retry','Réessayer']);if(data.state==='waiting'&&step.kind==='manual')actions.push(['complete','Terminer cette étape'],['fail','Signaler un échec']);if(data.state==='waiting'&&step.kind==='approval'&&isOwner)actions.push(['approve','Approuver'],['reject','Refuser']);actions.push(['cancel','Annuler l’exécution']);
     for(const [action,label] of actions){const b=button(label,()=>change(b,async()=>{if(!reason.value.trim())throw Error('Renseigne le résultat ou le motif.');if(!confirm(label+' ?'))return;await api('workflow-engine/transition','PATCH',{id,revision:data.revision,action,result:reason.value.trim(),confirmed:true});engineFocus={kind,id};await load();}));detail.append(b);}
     if(step.kind==='approval'&&!isOwner)detail.append(make('p','En attente du propriétaire.'));
    }
    const log=make('div');detail.append(make('h3','Historique'),log);
    const history=async(offset=0)=>{const h=await request('workflow-engine/history?id='+encodeURIComponent(id)+'&offset='+offset);requestCurrent(run);if(ticket!==detailTicket)return;log.replaceChildren(...h.events.map(x=>make('p',displayDate(x.at)+' · '+x.transition+' · '+(wfStates[x.state]||x.state)+(x.reason?' · '+x.reason:''))));if(h.next_offset!==null)log.append(button('Historique suivant',()=>history(h.next_offset).catch(e=>feedback.textContent=e.message)));if(offset)log.append(button('Historique récent',()=>history().catch(e=>feedback.textContent=e.message)));};await history();
   }
  }catch(e){if(run===sequence&&ticket===detailTicket)detail.replaceChildren(make('p',e.message));}
 }
 async function pageOf(offset=0){const data=await request('workflow-engine?offset='+offset);requestCurrent(run);board.replaceChildren(make('h3','Modèles'));for(const t of data.templates)board.append(button(t.title+' · '+t.steps+' étape(s)',()=>show('template',t.id)));if(!data.templates.length)board.append(make('p','Aucun modèle sur cette page.'));board.append(make('h3','Exécutions'));for(const r of data.runs)board.append(button(r.title+' · '+wfStates[r.state],()=>show('run',r.id)));if(!data.runs.length)board.append(make('p','Aucune exécution sur cette page.'));if(data.next_offset!==null)board.append(button('Page suivante',()=>pageOf(data.next_offset).catch(e=>feedback.textContent=e.message)));if(offset)board.append(button('Première page',()=>pageOf().catch(e=>feedback.textContent=e.message)));}
 if(writable()){
  const form=make('div',undefined,'mission-form');const title=input(180),list=make('div'),entries=[];form.append(make('h3','Créer un modèle'),field('Nom du workflow',title),list);const requestId=crypto.randomUUID();
  const add=()=>{if(entries.length>=8)return;const row=make('div',undefined,'document-result'),name=input(100),kind=select(Object.entries(wfKinds)),condition=select(Object.entries(wfConditions)),instructions=make('textarea'),skill=input(100);instructions.maxLength=400;instructions.rows=2;const skillField=field('Identifiant du skill',skill);const update=()=>{skillField.hidden=kind.value!=='read_skill';condition.disabled=kind.value==='approval';if(condition.disabled)condition.value='always';};kind.addEventListener('change',update);const entry={row,name,kind,condition,instructions,skill};entries.push(entry);row.append(field('Nom de l’étape',name),field('Type d’étape',kind),field('Condition',condition),field('Instructions',instructions),skillField,button('Retirer l’étape',()=>{if(entries.length>1){entries.splice(entries.indexOf(entry),1);row.remove();}}));list.append(row);update();};
  add();const save=button('Enregistrer le modèle',()=>change(save,async()=>{const data=await api('workflow-engine/template','POST',{request_id:requestId,title:title.value,steps:entries.map(x=>({kind:x.kind.value,title:x.name.value,instructions:x.instructions.value,condition:x.condition.value,...(x.kind.value==='read_skill'?{skill_id:x.skill.value}:{})}))});engineFocus={kind:'template',id:data.template.id};await load();}),'primary');
  form.append(button('Ajouter une étape',add),save);root.append(form);
 }
 await pageOf();if(engineFocus){const f=engineFocus;engineFocus=null;await show(f.kind,f.id);}
}
let agentFocus=null;
const agentStates={queued:'En attente',running:'En cours',review:'À valider',approved:'Validée',cancelled:'Annulée'};
async function renderAgents(request,run){
 const root=panel('Orchestrateur d’agents','Profils spécialisés et missions coordonnées. Aucun modèle IA n’est lancé automatiquement. Les tokens sont des estimations déclarées.');
 const message=make('p');message.setAttribute('role','status');root.append(message);
 root.className='panel operation-panel';const board=make('div',undefined,'operation-board'),detail=make('div',undefined,'operation-detail');detail.append(make('p','Sélectionne un élément pour consulter ses informations et actions.'));root.append(board,detail);
 const field=(label,control)=>{const l=make('label',label,'release-field');l.append(control);return l;};
 const input=(max,type='text')=>{const el=make('input');el.type=type;if(type==='text')el.maxLength=max;return el;};
 const select=entries=>{const el=make('select');appendOptions(el,entries);return el;};
 const csv=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
 const change=async(b,fn)=>{b.disabled=true;message.textContent='Enregistrement…';try{await fn();requestCurrent(run);message.textContent='Enregistré';}catch(e){if(run===sequence)message.textContent=e.message;}finally{b.disabled=false;}};
 let ticket=0;
 async function show(kind,id){
  const local=++ticket;detail.replaceChildren(make('p','Chargement…'));
  try{const data=await request('agents/'+kind+'?id='+encodeURIComponent(id));requestCurrent(run);if(ticket!==local)return;
   detail.replaceChildren(make('h3',data.title));
   if(kind==='profile'){detail.append(make('p',data.role),make('p',data.kinds.map(k=>missionKinds[k]).join(' · ')),make('p','Budget par défaut : '+data.default_budget+' tokens estimés'));for(const s of data.skill_ids)detail.append(relatedButton(s,'Consulter le skill '+s));return;}
   detail.append(make('p',agentStates[data.state]+' · '+data.agent_title),relatedButton(data.mission_id,'Ouvrir la mission'),relatedButton(data.agent_id,'Consulter le profil'),make('p','Rôle au moment de l’attribution : '+data.role),make('p','Estimation déclarée : '+data.estimated_used+' / '+data.budget+' tokens · '+data.attempts+' tentative(s)'));
   if(data.estimated_used>data.budget)detail.append(make('p','Budget dépassé — approbation bloquée.'));
   if(data.workflow_run_id)detail.append(relatedButton(data.workflow_run_id,'Workflow lié'));
   if(data.dependencies.length){detail.append(make('h3','Dépendances'));for(const x of data.dependencies)detail.append(button(x+' · '+(data.blockers.some(b=>b.id===x)?'Bloquante':'Validée'),()=>show('assignment',x),'text-link'));}
   if(data.submission)detail.append(relatedButton(data.submission.report_id,'Rapport soumis · rév. '+data.submission.report_revision),make('p','Estimation de cette tentative : '+data.submission.estimated_tokens+' tokens'));
   if(writable()&&!['approved','cancelled'].includes(data.state)){
    const reason=make('textarea');reason.rows=2;reason.maxLength=500;detail.append(field('Motif de l’intervention',reason));
    const actions=[];if(data.state==='queued'&&!data.blockers.length&&data.attempts<5&&data.estimated_used<data.budget)actions.push(['start','Démarrer la mission']);if(data.state==='running')actions.push(['submit','Soumettre le résultat']);if(data.state==='review'&&isOwner)actions.push(['approve','Valider le résultat'],['reject','Refuser et reprendre']);if(isOwner)actions.push(['budget','Modifier le budget']);actions.push(['cancel','Annuler l’attribution']);
    const report=input(100),tokens=input(0,'number'),budget=input(0,'number');tokens.min=0;tokens.max=2000000;budget.min=100;budget.max=200000;budget.value=String(data.budget);
    if(data.state==='running')detail.append(field('Identifiant du rapport de mission',report),field('Tokens estimés de la tentative',tokens));
    if(isOwner)detail.append(field('Budget de tokens estimés',budget));
    for(const [action,label] of actions){const b=button(label,()=>change(b,async()=>{if(!reason.value.trim())throw Error('Renseigne le motif.');if(action==='submit'&&(!report.value.trim()||tokens.value===''))throw Error('Rapport et estimation requis.');if(!confirm(label+' ?'))return;await api('agents/transition','PATCH',{id,revision:data.revision,action,reason:reason.value.trim(),confirmed:true,...(action==='submit'?{report_id:report.value.trim(),estimated_tokens:Number(tokens.value)}:action==='budget'?{budget:Number(budget.value)}:{})});agentFocus={kind,id};await load();}));detail.append(b);}
   }
   const log=make('div');detail.append(make('h3','Historique des interventions'),log);
   const history=async(offset=0)=>{const h=await request('agents/history?id='+encodeURIComponent(id)+'&offset='+offset);requestCurrent(run);if(local!==ticket)return;log.replaceChildren(...h.events.map(x=>make('p',displayDate(x.at)+' · '+x.transition+' · '+agentStates[x.state]+' · '+x.estimated_used+' tokens estimés'+(x.reason?' · '+x.reason:''))));if(h.next_offset!==null)log.append(button('Historique suivant',()=>history(h.next_offset).catch(e=>message.textContent=e.message)));if(offset)log.append(button('Historique récent',()=>history().catch(e=>message.textContent=e.message)));};await history();
  }catch(e){if(run===sequence&&local===ticket)detail.replaceChildren(make('p',e.message));}
 }
 async function pageOf(offset=0){const data=await request('agents?offset='+offset);requestCurrent(run);board.replaceChildren(make('h3','Registre des agents'));for(const x of data.profiles)board.append(button(x.title+' · '+x.kinds.map(k=>missionKinds[k]).join(', '),()=>show('profile',x.id)));if(!data.profiles.length)board.append(make('p','Aucun profil sur cette page.'));board.append(make('h3','Attributions'));for(const x of data.assignments)board.append(button(x.title+' · '+agentStates[x.state]+' · '+x.agent_title,()=>show('assignment',x.id)));if(!data.assignments.length)board.append(make('p','Aucune attribution sur cette page.'));if(data.next_offset!==null)board.append(button('Page suivante',()=>pageOf(data.next_offset).catch(e=>message.textContent=e.message)));if(offset)board.append(button('Première page',()=>pageOf().catch(e=>message.textContent=e.message)));}
 if(writable()){
  const form=make('div',undefined,'mission-form'),name=input(120),role=make('textarea'),skills=input(900),budget=input(0,'number'),categories=make('div');role.maxLength=1000;budget.min=100;budget.max=200000;budget.value='10000';
  const checks=Object.entries(missionKinds).map(([k,label])=>{const c=make('input');c.type='checkbox';categories.append(field(label,c));return {k,c};});const requestId=crypto.randomUUID();
  const save=button('Enregistrer le profil',()=>change(save,async()=>{const r=await api('agents/profile','POST',{request_id:requestId,title:name.value,role:role.value,kinds:checks.filter(x=>x.c.checked).map(x=>x.k),skill_ids:csv(skills.value),default_budget:Number(budget.value)});agentFocus={kind:'profile',id:r.profile.id};await load();}),'primary');
  form.append(make('h3','Créer un profil agent'),field('Nom de l’agent',name),field('Rôle',role),make('p','Catégories de mission'),categories,field('Identifiants des skills (séparés par virgules)',skills),field('Budget par défaut (tokens estimés)',budget),save);root.append(form);
  const a=make('div',undefined,'mission-form');const m=await request('missions');requestCurrent(run);const mission=select([['','Choisir une mission'],...m.missions.filter(x=>!['done','archived'].includes(x.status)).map(x=>[x.id,x.title+' — '+x.project_title])]);const agent=select([['','Rechercher un profil compatible']]);const dep=input(900),wf=input(100),cap=input(0,'number');cap.min=100;cap.max=200000;let generation=0;const suggest=button('Rechercher les agents compatibles',async()=>{if(!mission.value){message.textContent='Choisis une mission.';return;}const local=++generation,mid=mission.value;try{const r=await request('agents/recommend?mission_id='+encodeURIComponent(mid));requestCurrent(run);if(local!==generation||mission.value!==mid)return;appendOptions(agent,[['','Choisir un profil'],...r.candidates.map(x=>[x.id,x.title+' · '+x.default_budget+' tokens estimés'])]);message.textContent=r.candidates.length+' profil(s) compatible(s)'+(r.partial?' · sélection partielle':'');}catch(e){if(run===sequence)message.textContent=e.message;}});mission.addEventListener('change',()=>{generation++;appendOptions(agent,[['','Rechercher un profil compatible']]);});const assign=button('Attribuer la mission',()=>change(assign,async()=>{if(!mission.value||!agent.value)throw Error('Mission et profil requis.');const data=await api('agents/assignment','POST',{mission_id:mission.value,agent_id:agent.value,dependencies:csv(dep.value),...(wf.value.trim()?{workflow_run_id:wf.value.trim()}:{}),...(cap.value!==''?{budget:Number(cap.value)}:{})});agentFocus={kind:'assignment',id:data.assignment.id};await load();}),'primary');
  a.append(make('h3','Attribuer une mission'),field('Mission',mission),suggest,field('Agent compatible',agent),field('Dépendances (identifiants d’attributions, facultatif)',dep),field('ID du workflow exécuté pour cette mission (facultatif)',wf),field('Budget personnalisé (facultatif)',cap),assign);root.append(a);
 }
 await pageOf();if(agentFocus){const f=agentFocus;agentFocus=null;await show(f.kind,f.id);}
}
async function renderIntelligence(request,run){
 await renderHealth(request,run);requestCurrent(run);const evolution=await request('memory-evolution');requestCurrent(run);renderEvolution(panel('Évolution de la mémoire','30 jours de mesures réelles.'),evolution);
 const priorities=await request('priorities');requestCurrent(run);const p=panel('Priorités et objectifs',priorities.notice);
 const labels={overdue:'En retard',soon:'Dans les 7 jours',later:'Ultérieurement',no_date:'Sans échéance'};
 for(const n of priorities.items){p.append(relatedButton(n.id,n.title),make('p',types[n.type]+' · '+labels[n.urgency]+(n.deadline?' · '+n.deadline:'')+' · Importance '+n.importance+'/5'));}
 if(!priorities.items.length)p.append(make('p','Aucun élément ouvert.'));
 const data=await request('daily-digest');requestCurrent(run);const d=panel('Bilan quotidien automatique',data.notice);
 if(!data.rows.length)d.append(make('p','Aucun bilan enregistré. Le premier Cron réussi du jour le calculera.'));
 for(const r of data.rows.slice(0,7)){d.append(make('h3',r.day),make('p',r.projects_open+' projets ouverts · '+r.tasks_open+' tâches ouvertes · '+r.tasks_done+' terminées · '+r.goals_open+' objectifs ouverts · '+r.overdue+' échéances dépassées · '+r.reports_total+' rapports enregistrés'));}
}
async function load(append=false){
 if(!append){galaxyCleanup?.();galaxyCleanup=null;}viewRequest?.abort();viewRequest=new AbortController();
 const signal=viewRequest.signal,request=path=>api(path,'GET',undefined,signal);
 const run=++sequence,browse=view,term=searching,projectId=browse.startsWith('project:')?browse.slice(8):null;busy=true;
 let homeRecent=null;
 try{
 status('Chargement…');if(!append){$('catalog-switch').hidden=true;$('workspace').setAttribute('data-view',term?'search':projectId?'project':browse);$('items').setAttribute('data-presentation','list');$('workspace').classList.toggle('command-home',browse==='home'&&!term);$('workspace').classList.toggle('command-galaxy',browse==='galaxy'&&!term);$('dashboard').classList.toggle('home-dashboard',browse==='home'&&!term);$('dashboard').replaceChildren();$('items').replaceChildren();setTools();page=0;items=[];}
 $('more').hidden=true;const f=folders.find(f=>f.id===browse);
 const name=term?'Recherche':({home:'Observatoire',tasks:'Tâches',favorites:'Favoris',calendar:'Calendrier',trash:'Corbeille',missions:'Missions',galaxy:'Galaxie',intelligence:'Intelligence',research:'Recherche assistée',pilot:'Centre de pilotage','workflow-engine':'Workflows',agents:'Agents'}[browse]||f?.name||'Projet');
 setPage(name, browse==='home'&&!term?'MÉMOIRE PERSONNELLE':f?.parent_id?folders.find(x=>x.id===f.parent_id)?.name||'BIBLIOTHÈQUE':'ESPACE PERSONNEL');
 $('node-new').hidden=!writable()||['history','relations','settings','trash','missions','galaxy','intelligence','research','pilot','workflow-engine','agents'].includes(browse)&&!term;
 
 if(browse==='galaxy'&&!term){
  const root=make('div',undefined,'galaxy-panel');$('dashboard').append(root);
  root.append(make('p','Chargement des fiches et relations réelles…'),button('Actualiser',()=>load()));
  const data=await collectGalaxy(request);requestCurrent(run);
  root.replaceChildren(make('p','Glisse pour tourner, pince pour zoomer, touche une étoile pour explorer.'),button('Actualiser',()=>load()));
  const newIds=galaxyKnown&&!data.partial?data.nodes.filter(n=>!galaxyKnown.has(n.id)).map(n=>n.id):[];galaxyKnown=data.partial?null:new Set(data.nodes.map(n=>n.id));
  galaxyCleanup=mountGalaxy(root,data,async id=>{try{if(!confirmDiscard())return;const node=await api('nodes/'+id);requestCurrent(run);await openEditor(node)}catch(e){if(run===sequence)status(e.message);}},{newIds,initialView:galaxyStart,studio:true});const evolution=await request('memory-evolution');requestCurrent(run);renderEvolution(panel('Historique de la galaxie','Mesures quotidiennes de la mémoire.'),evolution);return status('');
 }
 if(browse==='agents'&&!term){await renderAgents(request,run);return status('');}
 if(browse==='workflow-engine'&&!term){await renderWorkflowEngine(request,run);return status('');}
 if(browse==='pilot'&&!term){await renderPilot(request,run);return status('');}
 if(browse==='research'&&!term){renderResearch(panel('Assistant de recherche','Croise les fiches et le texte des documents indexés. Vérifie les extraits avant de conclure.'),run,signal);return status('');}
 if(browse==='intelligence'&&!term){await renderIntelligence(request,run);return status('');}
 if(browse==='missions'&&!term){await renderMissionBoard(request,run);return status('');}
 if(browse==='settings'&&!term){
  const a=await request('automations');requestCurrent(run);
  const p=panel('Accès et sauvegarde','Clé conservée en mémoire uniquement. D1 Time Travel : historique automatique et restauration manuelle à un point des 7 derniers jours sur Free (backend production). La copie indépendante doit être téléchargée et conservée séparément.');
  if(isOwner){const security=await request('security-status');requestCurrent(run);renderBackup(p,security);}else p.append(make('p','Seule la clé propriétaire autorise un export complet.'));
  if(isOwner){await renderWidget(panel('Widgets iPhone','Dashboard et galaxie sur l’écran d’accueil.'),api,()=>run===sequence&&isOwner);requestCurrent(run);await renderPush(panel('Notifications iPhone','Rappels et rapports. Aucun titre ou contenu privé sur l’écran verrouillé.'),api,()=>run===sequence&&isOwner);requestCurrent(run);await renderTokenOptimizer(request,run);requestCurrent(run);await renderUsage(request,run);requestCurrent(run);}
  const journal=panel('Automatisations','Maintenance horaire UTC · lots de '+a.batch_limit+' éléments. Les résultats sont partiels.');
  if(!a.runs.length)journal.append(make('p','Aucune exécution enregistrée.'));
  for(const entry of a.runs){journal.append(make('p',displayDate(entry.completed_at)+' · '+entry.scanned+' éléments analysés · '+entry.findings.length+' signalés · '+entry.repaired+' liens rétablis'));for(const f of entry.findings){const flags=[f.stale?'À relire (90 jours)':null,f.past_appointment?'Rendez-vous passé':null,f.duplicate?'Doublon potentiel':null,f.missing_link?'Lien explicite manquant':null,f.stale_suggestion?'Suggestion obsolète':null].filter(Boolean).join(' · ');journal.append(relatedButton(f.id,flags+' — '+types[f.type]));}}return status('');
 }
 if(browse==='history'&&!term){const rows=await request('history?limit=100');requestCurrent(run);for(const h of rows){let d=JSON.parse(h.snapshot);const p=make('div',undefined,'panel');p.append(make('strong',d.title||d.name||h.entity_id),make('p',h.action+' · '+displayDate(h.happened_at)));$('items').append(p)}return status(rows.length?'Dernières modifications (100 max.)':'Aucun historique utilisateur.');}
 if(browse==='relations'&&!term){const data=await request('graph?limit=100&offset='+page);requestCurrent(run);if(!append)panel('Relations enregistrées','Les suggestions ne sont pas des faits. Ouvre un élément pour confirmer ou retirer un lien.');for(const r of data.relations){const row=make('div',undefined,'panel relation-row');row.append(make('strong',r.type+' · '+r.status),make('p',r.justification+' · '+Math.round(r.confidence*100)+' %'),relatedButton(r.source_id,'Ouvrir la source'),relatedButton(r.target_id,'Ouvrir la destination'));$('items').append(row)}page+=data.relations.length;$('more').hidden=data.relations.length<100;return status(page+' relations affichées');}
 if(browse==='home'&&!term&&!append){
  const data=await request('overview');requestCurrent(run);
  const total=countRows(data.counts);
  const metrics=make('div',undefined,'stats command-metrics');
  const relationValue=make('b','—');
  const rows=[['Fiches',total,null],['Relations confirmées',null,'relations'],['Projets',countRows(data.counts,'project'),'projects'],['Tâches ouvertes',countRows(data.counts,'task')-countRows(data.counts,'task','done')-countRows(data.counts,'task','archived'),'tasks'],['Connaissances',countRows(data.counts,'knowledge'),'knowledge'],['Documents',countRows(data.counts,'document'),'documents']];
  for(const [label,val,id] of rows){
   const card=id?button('',()=>go(id),'metric'):make('div',undefined,'metric');
   card.append(make('small',label),val===null?relationValue:make('b',val.toLocaleString('fr-FR')), ...(val===null?[make('span','Liens chargés','metric-note')]:[]));metrics.append(card);
  }$('dashboard').append(metrics);
  const hero=make('section',undefined,'galaxy-panel observatory-scene');
  const sceneHead=make('div',undefined,'hud-scene-title');sceneHead.append(make('h2','Cartographie de la mémoire'),make('span','Fiches et relations réelles'));hero.append(sceneHead);
  const scene=make('div',undefined,'studio-galaxy');
  scene.append(make('p','Chargement de la galaxie réelle…'));
  hero.append(scene,button('Explorer la galaxie ↗',()=>go('galaxy',{galaxyMode:'3d'}),'primary hud-explore'));
  $('dashboard').prepend(hero);
  homeRecent=insights(data.counts,request,run);
  try{
   const graph=await collectGalaxy(request,{maxNodes:300,maxEdges:600});requestCurrent(run);
   const confirmed=graph.edges.filter(e=>e.status==='confirmed').length;
   relationValue.textContent=(graph.partial||graph.nodes.length<total?'≥':'')+confirmed.toLocaleString('fr-FR');
   scene.replaceChildren();
   galaxyCleanup=mountGalaxy(scene,graph,async id=>{if(view!=='home'||searching)return;const clicked=sequence;try{if(!confirmDiscard())return;const node=await api('nodes/'+id);requestCurrent(clicked);await openEditor(node)}catch(e){if(clicked===sequence)status(e.message)}},{initialView:'3d',studio:true,compact:true});
  }catch(e){requestCurrent(run);scene.replaceChildren(make('p','Galaxie indisponible. Ouvre la galaxie complète pour réessayer.'));}
  const actions=make('div',undefined,'quick-actions hud-shortcuts');actions.append(quick('◉  Pilotage','pilot'),quick('◈  Projets','projects'),quick('✳︎  Connaissances','knowledge'),quick('◷  Calendrier','calendar'),quick('★  Favoris','favorites'),quick('◉  Missions','missions'),quick('↪  Workflows','workflow-engine'),quick('◉  Agents','agents'),quick('◎  Intelligence','intelligence'),quick('⌕  Recherche assistée','research'));$('dashboard').append(actions);
  const projects=section('Projets récents');projects.className='panel command-projects';const tiles=make('div',undefined,'project-grid');for(const p of data.projects)tiles.append(projectCard(p));if(!data.projects.length)tiles.append(make('p','Aucun projet enregistré.'));projects.append(tiles);
  const agenda=section('Prochains rendez-vous');agenda.className='panel command-agenda';for(const a of data.upcoming)agenda.append(itemCard(a));if(!data.upcoming.length)agenda.append(make('p','Aucun rendez-vous à venir.'));
  if(isOwner){await renderUsage(request,run);requestCurrent(run);}
  $('dashboard').append(make('h2','Éléments récents','section-title'));
 }
 if(projectId&&!term){
  const data=await request('project-summary?id='+encodeURIComponent(projectId));requestCurrent(run);projectSummary=data;setPage(data.project.title,'PROJETS / FICHE');
  if(!append){const p=section('Progression du projet');p.className='panel project-summary-panel';const val=data.progress;p.append(make('div',val.percent==null?'—':val.percent+' %','big-number'),make('p',val.done+' / '+val.total+' tâches terminées'));const bar=make('div',undefined,'progress');const fill=make('span');fill.style.width=(val.percent||0)+'%';bar.append(fill);p.append(bar,button('Ouvrir la fiche',()=>openEditor(data.project)));if(writable())p.append(button('＋ Tâche',()=>openEditor(null,{type:'task',project_id:projectId}),'primary'));
  await renderReleases(projectId,request,run);requestCurrent(run);
  const filters=make('div',undefined,'quick-actions');for(const [type,label] of [['task','Tâches'],['report','Rapports'],['knowledge','Connaissances'],['skill','Skills'],['document','Documents'],['appointment','Rendez-vous'],['','Tout']]){const b=button(label+' ('+countRows(data.counts,type)+')',()=>{projectType=type;taskState='';void load()},'pill'+(projectType===type?' active':''));filters.append(b)}$('dashboard').append(filters);
  if(projectType==='task'){const states=make('div',undefined,'quick-actions');for(const [s,label] of [['','Toutes'],...Object.entries(statuses)])states.append(button(label+' ('+countRows(data.counts,'task',s)+')',()=>{taskState=s;void load()},'pill'+(taskState===s?' active':'')));$('dashboard').append(states);}
  }
 }
 if(browse==='documents'&&!term&&!append){const library=panel('Bibliothèque documentaire','Crée une fiche Document, enregistre-la puis joins un PDF, une image ou un texte (512 Kio maximum).');renderDocumentSearch(library,run);}
 if(f&&!term&&!append){const children=folders.filter(x=>x.parent_id===f.id);if(children.length){const p=section('Sous-dossiers');const row=make('div',undefined,'folder-grid');for(const child of children)row.append(quick('▰  '+child.name,child.id));p.append(row)}if(writable()){const row=make('div',undefined,'action-row');row.append(button('Renommer le dossier',async()=>{const name=prompt('Nouveau nom',f.name);if(name){try{await api('folders/'+encodeURIComponent(f.id),'PATCH',{name});await refreshFolders();await load()}catch(e){status(e.message)}}}));$('dashboard').append(row)}}
 const size=browse==='calendar'&&!term?100:30;const q=new URLSearchParams({limit:String(size),offset:String(page)});
 if(term){if($('search').value.trim()){q.set('q',$('search').value.trim());q.set('smart',$('search-mode').value==='lexical'?'1':'2');}if($('type-filter').value)q.set('type',$('type-filter').value);if($('tag-filter').value.trim())q.set('tag',$('tag-filter').value.trim().toLowerCase());if($('state-filter').value)q.set('status',$('state-filter').value);}
 else if(projectId){q.set('project',projectId);if(projectType)q.set('type',projectType);if(projectType==='task'&&taskState)q.set('status',taskState);}
 else if(browse==='tasks')q.set('type','task');
 else if(browse==='favorites')q.set('favorite','1');
 else if(browse==='calendar'){q.set('type','appointment');for(const [k,v] of Object.entries(monthBounds(calendarDate.getUTCFullYear(),calendarDate.getUTCMonth())))q.set(k,v);}
 else if(browse==='trash')q.set('trash','1');else if(f)q.set('folder_tree',f.id);
 const data=await request('nodes?'+q);requestCurrent(run);items=append?[...items,...data]:data;page+=data.length;
 if(homeRecent){for(const node of data.slice(0,4))homeRecent.append(itemCard(node));if(!data.length)homeRecent.append(make('p','Aucune fiche enregistrée.'));}
 if(browse==='calendar'&&!term)calendarRender();else renderItems();
 $('more').hidden=data.length<size;status(items.length+' élément'+(items.length>1?'s':'')+' chargé'+(items.length>1?'s':'')+(data.length===size?' · page suivante disponible':''));
 }catch(e){if(run===sequence&&e.message!=='STALE_VIEW'&&e.name!=='AbortError')status(e.message)}finally{if(run===sequence){busy=false;viewRequest=null;}}
}
const fieldSpec={
 project:[['objective','Objectif'],['specification','Cahier des charges','textarea'],['instructions','Instructions','textarea'],['technologies','Technologies (séparées par virgules)','array'],['repository','Dépôt GitHub'],['url','Lien du projet'],['budget','Budget prévisionnel (€)','number'],['deadline','Échéance','date']],
 knowledge:[['category','Catégorie'],['source','Source'],['reliability','Fiabilité','select',['non_verifiee','faible','moyenne','haute','verifiee']]],
 skill:[['objective','Objectif'],['instructions','Instructions','textarea'],['conditions','Conditions d’utilisation','textarea'],['tools','Outils','array'],['permissions','Permissions','array'],['examples','Exemples','array'],['version','Version'],['validation','Critères de validation','textarea']],
 appointment:[['location','Lieu'],['participants','Participants','array'],['documents','Documents associés','array'],['preparation','À préparer','array'],['minutes','Compte rendu','textarea']],
 task:[['deadline','Échéance','date']],
 goal:[['deadline','Échéance','date']],
 report:[['mission','Mission'],['work_done','Travail réalisé','textarea'],['results','Résultats','textarea'],['remaining','Actions restantes','array'],['next_steps','Prochaines étapes','array']]
};
let originalTimes={},structured=new Map();
function readMeta(){const v=JSON.parse($('metadata').value||'{}');if(!v||Array.isArray(v)||typeof v!=='object')throw Error('Métadonnées : objet JSON requis.');return v}
function renderFields(meta){
 structured.clear();const root=$('structured-fields');root.replaceChildren();for(const [key,label,kind='text',opts] of fieldSpec[$('type').value]||[]){const wrap=make('label',label);if(kind==='textarea')wrap.className='wide';const input=make(kind==='textarea'?'textarea':kind==='select'?'select':'input');if(kind==='select'){const choices=[['','Non précisée'],...(opts||[]).map(x=>[x,x.replaceAll('_',' ')])];if(meta[key]&&!opts.includes(meta[key]))choices.push([String(meta[key]),String(meta[key])]);appendOptions(input,choices);}else if(kind!=='textarea'){input.type=['date','number'].includes(kind)?kind:'text';if(kind==='number')input.step='any';}input.value=kind==='array'?(Array.isArray(meta[key])?meta[key].join(', '):String(meta[key]??'')):String(meta[key]??'');input.disabled=!writable();wrap.append(input);root.append(wrap);structured.set(key,{input,kind,dirty:false});input.addEventListener('input',()=>{structured.get(key).dirty=true;editorDirty=true});}
}
function mergedMeta(){const m=readMeta();for(const [key,{input,kind,dirty}] of structured){if(!dirty)continue;const v=input.value;if(kind==='array')m[key]=v.split(',').map(s=>s.trim()).filter(Boolean);else if(kind==='number'){if(v&&!Number.isFinite(Number(v)))throw Error('Budget invalide');m[key]=v===''?null:Number(v);}else m[key]=v;}return m;}
function syncDateChoice(id,initial){const target=$(id+'-choice'),values=parisCandidates($(id).value);appendOptions(target,[['','Choisir le passage'],...values.map((v,i)=>[v,(i===0?'Premier':'Second')+' passage · '+v.slice(11,16)+' UTC'])]);target.hidden=values.length!==2;if(values.includes(initial))target.value=initial;}
function resolveDate(id){const v=$(id).value,o=originalTimes[id];if(o&&parisLocal(o)===v&&(!$(''+id+'-choice').value||$(id+'-choice').value===new Date(o).toISOString()))return o;return localToIso(v,$(id+'-choice').value);}
function renderMarkdown(){const root=$('markdown-preview');root.replaceChildren();const inline=(el,s)=>{for(const t of inlineTokens(s)){if(t.type==='text')el.append(document.createTextNode(t.text));else{const node=make(t.type,t.text);if(t.type==='a'){node.href=t.url;node.target='_blank';node.rel='noopener noreferrer';}el.append(node);}}};for(const b of markdownBlocks($('content').value)){const el=make(b.type);if(b.items){for(const x of b.items){const li=make('li');inline(li,x);el.append(li)}}else if(b.type==='pre')el.append(make('code',b.text));else inline(el,b.text);root.append(el)}if(!root.children.length)root.append(make('p','Aucun texte à afficher.','muted'));}
function preview(show){$('content').hidden=show;$('markdown-tools').hidden=show||!writable();$('markdown-preview').hidden=!show;$('preview-toggle').setAttribute('aria-pressed',String(show));$('preview-toggle').textContent=show?(writable()?'Modifier':'Texte source'):'Aperçu';if(show)renderMarkdown();}
function format(prefix,suffix='',placeholder='Texte'){const a=$('content'),start=a.selectionStart,end=a.selectionEnd,text=a.value.slice(start,end)||placeholder;a.setRangeText(prefix+text+suffix,start,end,'end');editorDirty=true;a.focus();}
function confirmDiscard(){return !$('dialog').open||!editorDirty||confirm('Abandonner les modifications non enregistrées ?');}
function closeEditor(){if(confirmDiscard()){documentController?.abort();editorDirty=false;editorSequence++;$('dialog').close();}}
function updateType(){const t=$('type').value;$('appointment-fields').hidden=t!=='appointment';if(!current){$('document-file').hidden=t!=='document';$('document-file').replaceChildren();if(t==='document')$('document-file').append(make('p','Enregistre cette fiche avant de joindre un fichier.'));}if(!current&&defaults[t])$('folder').value=defaults[t];}
function optionsMeta(type){return ({project:{objective:'',specification:'',instructions:'',technologies:[],repository:'',url:'',budget:null,deadline:'',files:[]},knowledge:{category:'',source:'',reliability:'non_verifiee'},skill:{objective:'',instructions:'',conditions:'',tools:[],permissions:[],examples:[],version:'1.0',validation:''},appointment:{location:'',participants:[],documents:[],preparation:[],minutes:''},report:{mission:'',work_done:'',features:[],decisions:[],files:[],issues:[],fixes:[],tests:[],results:'',remaining:[],next_steps:[],knowledge:[],skills:[]}}[type]||{})}
async function openEditor(n=null,preset={}){
 documentController?.abort();
 if(n?.external_id?.startsWith('agent-profile-v1:')||n?.external_id?.startsWith('agent-assignment-v1:')){if($('dialog').open){if(!confirmDiscard())return;editorSequence++;$('dialog').close();}agentFocus={kind:n.external_id.startsWith('agent-profile-v1:')?'profile':'assignment',id:n.id};return go('agents');}
 if(n?.external_id?.startsWith('wf-template-v1:')||n?.external_id?.startsWith('wf-run-v1:')){if($('dialog').open){if(!confirmDiscard())return;editorSequence++;$('dialog').close();}engineFocus={kind:n.external_id.startsWith('wf-template-v1:')?'template':'run',id:n.id};return go('workflow-engine');}
 if(n?.external_id?.startsWith('release-v1:')){if($('dialog').open){if(!confirmDiscard())return;editorSequence++;$('dialog').close();}return go('project:'+n.project_id);}
 const run=++editorSequence;current=n;editorDirty=false;$('node-id').textContent=n?'Identifiant : '+n.id:'';
 const t=n?.type||preset.type||({projects:'project',tasks:'task',calendar:'appointment',knowledge:'knowledge',skills:'skill',appointments:'appointment',documents:'document',goals:'goal',decisions:'decision',reports:'report'}[view.split('-')[0]]||'note');
 $('editor-heading').textContent=n?(writable()?'Modifier '+types[t].toLowerCase():types[t]):'Nouvel élément';
 appendOptions($('folder'),folders.map(f=>[f.id,(f.parent_id?folders.find(p=>p.id===f.parent_id)?.name+' / ':'')+f.name]));
 $('type').value=t;$('type').disabled=!!n||!writable();$('folder').value=n?.folder_id|| (t==='project'&&view==='projects'?defaults.project:folders.some(f=>f.id===view)?view:defaults[t]);$('title').value=n?.title||'';$('content').value=n?.content||'';$('tags').value=(n?.tags||[]).join(', ');$('state').value=n?.status||(t==='project'?Object.keys(projectFolders).find(x=>projectFolders[x]===$('folder').value):null)||'active';$('importance').value=n?.importance||3;$('external').value=n?.external_id||'';$('external').readOnly=!!n?.external_id?.startsWith('github-id:');$('favorite').checked=!!n?.favorite;
 const metadata=n?.metadata||optionsMeta(t);$('metadata').value=JSON.stringify(metadata,null,2);renderFields(metadata);originalTimes={start:n?.metadata?.start,end:n?.metadata?.end};
 $('start').value=n?.metadata?.start?parisLocal(n.metadata.start):preset.day?preset.day+'T09:00':'';$('end').value=n?.metadata?.end?parisLocal(n.metadata.end):preset.day?preset.day+'T10:00':'';syncDateChoice('start',originalTimes.start);syncDateChoice('end',originalTimes.end);
 $('appointment-fields').hidden=t!=='appointment';$('editor-error').textContent='';$('import-file').value='';$('trash-node').hidden=!n||!writable();$('save').hidden=!writable();$('save').disabled=true;$('linked').replaceChildren();$('document-file').replaceChildren();$('document-file').hidden=t!=='document';$('memory-suggestions').replaceChildren();if(t==='document'&&!n)$('document-file').append(make('p','Enregistre cette fiche avant de joindre un fichier.'));appendOptions($('project'),[['','Aucun']]);preview(!writable());
 for(const e of $('editor').querySelectorAll('input,textarea,select'))if(e.id!=='type')e.disabled=!writable();
 $('apply-json').hidden=!writable();if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;
 try{
  const projects=[];let off=0;for(;;){const rows=await api('nodes?type=project&limit=100&offset='+off);if(run!==editorSequence)return;projects.push(...rows);if(rows.length<100)break;off+=100;if(off>100000)throw Error('Liste de projets trop longue.');}
  const associated=n?.project_id||preset.project_id||'';const choices=[['','Aucun'],...projects.filter(p=>p.id!==n?.id).map(p=>[p.id,p.title])];if(associated&&!choices.some(x=>x[0]===associated))choices.push([associated,'Projet associé indisponible']);appendOptions($('project'),choices);$('project').value=associated;
  if(n){const links=await api('nodes/'+n.id+'/relations');if(run!==editorSequence)return;renderLinks(n,links);if(n.type==='document')await renderDocument(n,run);if(run!==editorSequence)return;await renderSuggestions(n,run);if(run!==editorSequence)return;await renderReview(n,run);if(run!==editorSequence)return;await renderTaskValidation(n,run);if(run!==editorSequence)return;}
  $('save').disabled=!writable();
 }catch(e){if(run===editorSequence)$('editor-error').textContent=e.message}
}
async function renderTaskValidation(n,run){
 if(n.type!=='task'||!n.project_id)return;
 const root=make('div',undefined,'panel');root.append(make('h2','Validation de la tâche'));$('memory-suggestions').append(root);
 const evidence=n.metadata?.roadmap_validation;
 if(evidence)root.append(make('p',evidence.reason+' · '+displayDate(evidence.confirmed_at)),relatedButton(evidence.report_id,'Consulter le rapport'));
 if(!writable()||n.status==='archived')return;
 const reports=await api('nodes?project='+encodeURIComponent(n.project_id)+'&type=report&limit=50');if(run!==editorSequence)return;
 const select=make('select'),reason=make('textarea'),manual=make('input');
 select.setAttribute('aria-label','Rapport justificatif');reason.setAttribute('aria-label','Justification de validation');manual.setAttribute('aria-label','Autre rapport par identifiant');
 appendOptions(select,[['','Choisir un rapport'],...reports.filter(r=>r.status!=='archived').map(r=>[r.id,r.title])]);reason.placeholder='Résultat réellement vérifié';reason.maxLength=1200;manual.placeholder='ID d’un rapport plus ancien (facultatif)';
 const validate=button('Valider la tâche avec rapport',async()=>{if(editorDirty)return $('editor-error').textContent='Enregistre les modifications avant validation.';const reportId=manual.value.trim()||select.value;if(!reportId||!reason.value.trim())return $('editor-error').textContent='Rapport et justification requis.';if(!confirm('Confirmer la réalisation de cette tâche ?'))return;validate.disabled=true;try{const updated=await api('roadmap-task-validation','PATCH',{id:n.id,revision:n.revision,report_id:reportId,reason:reason.value,confirmed:true});await openEditor(updated);await load();}catch(e){if(run===editorSequence)$('editor-error').textContent=e.message;}finally{validate.disabled=false;}},'primary');
 root.append(select,manual,reason,validate);
}
function renderResearch(root,run,signal){
 const q=make('input'),match=make('select'),message=make('p'),results=make('div',undefined,'document-results'),comparison=make('div',undefined,'document-results');
 q.maxLength=200;q.placeholder='Question ou mots-clés (1 à 8 mots significatifs)';q.setAttribute('aria-label','Question de recherche');match.setAttribute('aria-label','Correspondance des mots');appendOptions(match,[['any','Au moins un mot'],['all','Tous les mots']]);match.value='any';message.setAttribute('role','status');
 const selected=new Set();let params=null,epoch=0,comparing=false;
 const compare=button('Comparer les documents',async()=>{
  if(comparing||selected.size<2||run!==sequence)return;
  comparing=true;compare.disabled=true;const generation=epoch,opts=new URLSearchParams(params);for(const id of selected)opts.append('ids',id);comparison.replaceChildren(make('p','Comparaison…'));
  try{const data=await api('research-compare?'+opts,'GET',undefined,signal);if(run!==sequence||generation!==epoch)return;
   comparison.replaceChildren(make('h3','Comparaison des extraits'),make('p',data.notice));
   const labels={matched:'Passage trouvé',no_match:'Aucun passage correspondant',not_indexed:'Texte non indexé',unavailable:'Document indisponible',changed:'Document modifié — relancer'};
   for(const hit of data.documents){const card=make('div',undefined,'document-result');card.append(make('strong',hit.title||hit.id),make('small',labels[hit.status]||hit.status));if(hit.filename)card.append(make('small',hit.filename));if(hit.excerpt)card.append(make('p',hit.excerpt+(hit.excerpt_truncated?' …':'')));if(!['unavailable','changed'].includes(hit.status))card.append(relatedButton(hit.id,'Ouvrir la source'));comparison.append(card);}
  }catch(e){if(run===sequence&&generation===epoch)comparison.replaceChildren(make('p',e.message));}finally{if(generation===epoch){comparing=false;compare.disabled=selected.size<2;}}
 },'primary');compare.disabled=true;
 const start=button('Rechercher les sources',async()=>{
  if(run!==sequence)return;const generation=++epoch;params={q:q.value.trim(),match:match.value};selected.clear();comparing=false;compare.disabled=true;comparison.replaceChildren();results.replaceChildren();start.disabled=true;message.textContent='Recherche…';
  try{const data=await api('research-context?'+new URLSearchParams(params),'GET',undefined,signal);if(run!==sequence||generation!==epoch)return;
   message.textContent=data.sources.length+' source(s) · '+(data.truncated?'résultats partiels · ':'')+'mode '+data.mode+' · '+data.notice;
   for(const hit of data.sources){const card=make('div',undefined,'document-result');card.append(make('strong',hit.title),make('small',(hit.filename||types[hit.type]||hit.type)+' · révision '+hit.revision),make('p',hit.excerpt),relatedButton(hit.id,'Ouvrir la source'));
    if(hit.source==='attachment'){const pick=button('Sélectionner pour comparer',()=>{if(comparing)return;if(selected.has(hit.id)){selected.delete(hit.id);pick.textContent='Sélectionner pour comparer';pick.setAttribute('aria-pressed','false');}else if(selected.size<4){selected.add(hit.id);pick.textContent='Retirer de la comparaison';pick.setAttribute('aria-pressed','true');}compare.disabled=selected.size<2;comparison.replaceChildren();});pick.setAttribute('aria-pressed','false');card.append(pick);}results.append(card);
   }
  }catch(e){if(run===sequence&&generation===epoch)message.textContent=e.message;}finally{if(generation===epoch)start.disabled=false;}
 },'primary');
 root.append(q,match,start,message,results,make('p','Sélectionne 2 à 4 documents trouvés pour comparer leurs extraits.'),compare,comparison);
}
function renderDocumentSearch(root,run){
 const q=make('input'),format=make('select'),match=make('select'),results=make('div',undefined,'document-results'),message=make('p');
 q.placeholder='Mots dans les fichiers…';q.maxLength=200;q.setAttribute('aria-label','Rechercher dans les documents');format.setAttribute('aria-label','Format du document');match.setAttribute('aria-label','Mode de recherche');
 appendOptions(format,[['all','Tous les formats'],['pdf','PDF'],['image','Images'],['text','Fichiers texte']]);appendOptions(match,[['words','Tous les mots'],['phrase','Phrase entière']]);message.setAttribute('role','status');
 let generation=0,controller=null,next=null,params=null;
 const more=button('Résultats suivants',()=>search(true));more.hidden=true;
 const start=button('Rechercher dans les fichiers',()=>search(false),'primary');
 async function search(append){
  if(run!==sequence)return;
  if(!append){controller?.abort();controller=new AbortController();params={q:q.value.trim(),format:format.value,match:match.value};next=0;results.replaceChildren();more.hidden=true;}
  if(next===null||!params?.q){message.textContent='Saisis un mot ou une phrase.';return;}
  const token=++generation;start.disabled=true;more.disabled=true;message.textContent='Recherche…';
  try{const data=await api('document-search?'+new URLSearchParams({...params,offset:next}),'GET',undefined,controller.signal);if(run!==sequence||token!==generation)return;
   for(const hit of data.results){const card=make('div',undefined,'document-result');card.append(make('strong',hit.title),make('small',hit.filename),make('p',hit.excerpt),relatedButton(hit.id,'Ouvrir la fiche et le lecteur'));results.append(card);}
   next=data.next_offset;more.hidden=next===null;message.textContent=data.results.length?'Extraits du texte indexé, à vérifier.':'Aucun résultat dans les fichiers indexés.';
  }catch(e){if(run===sequence&&token===generation&&e.name!=='AbortError')message.textContent=e.message;}finally{if(token===generation){start.disabled=false;more.disabled=false;}}
 }
 root.append(q,match,format,start,message,results,more);
}
function renderDocumentReader(root,n,f,run){
 const area=make('div',undefined,'panel document-reader'),message=make('p'),section=make('select'),text=make('pre',undefined,'document-text'),q=make('input'),match=make('select'),hits=make('div');
 message.setAttribute('role','status');section.setAttribute('aria-label','Section indexée');q.setAttribute('aria-label','Rechercher dans ce document');q.placeholder='Mot ou phrase';q.maxLength=200;match.setAttribute('aria-label','Mode de recherche');appendOptions(match,[['words','Tous les mots'],['phrase','Phrase entière']]);
 let revision=f.analysis_revision,currentSection=0,offset=0,next=null,generation=0,searchGeneration=0,ready=false;
 const prev=button('Précédent',()=>read(currentSection,Math.max(0,offset-1800)));prev.disabled=true;
 const more=button('Suivant',()=>read(currentSection,next));more.disabled=true;
 const label=s=>s.page?'Page '+s.page+' (repère)':'Texte indexé';
 async function read(i=0,at=0){
  if(run!==editorSequence||at===null)return;const token=++generation;prev.disabled=more.disabled=true;message.textContent='Chargement…';
  try{const r=await api('nodes/'+n.id+'/file-reader?'+new URLSearchParams({section:i,offset:at,revision,limit:1800}));if(run!==editorSequence||token!==generation)return;
   if(!ready){appendOptions(section,r.sections.map(s=>[String(s.section),label(s)]));ready=true;}
   section.value=String(i);currentSection=i;offset=at;next=r.next_offset;text.textContent=r.text||'Aucun texte dans cette section.';message.textContent=label(r)+' · '+(r.text?'caractères '+(at+1)+' à '+(at+Array.from(r.text).length):'aucun texte')+' · révision '+r.revision;prev.disabled=offset===0;more.disabled=next===null;
  }catch(e){if(run===editorSequence&&token===generation)message.textContent=e.message;}
 }
 section.onchange=()=>read(Number(section.value),0);
 const open=button('Lire le texte indexé',()=>read(0,0),'primary');
 const find=button('Chercher dans ce document',async()=>{if(!q.value.trim())return message.textContent='Saisis un mot ou une phrase.';const token=++searchGeneration;find.disabled=true;hits.replaceChildren();
  try{const r=await api('nodes/'+n.id+'/file-passages?'+new URLSearchParams({q:q.value.trim(),match:match.value,limit:15}));if(run!==editorSequence||token!==searchGeneration)return;
   if(r.revision!==revision){hits.append(make('p','Index modifié, recharge la fiche.'));return;}
   for(const h of r.results){const row=make('div',undefined,'document-result');row.append(make('strong',label(h)),make('p',h.excerpt),button('Lire ce passage',()=>read(h.section,h.offset)));hits.append(row);}
   if(!r.results.length)hits.append(make('p','Aucun passage correspondant.'));if(r.next_offset!==null)hits.append(make('p','Autres sections correspondantes : sélectionne une section dans le lecteur.'));
  }catch(e){if(run===editorSequence&&token===searchGeneration)hits.append(make('p',e.message));}finally{if(token===searchGeneration)find.disabled=false;}
 });
 area.append(make('h3','Lecteur documentaire'),make('p','Repères de pages issus du texte confirmé, non certifiés.'),open,section,message,text,prev,more,q,match,find,hits);root.append(area);
}
async function renderDocument(n,run){
 const root=$('document-file');root.hidden=false;root.replaceChildren(make('h2','Fichier joint'));
 let info;try{info=await api('nodes/'+n.id+'/file');}catch(e){if(run===editorSequence)root.append(make('p',e.message));return;}
 if(run!==editorSequence)return;
 if(info.file){const f=info.file;root.append(make('strong',f.filename),make('p',Math.ceil(f.bytes/1024)+' Kio · '+f.mime),make('p',f.indexed_chars?f.indexed_chars+' caractères indexés':'Aucun texte indexé.'));
 const download=button('Télécharger le fichier',async()=>{download.disabled=true;try{const d=await api('nodes/'+n.id+'/file-download');const bytes=Uint8Array.from(atob(d.data_base64),c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));const a=make('a');a.href=url;a.download=d.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}catch(e){$('editor-error').textContent=e.message}finally{download.disabled=false;}});root.append(download);
 if(f.analysis?.method){root.append(make('p','Analyse : '+f.analysis.method+' · '+f.analysis.pages_processed+'/'+f.analysis.pages_total+' pages'+(f.analysis.partial?' · résultat partiel':'')+' · texte confirmé, non vérifié.'));}
 if(writable()&&n.status!=='archived'&&(f.mime==='application/pdf'||f.mime.startsWith('image/'))){
  const area=make('div',undefined,'panel'),lang=make('select'),status=make('p'),options=make('label'),ocr=make('input');
  lang.setAttribute('aria-label','Langue OCR');appendOptions(lang,[['fra','Français'],['eng','Anglais'],['fra+eng','Français + anglais']]);
  ocr.type='checkbox';ocr.checked=true;options.append(ocr,document.createTextNode(' OCR des pages sans texte (5 maximum)'));if(f.mime!=='application/pdf')options.hidden=true;
  status.setAttribute('role','status');let controller=null;const cancel=button('Annuler',()=>controller?.abort());cancel.disabled=true;
  const previewArea=make('div');const analyze=button('Analyser le document',async()=>{
   if(editorDirty)return $('editor-error').textContent='Enregistre la fiche avant l’analyse.';
   analyze.disabled=true;cancel.disabled=false;previewArea.replaceChildren();controller=new AbortController();documentController=controller;const current=()=>run===editorSequence;
   try{status.textContent='Chargement local…';const d=await api('nodes/'+n.id+'/file-download');if(!current())return;const bytes=Uint8Array.from(atob(d.data_base64),c=>c.charCodeAt(0));
    const {analyzeDocument}=await import('./document-analysis.mjs');const result=await analyzeDocument(bytes,d.mime,{language:lang.value,ocr:ocr.checked,signal:controller.signal,onProgress:t=>{if(current())status.textContent=t;else controller.abort();}});if(!current())return;
    status.textContent=result.analysis.pages_processed+'/'+result.analysis.pages_total+' pages traitées'+(result.analysis.partial?' · résultat partiel':'')+'. Relis le texte avant de l’indexer.';
    const preview=make('textarea');preview.value=result.text;preview.rows=10;preview.maxLength=100000;preview.setAttribute('aria-label','Texte reconnu à relire');
    const save=button('Confirmer et indexer',async()=>{if(editorDirty)return $('editor-error').textContent='Enregistre la fiche avant l’indexation.';if(!current()||!writable())return;if(!confirm('Enregistrer ce texte dans la recherche ? Le fichier original reste intact.'))return;save.disabled=true;try{await api('nodes/'+n.id+'/file-analysis','POST',{sha256:f.sha256,revision:f.analysis_revision,confirmed:true,text:preview.value,analysis:result.analysis});if(current()){await renderDocument(n,run);await load();}}catch(e){if(current()){status.textContent=e.message;save.disabled=false;}}},'primary');
    previewArea.append(preview,save);
   }catch(e){if(current())status.textContent=e.message;}finally{analyze.disabled=false;cancel.disabled=true;if(documentController===controller)documentController=null;controller=null;}
  },'primary');
  area.append(make('h3','Extraction de texte'),make('p','Traitement sur cet appareil, sans service externe. Jusqu’à 15 pages et 5 pages OCR, 50 000 caractères. Une image animée est traitée sur une seule image.'),lang,options,analyze,cancel,status,previewArea);root.append(area);
 }
 if(f.indexed_chars){const digest=make('div');const show=button('Aperçu intelligent',async()=>{show.disabled=true;try{const d=await api('nodes/'+n.id+'/file-digest');if(run!==editorSequence)return;digest.replaceChildren(make('p','Extraits et mots fréquents (non génératifs).'),...d.excerpts.map(x=>make('p',(x.page?'Page '+x.page+' — ':'')+x.text)),make('p',d.keywords.map(x=>x.term+' ('+x.count+')').join(' · ')));}catch(e){if(run===editorSequence)digest.textContent=e.message;}finally{show.disabled=false;}});root.append(show,digest);}
 if(f.indexed_chars&&n.status!=='archived')renderDocumentReader(root,n,f,run);
 for(const d of info.duplicates)root.append(relatedButton(d.node_id,'Fichier identique : '+d.title));
 }else if(writable()){const input=make('input');input.type='file';input.accept='.pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.md,.csv,.json';input.setAttribute('aria-label','Sélectionner un fichier');const choose=button('Joindre le fichier',async()=>{const f=input.files?.[0];if(!f)return $('editor-error').textContent='Sélectionne un fichier.';if(editorDirty)return $('editor-error').textContent='Enregistre les modifications de la fiche avant de joindre un fichier.';if(f.size>524288||!f.size)return $('editor-error').textContent='Fichier limité à 512 Kio, non vide.';choose.disabled=true;input.disabled=true;try{const bytes=new Uint8Array(await f.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));await api('nodes/'+n.id+'/file','POST',{filename:f.name,data_base64:btoa(binary)});if(run!==editorSequence)return;await renderDocument(n,run);$('editor-error').textContent='';}catch(e){if(run===editorSequence)$('editor-error').textContent=e.message;}finally{choose.disabled=false;input.disabled=false;}},'primary');root.append(make('p','Un fichier par fiche, 512 Kio maximum. Pour une nouvelle version, crée une nouvelle fiche.'),input,choose);}else root.append(make('p','Aucun fichier joint.'));
}
async function renderReview(n,run){
 if(!['knowledge','skill','decision','report'].includes(n.type))return;
 if(n.type==='report'){
  try{const c=await api('report-candidates?id='+encodeURIComponent(n.id));if(run!==editorSequence)return;if(c.candidates.length){const p=make('div',undefined,'panel');p.append(make('h2','Connaissances proposées'),make('p',c.notice));$('memory-suggestions').append(p);for(const x of c.candidates){p.append(make('p',x.text));if(writable()){const b=button('Valider et enregistrer',async()=>{if(editorDirty)return $('editor-error').textContent='Enregistre le rapport avant validation.';if(!confirm('Enregistrer cette proposition comme connaissance non vérifiée ?'))return;const title=prompt('Titre de la connaissance',x.text.slice(0,80));if(!title)return;b.disabled=true;try{const r=await api('report-candidates','POST',{report_id:n.id,revision:c.revision,index:x.index,title,confirmed:true});b.textContent=r.reused?'Déjà enregistrée':'Enregistrée';}catch(e){$('editor-error').textContent=e.message;b.disabled=false}});p.append(b);}}}}
  catch(e){if(run===editorSequence)$('memory-suggestions').append(make('p','Propositions indisponibles : '+e.message));}
 }

 const root=$('memory-suggestions'),section=make('div',undefined,'panel');section.append(make('h2','Qualité et versions'));
 root.append(section);
 try{const data=await api('nodes/'+n.id+'/review');if(run!==editorSequence)return;
 section.append(make('p',data.stale?'À relire : dernière modification il y a plus de 90 jours.':'Pas de signalement d’ancienneté.'));
 if(data.reviewed_at)section.append(make('p','Dernière relecture déclarée : '+displayDate(data.reviewed_at)));
 if(data.archived_into)section.append(relatedButton(data.archived_into,n.status==='archived'?'Consulter la fiche de référence':'Ancien regroupement : consulter la référence'));
 if(writable()&&n.status!=='archived'){const mark=button('Marquer comme relu',async()=>{if(editorDirty)return $('editor-error').textContent='Enregistre tes modifications avant la relecture.';if(!confirm('Confirmer la relecture ? La fiabilité ne change pas.'))return;mark.disabled=true;try{const result=await api('memory-reviewed','POST',{id:n.id,revision:n.revision,confirmed:true});if(run!==editorSequence)return;await openEditor(await api('nodes/'+result.id));}catch(e){if(run===editorSequence){$('editor-error').textContent=e.message;mark.disabled=false;}}});section.append(mark);}
 for(const x of data.duplicates||[]){const pair=make('div',undefined,'panel');pair.append(relatedButton(x.id,'Doublon potentiel : '+x.title),make('p',x.excerpt),make('p','Source : '+(x.source||'non renseignée')+' · fiabilité : '+(x.reliability||'non précisée')));if(writable()&&n.status!=='archived'){const archive=button('Archiver cette fiche au profit du doublon',async()=>{if(editorDirty)return $('editor-error').textContent='Enregistre tes modifications avant le regroupement.';if(!confirm('Archiver cette fiche et garder « '+x.title+' » comme référence ? Tous les contenus et liens restent sur les fiches ; aucun transfert automatique.'))return;archive.disabled=true;try{await api('memory-consolidate','POST',{id:n.id,revision:n.revision,keep_id:x.id,keep_revision:x.revision,confirmed:true});if(run!==editorSequence)return;await openEditor(await api('nodes/'+n.id));await load();}catch(e){if(run===editorSequence){$('editor-error').textContent=e.message;archive.disabled=false;}}});pair.append(archive);}section.append(pair);}
 if(data.partial)section.append(make('p','Comparaison partielle (10 candidats au maximum).'));
 if(data.missing_source)section.append(make('p','Source non renseignée.'));
 if(data.reliability)section.append(make('p','Fiabilité déclarée : '+data.reliability));
 for(const x of data.variants){section.append(relatedButton(x.id,'Variante à vérifier : '+x.title),make('p',x.excerpt),make('p','Source : '+(x.source||'non renseignée')+' · fiabilité : '+(x.reliability||'non précisée')));if(x.number_difference)section.append(make('p','Nombres différents dans les extraits : '+x.number_difference.current.join(', ')+' / '+x.number_difference.candidate.join(', ')+' — comparaison manuelle requise.'));}
 const history=make('details');history.append(make('summary','Versions enregistrées ('+data.versions.length+')'));section.append(history);
 for(const v of data.versions){const row=make('div');const show=button('Version '+v.revision+' · '+displayDate(v.happened_at),async()=>{try{const old=await api('nodes/'+n.id+'/versions/'+v.id);if(run!==editorSequence)return;const snapshot=old.snapshot;details.replaceChildren(make('pre',snapshot.content||'','document-text'));if(writable())details.append(button('Reprendre ce texte dans le brouillon',()=>{if(run!==editorSequence)return;if(editorDirty&&!confirm('Remplacer le texte du brouillon ?'))return;$('content').value=snapshot.content||'';editorDirty=true;preview(false);$('editor-error').textContent='Brouillon repris : enregistre pour créer une nouvelle version.';}));}catch(e){if(run===editorSequence)details.replaceChildren(make('p',e.message));}});const details=make('div');row.append(show,details);history.append(row);}
 }catch(e){if(run===editorSequence)section.append(make('p','Historique indisponible : '+e.message))}
}
async function renderSuggestions(n,run){
 const root=$('memory-suggestions');root.replaceChildren();let data;try{data=await api('nodes/'+n.id+'/suggestions');}catch(e){if(run===editorSequence)root.append(make('p','Suggestions indisponibles : '+e.message));return;}
 if(run!==editorSequence||!data.suggestions.length)return;
 root.append(make('h2','Suggestions de rapprochement'),make('p','Mots du titre ou tags en commun avec la mémoire. Hypothèses à vérifier.'));
 for(const x of data.suggestions){const row=make('div',undefined,'panel');row.append(relatedButton(x.id,x.title+' · '+types[x.type]),make('p',x.excerpt));if(writable())row.append(button('Confirmer le rapprochement',async()=>{if(editorDirty)return $('editor-error').textContent='Enregistre tes modifications avant de créer un lien.';try{await api('relations','POST',{source_id:n.id,target_id:x.id,type:'related_to',justification:'Rapprochement lexical confirmé manuellement',confidence:1});if(run!==editorSequence)return;renderLinks(n,await api('nodes/'+n.id+'/relations'));await renderSuggestions(n,run);await renderReview(n,run);}catch(e){$('editor-error').textContent=e.message}}));root.append(row);}
}
function renderLinks(n,links){const root=$('linked');root.replaceChildren(make('h2','Relations'));if(!links.length)root.append(make('p','Aucune relation.','muted'));
 for(const l of links){const p=make('div',undefined,'panel relation-row'),out=l.source_id===n.id;const target=out?l.target_id:l.source_id;p.append(relatedButton(target,(out?'Vers : ':'Depuis : ')+(out?l.target_title:l.source_title)),make('p',l.type+' · '+(l.status==='suggested'?'Suggestion':'Confirmée')+' · '+l.justification));if(writable()&&l.type!=='belongs_to'){if(l.status==='suggested')p.append(button('Confirmer',()=>setRelation(l.id,'confirmed',n)));p.append(button('Retirer',()=>setRelation(l.id,'rejected',n)));}root.append(p)}
 if(writable()){const form=make('div',undefined,'panel');form.append(make('h3','Ajouter une relation'));const input=make('input');input.placeholder='Rechercher un élément par son titre';input.setAttribute('aria-label','Rechercher un élément');const results=make('div',undefined,'link-results');const kind=make('input');kind.value='related_to';kind.setAttribute('aria-label','Type de relation');const why=make('input');why.placeholder='Justification du lien';why.setAttribute('aria-label','Justification');let target=null;const choose=make('p','Aucun élément sélectionné.');let querySequence=0;
 const find=button('Rechercher',async()=>{const q=input.value.trim();if(!q){results.replaceChildren(make('p','Saisis un titre.'));return;}const r=++querySequence;try{const rows=await api('nodes?'+new URLSearchParams({q,limit:'20'}));if(r!==querySequence||current?.id!==n.id)return;results.replaceChildren();for(const x of rows.filter(x=>x.id!==n.id))results.append(button(x.title+' · '+types[x.type],()=>{target=x.id;choose.textContent='Sélection : '+x.title;results.replaceChildren();}));if(!results.children.length)results.append(make('p','Aucun résultat.'));}catch(e){$('editor-error').textContent=e.message}});
 const add=button('Créer la relation',async()=>{if(editorDirty){$('editor-error').textContent='Enregistre tes modifications avant de créer un lien.';return;}if(!target||!why.value.trim()||!kind.value.trim()){$('editor-error').textContent='Sélectionne un élément et indique le type et la justification.';return;}add.disabled=true;try{await api('relations','POST',{source_id:n.id,target_id:target,type:kind.value.trim(),justification:why.value.trim(),confidence:1});renderLinks(n,await api('nodes/'+n.id+'/relations'));$('editor-error').textContent='';}catch(e){$('editor-error').textContent=e.message;add.disabled=false}},'primary');
 form.append(input,find,results,choose,kind,why,add);root.append(form);}
}
async function setRelation(id,s,n){if(editorDirty){$('editor-error').textContent='Enregistre tes modifications avant de modifier un lien.';return;}try{await api('relations/'+id,'PATCH',{status:s});renderLinks(n,await api('nodes/'+n.id+'/relations'))}catch(e){$('editor-error').textContent=e.message}}
async function restore(n){if(!writable())return status('Accès en lecture seule.');if(confirm('Restaurer « '+n.title+' » ?'))try{await api('nodes/'+n.id+'/restore','POST',{});page=0;await load()}catch(e){status(e.message)}}
function renderBackup(root,security){
 const quota=make('p','Documents : '+(security.document_bytes/1048576).toFixed(2)+' / '+(security.document_limit/1048576)+' Mio (originaux).');root.append(quota,make('p','Clé lecture : '+(security.read_key_configured?'configurée':'non configurée')+' · clé écriture : '+(security.write_key_configured?'configurée':'non configurée')+' · clés configurées '+(security.keys_distinct?'distinctes':'à séparer')+'. Les quotas globaux se consultent sur Cloudflare.'));
 const secret=make('input');secret.type='password';secret.autocomplete='new-password';secret.placeholder='Phrase secrète de sauvegarde (16+ caractères)';secret.setAttribute('aria-label','Phrase secrète de sauvegarde');
 const repeat=make('input');repeat.type='password';repeat.autocomplete='new-password';repeat.placeholder='Confirmer la phrase secrète';repeat.setAttribute('aria-label','Confirmer la phrase secrète');
 const result=make('p','', 'muted');result.setAttribute('role','status');
 const exportBtn=button('Télécharger une sauvegarde chiffrée',async()=>{
  if(secret.value.length<16||secret.value!==repeat.value){result.textContent='Saisis deux fois la même phrase de 16 caractères minimum, différente de ta clé propriétaire.';return;}
  if(secret.value===key){result.textContent='Choisis une phrase différente de la clé propriétaire.';return;}
  exportBtn.disabled=true;const password=secret.value;secret.value='';repeat.value='';
  try{result.textContent='Collecte des données…';const payload=await collectBackup(api,(t,n,total)=>{result.textContent='Collecte : '+t+' '+n+'/'+total;});result.textContent='Vérification et chiffrement local…';
   const sealed=await encryptBackup(payload,password);const url=URL.createObjectURL(new Blob([sealed],{type:'application/octet-stream'}));const a=make('a');a.href=url;a.download='second-brain-'+new Date().toISOString().slice(0,10)+'.sbbackup';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);result.textContent='Fichier préparé. Vérifie sa présence dans Fichiers et conserve la phrase séparément.';
  }catch(e){result.textContent=e.message;}finally{exportBtn.disabled=false;}
 },'primary');
 root.append(make('h3','Copie indépendante chiffrée'),make('p','AES-GCM, phrase secrète distincte. Sans cette phrase, aucune récupération possible. Aucun secret OAuth ni clé n’est exporté.'),secret,repeat,exportBtn,result);
 const file=make('input');file.type='file';file.accept='.sbbackup';file.setAttribute('aria-label','Sélectionner une sauvegarde');
 const pwd=make('input');pwd.type='password';pwd.autocomplete='off';pwd.placeholder='Phrase secrète du fichier';pwd.setAttribute('aria-label','Phrase secrète de vérification');
 const checked=make('p','','muted');checked.setAttribute('role','status');
 const verify=button('Vérifier la sauvegarde',async()=>{const f=file.files?.[0];if(!f||f.size>MAX_BACKUP+50){checked.textContent='Choisis un fichier .sbbackup compatible (50 Mio max).';return;}verify.disabled=true;const password=pwd.value;pwd.value='';try{checked.textContent='Vérification locale…';const payload=await decryptBackup(await f.arrayBuffer(),password);const v=await verifyBackup(payload);checked.textContent='Intégrité vérifiée : '+v.counts.nodes+' éléments, '+v.counts.document_files+' fichiers, '+displayDate(v.exportedAt)+'. Aucune donnée restaurée.';}catch(e){checked.textContent=e.message;}finally{verify.disabled=false;}});
 root.append(make('h3','Vérifier une sauvegarde'),make('p','Le fichier est déchiffré sur cet appareil, jamais envoyé au serveur. Cette vérification n’écrase aucune donnée.'),file,pwd,verify,checked,make('p','Restauration : récupération isolée via le script documenté ou Time Travel Cloudflare avec autorisation. Aucune restauration globale automatique dans cette interface.'));
}

$('login-form').addEventListener('submit',async e=>{
 e.preventDefault();const submit=$('login-submit');if(submit.disabled)return;
 submit.disabled=true;$('login-error').textContent='';key=$('token').value;
 try{const r=await api('session');scope=r.scope;isOwner=r.owner===true;await refreshFolders();$('token').value='';$('login').hidden=true;$('app').hidden=false;$('folder-new').hidden=!writable();const target=new URLSearchParams(globalThis.location?.search||'').get('view');await go(['home','galaxy','projects','tasks','knowledge','documents','skills','reports'].includes(target)?target:'home');}
 catch(e){key='';scope='';isOwner=false;$('login-error').textContent=e.message;}
 finally{submit.disabled=false;}
});
$('catalog-grid').onclick=()=>{catalogMode='catalog';renderItems()};$('catalog-list').onclick=()=>{catalogMode='list';renderItems()};
$('logout').onclick=()=>location.reload();$('menu-btn').onclick=()=>setSidebar($('menu-btn').getAttribute('aria-expanded')!=='true');
// The header can wrap with large text or a narrow iPhone. Measure its actual edge.
if(typeof ResizeObserver==='function'){const menuObserver=new ResizeObserver(sizeSidebar);menuObserver.observe($('app-header'));}
globalThis.addEventListener?.('resize',sizeSidebar);
$('node-new').onclick=()=>openEditor(null,view.startsWith('project:')?{type:projectType||'task',project_id:view.slice(8)}:{});$('close').onclick=closeEditor;
$('dialog').addEventListener('cancel',e=>{e.preventDefault();closeEditor()});$('editor').addEventListener('input',e=>{if(e.target.closest('#linked')||e.target.closest('#document-file')||e.target.closest('#memory-suggestions'))return;editorDirty=true});
$('type').onchange=()=>{updateType();if(!current){$('metadata').value=JSON.stringify(optionsMeta($('type').value),null,2);renderFields(readMeta())}};
$('state').onchange=()=>{if($('type').value==='project')$('folder').value=statusFolder($('folder').value,$('state').value)};
for(const id of ['start','end'])$(id).onchange=()=>syncDateChoice(id);
$('preview-toggle').onclick=()=>preview($('markdown-preview').hidden);
$('apply-json').onclick=()=>{try{if([...structured.values()].some(x=>x.dirty)&&!confirm('Remplacer les champs structurés par le JSON saisi ?'))return;renderFields(readMeta());editorDirty=true;$('editor-error').textContent=''}catch(e){$('editor-error').textContent=e.message}};
for(const [label,prefix,suffix] of [['Titre','## ',''],['Gras','**','**'],['Italique','*','*'],['Liste','- ',''],['Code','`','`']])$('markdown-tools').append(button(label,()=>format(prefix,suffix),'pill'));
$('filter-toggle').onclick=()=>{const open=$('toolbar-wrap').classList.toggle('filters-open');$('filter-toggle').setAttribute('aria-expanded',String(open))};$('search-btn').onclick=()=>{searching=true;page=0;void load()};$('search').addEventListener('keydown',e=>{if(e.key==='Enter')$('search-btn').click()});for(const id of ['type-filter','state-filter','search-mode'])$(id).onchange=()=>$('search-btn').click();$('tag-filter').addEventListener('keydown',e=>{if(e.key==='Enter')$('search-btn').click()});$('more').onclick=()=>{if(!busy)void load(true)};
$('folder-new').onclick=async()=>{const name=prompt('Nom du dossier');if(!name)return;try{const parent=folders.some(f=>f.id===view)?view:null;const f=await api('folders','POST',{name,parent_id:parent});await refreshFolders();await go(f.id)}catch(e){status(e.message)}};
$('editor').addEventListener('submit',async e=>{e.preventDefault();if(!writable()||$('save').disabled)return;try{$('save').disabled=true;const m=mergedMeta();if($('type').value==='appointment'){m.start=resolveDate('start');m.end=resolveDate('end');}const data={type:$('type').value,folder_id:$('folder').value,title:$('title').value,status:$('state').value,importance:Number($('importance').value),tags:$('tags').value.split(',').map(x=>x.trim()).filter(Boolean),project_id:$('project').value||null,external_id:$('external').value||null,content:$('content').value,metadata:m,favorite:$('favorite').checked,...(current?{revision:current.revision}:{})};const saved=await api('nodes'+(current?'/'+current.id:''),current?'PATCH':'POST',data);editorDirty=false;editorSequence++;$('dialog').close();await load();status('Enregistré : '+saved.title)}catch(e){$('editor-error').textContent=e.message}finally{$('save').disabled=false}});
$('trash-node').onclick=async()=>{if(current&&confirm('Placer cet élément dans la corbeille ?'))try{await api('nodes/'+current.id,'DELETE');$('dialog').close();await go(view)}catch(e){$('editor-error').textContent=e.message}};
$('import-file').onchange=async()=>{const f=$('import-file').files[0];if(!f)return;if(f.size>100000){$('editor-error').textContent='Fichier limité à 100 Ko.';return}$('content').value=await f.text();editorDirty=true;if(!$('title').value)$('title').value=f.name};
appendOptions($('type'),Object.entries(types));appendOptions($('type-filter'),[['','Tous les types'],...Object.entries(types)]);

appendOptions($('state-filter'),[['','Tous les statuts'],...Object.entries(statuses)]);

