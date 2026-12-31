import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../src/worker.mjs';
// Minimal DOM harness exercising the actual module with actual in-memory worker.
// Not a rendering engine or Safari compatibility test.
class E{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.handlers={};this.style={setProperty:(k,v)=>this.style[k]=v};this.value='';this.textContent='';this.hidden=false;this.disabled=false;this.open=false;this.attrs={};this._classes=new Set();this.classList={toggle:(s,v)=>{const a=v??!this._classes.has(s);a?this._classes.add(s):this._classes.delete(s);return a},remove:s=>this._classes.delete(s)};}
 append(...nodes){this.children.push(...nodes)} prepend(...nodes){this.children.unshift(...nodes)} replaceChildren(...nodes){this.children=nodes}
 addEventListener(name,fn){this.handlers[name]=fn} setAttribute(k,v){this.attrs[k]=v} getAttribute(k){return this.attrs[k]??null} showModal(){this.open=true} close(){this.open=false}
 querySelectorAll(){return []} focus(){} closest(){return null} click(){}
 async fire(name){return (this.handlers[name]||this['on'+name])?.({preventDefault(){},target:this,key:''});}
}
function find(root,text){if(root.textContent===text)return root;for(const c of root.children||[]){const e=find(c,text);if(e)return e}}
function contains(root,text){if(root.textContent?.includes(text))return true;return root.children?.some(c=>contains(c,text))}
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,5));}throw Error('UI did not update')}
test('V0.5 client : connexion, accueil, fiche projet, tâches, formulaire, aperçu et calendrier via Worker local',async()=>{
 const sql=new DatabaseSync(':memory:');for(const name of ['0001_init.sql','0003_automations.sql','0004_documents.sql','0005_backup.sql','0008_memory_usage.sql','0009_mission_usage.sql','0010_daily_digest.sql','0011_memory_evolution.sql','0012_token_optimizer.sql','0013_document_analysis.sql','0014_push.sql','0015_widget.sql'])sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
 const env={OWNER_TOKEN:'x'.repeat(48),DB:{prepare(q){return{bind(...p){const s=sql.prepare(q);return{async all(){return {results:s.all(...p)}},async first(){return s.get(...p)||null},async run(){return {meta:{changes:Number(s.run(...p).changes)}}}}}}}},ASSETS:{fetch:async()=>new Response('shell')}};
 const actualFetch=async(path,opt={})=>worker.fetch(new Request('https://local.test'+path,{...opt,headers:{Authorization:'Bearer '+env.OWNER_TOKEN,...opt.headers}}),env);
 async function create(n){const r=await actualFetch('/api/nodes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(n)});assert.equal(r.status,201);return r.json();}
 const p=await create({type:'project',title:'Fixture projet'});
 const task=await create({type:'task',title:'Fixture tâche',project_id:p.id,status:'planned'});
 const proof=await create({type:'report',title:'Fixture preuve',project_id:p.id,content:'Résultat local'});
 const knowledge=await create({type:'knowledge',title:'Fixture connaissance',content:'ancien texte'});
 await actualFetch('/api/nodes/'+knowledge.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:1,content:'nouveau texte'})});
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const ids=Object.fromEntries([...html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g)].map(m=>[m[2],new E(m[1])]));
 const originals={document:globalThis.document,fetch:globalThis.fetch,confirm:globalThis.confirm,prompt:globalThis.prompt};
 globalThis.document={getElementById:id=>ids[id],createElement:t=>new E(t),createTextNode:text=>Object.assign(new E('#text'),{textContent:text})};
 globalThis.fetch=actualFetch;globalThis.confirm=()=>true;
 try{
 await import('../public/app.mjs');
 let sessionCalls=0,staleAborted=false;
 const fetchTracked=async(path,opt={})=>{
  if(path==='/api/session')sessionCalls++;
  if(path.startsWith('/api/nodes?')&&new URLSearchParams(path.split('?')[1]).get('q')==='test-annulation'){
   return new Promise((resolve,reject)=>opt.signal.addEventListener('abort',()=>{staleAborted=true;reject(new DOMException('Aborted','AbortError'));},{once:true}));
  }
  return actualFetch(path,opt);
 };
 globalThis.fetch=fetchTracked;
 sql.exec("INSERT INTO memory_evolution(day,recorded_at,node_count,confirmed_count,suggested_count,counts,partial) VALUES ('2026-12-01','2026-12-01T01:00Z',0,0,0,'{}',0),('2026-12-03','2026-12-03T01:00Z',4,0,0,'{}',1)");
 ids.token.value=env.OWNER_TOKEN;
 await Promise.all([ids['login-form'].fire('submit'),ids['login-form'].fire('submit')]);
 assert.equal(sessionCalls,1);
 await until(()=>contains(ids.dashboard,'≥4'));
 const graph=ids.dashboard.children.find(e=>e.className==='insights');
 const bars=graph.children[0].children.at(-1).children;
 assert.deepEqual(bars.map(e=>e.children[0].textContent),['01/12','03/12']);
 assert.deepEqual(bars.map(e=>e.style['--level']),['0%','100%']);
 assert.equal(graph.children[2].children[1].children[0].children[0].children[0].textContent,'4');
 const metrics=ids.dashboard.children[1];assert.equal(metrics.className,'stats command-metrics');assert.equal(metrics.children.length,6);assert.equal(metrics.children[0].children[1].textContent,'4');
 const hero=ids.dashboard.children[0];assert.equal(hero.className,'galaxy-panel observatory-scene');
 await until(()=>contains(hero,'4 fiche(s)'));
 assert.ok(find(hero,'✳ Galaxy 3D'));assert.ok(find(hero,'⌘ Neural'));assert.ok(find(hero,'Explorer la galaxie ↗'));
 assert.ok(contains(hero,'Rendu graphique indisponible'));assert.ok(contains(hero,'Fixture projet'));
 assert.ok(contains(graph.children[1],'Dernières fiches'));await until(()=>contains(graph.children[1],'Fixture projet'));
 const legend=graph.children[2].children[1].children[1];
 const {COLORS}=await import('../public/galaxy.mjs');
 assert.ok(legend.children.some(e=>e.children[1].textContent==='Projet'&&e.children[0].style.background===COLORS.project));
 assert.ok(contains(ids.nav,'Documents'));
 ids['app-header'].getBoundingClientRect=()=>({bottom:82.2});await ids['menu-btn'].fire('click');assert.equal(ids['menu-btn'].attrs['aria-expanded'],'true');assert.ok(ids.sidebar._classes.has('open'));assert.equal(ids.sidebar.style['--sidebar-top'],'83px');await ids['menu-btn'].fire('click');assert.equal(ids['menu-btn'].attrs['aria-expanded'],'false');assert.ok(!ids.sidebar._classes.has('open'));await ids['menu-btn'].fire('click');assert.equal(ids.app.hidden,false);assert.equal(ids['page-title'].textContent,'Observatoire');assert.ok(contains(ids.dashboard,'Fixture projet'));assert.ok(contains(ids.dashboard,'Consommation MCP'));assert.ok(contains(ids.dashboard,'Cette semaine'));assert.ok(contains(ids.dashboard,'≈ 0'));
 const card=ids.dashboard.children.flatMap(x=>x.children).flatMap(x=>x.children).find(e=>e.tagName==='BUTTON'&&contains(e,'Fixture projet'));
 assert.ok(card);await card.fire('click');await until(()=>contains(ids.items,'Fixture tâche'));
 assert.ok(!ids.sidebar._classes.has('open'));assert.equal(ids['menu-btn'].attrs['aria-expanded'],'false');assert.equal(ids['page-title'].textContent,'Fixture projet');assert.ok(contains(ids.dashboard,'0 %'));
 const check=ids.items.children[0].children[0];await check.fire('click');await until(()=>contains(ids.dashboard,'100 %'));
 const t=await (await actualFetch('/api/nodes/'+task.id)).json();assert.equal(t.status,'done');
 await ids['node-new'].fire('click');await until(()=>!ids.save.disabled);
 assert.equal(ids.type.value,'task');assert.equal(ids.project.value,p.id);ids.title.value='Fixture nouvelle tâche';ids.content.value='**texte** <script>';await ids['preview-toggle'].fire('click');
 assert.ok(contains(ids['markdown-preview'],'<script>'));assert.ok(contains(ids['markdown-preview'],'texte'));
 await ids.editor.fire('submit');await until(()=>contains(ids.items,'Fixture nouvelle tâche'));assert.ok(contains(ids.dashboard,'50 %'));
 const releasePanel=ids.dashboard.children.find(e=>contains(e,'Versions et feuille de route'));assert.ok(releasePanel);
 const versionForm=releasePanel.children.find(e=>contains(e,'＋ Planifier une version'));assert.ok(versionForm);
 const versionInput=versionForm.children.find(e=>e.textContent==='Version').children[0],nameInput=versionForm.children.find(e=>e.textContent==='Intitulé').children[0];versionInput.value='0.17';nameInput.value='Fixture version';
 await find(versionForm,'Créer la version').fire('click');await until(()=>contains(ids.dashboard,'V0.17 — Fixture version'));
 const rv=await (await actualFetch('/api/releases?project_id='+p.id)).json();assert.equal(rv.versions[0].percent,0);assert.equal(rv.counts.total,1);
 const releaseCard=ids.dashboard.children.flatMap(e=>e.children).flatMap(e=>e.children).find(e=>contains(e,'V0.17 — Fixture version')&&contains(e,'Valider cette étape'));assert.ok(releaseCard);
 const stageRow=releaseCard.children.find(e=>contains(e,'Valider cette étape'));const stageForm=stageRow.children.find(e=>contains(e,'Confirmer la validation'));
 stageForm.children.find(e=>e.textContent==='Rapport du projet').children[0].value=proof.id;
 stageForm.children.find(e=>e.textContent==='Justification').children[0].value='Résultat local constaté';
 await find(stageForm,'Confirmer la validation').fire('click');await until(()=>contains(ids.dashboard,'33 %'));
 assert.equal((await (await actualFetch('/api/releases?project_id='+p.id)).json()).versions[0].percent,33);
 const historyButton=find(ids.dashboard,'Historique de la progression globale');assert.ok(historyButton);await historyButton.fire('click');assert.ok(contains(ids.dashboard,'15 dernières révisions'));
 const cal=find(ids.nav,'◷  Calendrier');assert.ok(cal);await cal.fire('click');assert.ok(contains(ids['view-tools'],'Rendez-vous du mois'));assert.equal(ids['page-title'].textContent,'Calendrier');
 ids.search.value='test-annulation';await ids['search-btn'].fire('click');
 const docs=find(ids.nav,'▰  Documents');assert.ok(docs);await docs.fire('click');
 assert.equal(staleAborted,true);
 assert.equal(ids['status'].textContent.includes('Aborted'),false);
 await ids['node-new'].fire('click');await until(()=>!ids.save.disabled);assert.equal(ids.type.value,'document');
 ids.title.value='Fixture document';await ids.editor.fire('submit');await until(()=>contains(ids.items,'Fixture document'));
 await ids.items.children[0].fire('click');await until(()=>!ids.save.disabled);
 const fileInput=ids['document-file'].children.find(e=>e.tagName==='INPUT');assert.ok(fileInput);
 fileInput.files=[{name:'fixture.txt',size:10,arrayBuffer:async()=>new TextEncoder().encode('Écologie unique').buffer}];
 await find(ids['document-file'],'Joindre le fichier').fire('click');await until(()=>contains(ids['document-file'],'fixture.txt'));
 assert.ok(contains(ids['document-file'],'caractères indexés'));
 await find(ids['document-file'],'Lire le texte indexé').fire('click');await until(()=>contains(ids['document-file'],'Écologie unique'));
 const reader=find(ids['document-file'],'Lecteur documentaire');assert.ok(reader);
 function byLabel(root,label){if(root.getAttribute?.('aria-label')===label)return root;for(const c of root.children||[]){const e=byLabel(c,label);if(e)return e}}
 const ownSearch=byLabel(ids['document-file'],'Rechercher dans ce document');ownSearch.value='ecologie';const ownMatch=byLabel(ids['document-file'],'Mode de recherche');ownMatch.value='words';await find(ids['document-file'],'Chercher dans ce document').fire('click');assert.ok(find(ids['document-file'],'Lire ce passage'));
 await find(ids['document-file'],'Lire ce passage').fire('click');assert.ok(contains(ids['document-file'],'Écologie unique'));

 await ids.close.fire('click');await docs.fire('click');const docSearch=byLabel(ids.dashboard,'Rechercher dans les documents');docSearch.value='ecologie';byLabel(ids.dashboard,'Format du document').value='all';byLabel(ids.dashboard,'Mode de recherche').value='words';await find(ids.dashboard,'Rechercher dans les fichiers').fire('click');assert.ok(find(ids.dashboard,'Ouvrir la fiche et le lecteur'));
 const research=find(ids.nav,'⌕  Recherche assistée');assert.ok(research);
 const second=await create({type:'document',title:'Deuxième source locale'});
 await actualFetch('/api/nodes/'+second.id+'/file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:'comparaison.txt',data_base64:Buffer.from('Ecologie locale').toString('base64')})});
 await research.fire('click');byLabel(ids.dashboard,'Question de recherche').value='ecologie';await find(ids.dashboard,'Rechercher les sources').fire('click');
 assert.ok(contains(ids.dashboard,'Écologie unique'));assert.ok(contains(ids.dashboard,'Deuxième source locale'));
 const picks=[];function collectPicks(root){if(root.textContent==='Sélectionner pour comparer')picks.push(root);for(const c of root.children||[])collectPicks(c);}collectPicks(ids.dashboard);assert.equal(picks.length,2);
 for(const b of picks)await b.fire('click');await find(ids.dashboard,'Comparer les documents').fire('click');assert.ok(contains(ids.dashboard,'Comparaison des extraits'));assert.ok(contains(ids.dashboard,'Passage trouvé'));
 ids.search.value='ecologie';await ids['search-btn'].fire('click');await until(()=>contains(ids.items,'Fixture document'));
 const missions=find(ids.nav,'◉  Missions');assert.ok(missions);await missions.fire('click');await until(()=>contains(ids.dashboard,'Créer la mission'));assert.ok(contains(ids.dashboard,'Suivi des missions'));assert.ok(contains(ids.dashboard,'MCP par catégorie de mission'));
 const galaxy=find(ids.nav,'✦  Galaxie');assert.ok(galaxy);await galaxy.fire('click');await until(()=>contains(ids.dashboard,'Fiches de la galaxie'));assert.ok(contains(ids.dashboard,'Fixture projet'));assert.ok(contains(ids.dashboard,'Rendu graphique indisponible'));await until(()=>contains(ids.dashboard,'Historique de la galaxie'));const intelligence=find(ids.nav,'◎  Intelligence');await intelligence.fire('click');await until(()=>contains(ids.dashboard,'Bilan quotidien automatique'));assert.ok(contains(ids.dashboard,'Mémoire autonome'));assert.ok(contains(ids.dashboard,'Évolution de la mémoire'));assert.ok(contains(ids.dashboard,'Source non renseignée'));
 const pilot=find(ids.nav,'◉  Pilotage');assert.ok(pilot);await pilot.fire('click');await until(()=>contains(ids.dashboard,'Briefing du jour')&&contains(ids.dashboard,'Projets et couverture mémoire'));assert.equal(ids['page-title'].textContent,'Centre de pilotage');assert.ok(contains(ids.dashboard,'Fixture projet'));assert.ok(contains(ids.dashboard,'Sans lien actif'));const horizon=byLabel(ids.dashboard,'Horizon du pilotage');horizon.value='30';await horizon.fire('change');assert.ok(contains(ids.dashboard,'30 jour(s) glissant(s)'));await find(ids.dashboard,'Préparer cette mission').fire('click');await until(()=>contains(ids.dashboard,'Créer la mission'));const missionForm=ids.dashboard.children.find(e=>contains(e,'Créer la mission')).children.find(e=>e.className==='mission-form');assert.ok(missionForm.children.find(x=>x.textContent==='Titre').children[0].value.includes('Fixture projet'));
 const wf=find(ids.nav,'↪  Workflows');await wf.fire('click');await until(()=>contains(ids.dashboard,'Créer un modèle'));
 const workflowField=name=>find(ids.dashboard,name).children[0];
 workflowField('Nom du workflow').value='Fixture workflow';workflowField('Nom de l’étape').value='Fixture manuelle';workflowField('Type d’étape').value='manual';workflowField('Condition').value='always';
 await find(ids.dashboard,'Enregistrer le modèle').fire('click');await until(()=>contains(ids.dashboard,'Lancer le workflow'));
 workflowField('Projet').value=p.id;await find(ids.dashboard,'Lancer le workflow').fire('click');
 await until(()=>contains(ids.dashboard,'Terminer cette étape'));workflowField('Résultat ou motif').value='Résultat fixture UI';await find(ids.dashboard,'Terminer cette étape').fire('click');
 await until(()=>contains(ids.dashboard,'Terminée')&&contains(ids.dashboard,'Résultat fixture UI'));assert.ok(contains(ids.dashboard,'Historique'));
 const agentsNav=find(ids.nav,'◉  Agents');await agentsNav.fire('click');await until(()=>contains(ids.dashboard,'Créer un profil agent'));
 workflowField('Nom de l’agent').value='Fixture agent';workflowField('Rôle').value='Coordonner';workflowField('Recherche').checked=true;
 await find(ids.dashboard,'Enregistrer le profil').fire('click');await until(()=>contains(ids.dashboard,'Budget par défaut :'));
 const agentMission=await (await actualFetch('/api/missions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({request_id:'agent-ui',project_id:p.id,title:'UI agent mission',objective:'Test',kind:'research'})})).json();
 await agentsNav.fire('click');await until(()=>contains(ids.dashboard,'Attribuer une mission'));workflowField('Mission').value=agentMission.node.id;
 await find(ids.dashboard,'Rechercher les agents compatibles').fire('click');await until(()=>contains(ids.dashboard,'1 profil(s) compatible(s)'));
 const profile=(await (await actualFetch('/api/agents')).json()).profiles[0];workflowField('Agent compatible').value=profile.id;
 await find(ids.dashboard,'Attribuer la mission').fire('click');await until(()=>contains(ids.dashboard,'Démarrer la mission'));workflowField('Motif de l’intervention').value='Lancer fixture';await find(ids.dashboard,'Démarrer la mission').fire('click');await until(()=>contains(ids.dashboard,'Soumettre le résultat'));assert.ok(contains(ids.dashboard,'Historique des interventions'));
 const settings=find(ids.nav,'▰  Paramètres');assert.ok(settings);await settings.fire('click');await until(()=>contains(ids.dashboard,'Télécharger une sauvegarde chiffrée'));
 assert.ok(contains(ids.dashboard,'Depuis le début'));assert.ok(contains(ids.dashboard,'Optimisation des tokens'));
 const optimizer=ids.dashboard.children.find(e=>contains(e,'Optimisation des tokens'));
 const modeGroup=optimizer.children.find(e=>e.className==='token-modes');assert.ok(modeGroup);
 assert.equal(modeGroup.children[0].attrs['aria-pressed'],'true');await modeGroup.children[1].fire('click');
 assert.equal(modeGroup.children[1].attrs['aria-pressed'],'true');assert.equal((await (await actualFetch('/api/token-optimizer')).json()).mode,'intelligent');
 const panel=ids.dashboard.children.find(e=>contains(e,'Télécharger une sauvegarde chiffrée'));assert.ok(panel);
 const passwords=panel.children.filter(e=>e.type==='password');assert.equal(passwords.length,3);
 passwords[0].value=passwords[1].value='phrase secrète locale de test';
 let saved;const createUrl=URL.createObjectURL, revoke=URL.revokeObjectURL, timer=globalThis.setTimeout;
 URL.createObjectURL=b=>{saved=b;return 'blob:local-test';};URL.revokeObjectURL=()=>{};globalThis.setTimeout=(fn,ms,...a)=>ms===30000?0:timer(fn,ms,...a);
 try{await find(panel,'Télécharger une sauvegarde chiffrée').fire('click');assert.ok(saved);assert.equal(passwords[0].value,'');const input=panel.children.find(e=>e.type==='file');input.files=[saved];passwords[2].value='phrase secrète locale de test';await find(panel,'Vérifier la sauvegarde').fire('click');assert.ok(contains(panel,'Intégrité vérifiée'));}finally{URL.createObjectURL=createUrl;URL.revokeObjectURL=revoke;globalThis.setTimeout=timer;}
 const know=find(ids.nav,'▰  Connaissances');assert.ok(know);await know.fire('click');await until(()=>contains(ids.items,'Fixture connaissance'));
 assert.equal(ids.items.attrs['data-presentation'],'catalog');assert.equal(ids['catalog-switch'].hidden,false);
 assert.ok(ids.items.children.some(e=>e.className==='item catalog-card'&&contains(e,'Fixture connaissance')));
 assert.ok(contains(ids.items,'nouveau texte'));
 await ids['catalog-list'].fire('click');assert.equal(ids.items.attrs['data-presentation'],'list');assert.equal(ids['catalog-list'].attrs['aria-pressed'],'true');
 await ids['catalog-grid'].fire('click');assert.equal(ids.items.attrs['data-presentation'],'catalog');
 const twin=await create({type:'knowledge',title:'Fixture connaissance',content:'nouveau texte'});
 const item=ids.items.children.find(e=>contains(e,'Fixture connaissance'));await item.fire('click');await until(()=>contains(ids['memory-suggestions'],'Qualité et versions')&&!ids.save.disabled);
 const findVersion=root=>root.textContent?.startsWith('Version 1 ·')?root:(root.children||[]).map(findVersion).find(Boolean);
 const mark=find(ids['memory-suggestions'],'Marquer comme relu');assert.ok(mark);await mark.fire('click');await until(()=>contains(ids['memory-suggestions'],'Dernière relecture déclarée')&&!ids.save.disabled);
 const arc=find(ids['memory-suggestions'],'Archiver cette fiche au profit du doublon');assert.ok(arc);await arc.fire('click');await until(()=>contains(ids['memory-suggestions'],'Consulter la fiche de référence')&&!ids.save.disabled);
 assert.equal((await (await actualFetch('/api/nodes/'+knowledge.id)).json()).status,'archived');
 assert.equal((await (await actualFetch('/api/nodes/'+twin.id)).json()).status,'active');
 const previous=findVersion(ids['memory-suggestions']);assert.ok(previous);await previous.fire('click');await until(()=>contains(ids['memory-suggestions'],'ancien texte'));
 await find(ids['memory-suggestions'],'Reprendre ce texte dans le brouillon').fire('click');assert.equal(ids.content.value,'ancien texte');assert.equal((await (await actualFetch('/api/nodes/'+knowledge.id)).json()).content,'nouveau texte');
 globalThis.prompt=()=> 'Connaissances locales';
 await find(ids.dashboard,'Renommer le dossier').fire('click');
 await until(()=>ids['page-title'].textContent==='Connaissances locales');
 assert.equal((await (await actualFetch('/api/folders')).json()).find(f=>f.id==='knowledge').name,'Connaissances locales');
 }finally{Object.assign(globalThis,originals);sql.close();}
});

