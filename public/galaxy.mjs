import {easeMorph,cameraAt} from './galaxy-motion.mjs?v=2-motion';
import {STUDIO_MODES,CYCLE_MODES,studioPositions,focusGraph,dateRange,blendPositions} from './galaxy-layouts.mjs?v=2-motion';
import {neuralLayout,neuralPoint} from './neural-layout.mjs';
import {buildGeometry,createWebGLRenderer,renderSize} from './galaxy-webgl.mjs?v=2-motion';
// Three spatial coordinates, perspective camera, Canvas renderer (no external library).
export const COLORS={project:'#bb9bff',knowledge:'#83e5e3',skill:'#f3be8c',appointment:'#f8d260',document:'#88b3ff',goal:'#a5e5ad',task:'#69e6ab',decision:'#c49bf5',report:'#eb9ed2',note:'#bec7d0'};
export const LABELS={project:'Projets',knowledge:'Connaissances',skill:'Skills',appointment:'Rendez-vous',document:'Documents',goal:'Objectifs',task:'Tâches',decision:'Décisions',report:'Rapports',note:'Notes'};
export function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
export function coordinates(n){
 const id=n.id,base=n.project_id||id,arm=Math.floor(hash(base+'arm')*4),radius=.13+.87*Math.sqrt(hash(base+'radius')),angle=arm*Math.PI/2+radius*3.1+(hash(base+'angle')-.5)*.8;
 const spread=n.project_id ? .18:0,phi=hash(id+'phi')*Math.PI*2,r=spread*Math.sqrt(hash(id+'spread'));
 return {x:Math.cos(angle)*radius+Math.cos(phi)*r,y:(hash(base+'y')-.5)*(.22+.22*radius)+(hash(id+'height')-.5)*spread,z:Math.sin(angle)*radius+Math.sin(phi)*r};
}
export function projectPoint(p,c,w,h){
 const t=c.target||{x:0,y:0,z:0};p={x:p.x-t.x,y:p.y-t.y,z:p.z-t.z};
 const co=Math.cos(c.yaw),si=Math.sin(c.yaw),ct=Math.cos(c.pitch),st=Math.sin(c.pitch);
 const x=p.x*co-p.z*si,z=p.x*si+p.z*co,yy=p.y*ct-z*st,zz=p.y*st+z*ct;
 const depth=c.flat?3:Math.max(.25,3+zz),scale=Math.min(w,h)*.98*c.zoom/depth;
 return {x:w/2+x*scale,y:h/2+yy*scale,depth,scale};
}
// Time-based inertial hand-off; bounded so a slow frame cannot cause a jump.
export function orbitStep(camera,velocity,elapsed){
 const dt=Math.max(0,Math.min(50,elapsed)),decay=Math.exp(-dt/145);
 camera.yaw+=velocity.x*145*(1-decay);
 if(!camera.flat)camera.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,camera.pitch+velocity.y*145*(1-decay)));
 return {x:velocity.x*decay,y:velocity.y*decay};
}
export async function collectGalaxy(request,{maxNodes=3000,maxEdges=6000}={}){
 let revision=null,partial=false;
 async function collect(kind,cap){let cursor='',rows=[];while(rows.length<cap){
  const limit=Math.min(300,cap-rows.length),p=await request('galaxy?'+new URLSearchParams({kind,limit:String(limit),after:cursor,...(revision?{revision}:{})}));
  if(p.kind!==kind||!Array.isArray(p.rows)||p.rows.length>limit||typeof p.revision!=='string'||(revision&&p.revision!==revision))throw Error('Page galaxie incohérente');
  revision=p.revision;rows.push(...p.rows);if(!p.next)return rows;if(p.next===cursor||!p.rows.length)throw Error('Curseur galaxie invalide');cursor=p.next;
 }partial=true;return rows;}
 const nodes=await collect('nodes',maxNodes),raw=await collect('edges',maxEdges),ids=new Set(nodes.map(n=>n.id));
 const edges=raw.filter(e=>ids.has(e.source_id)&&ids.has(e.target_id));
 return {nodes,edges,partial:partial||edges.length!==raw.length,revision};
}
const parisFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
export function creationDay(value){const d=new Date(value);if(value==null||value===''||!Number.isFinite(d.getTime()))return '';const p=Object.fromEntries(parisFormatter.formatToParts(d).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
export function visibleGraph(data,{type='',query='',suggestions=false,until='',since=''}={}){
 const unique=new Map();
 for(const n of data.nodes)if(n.id&&!unique.has(n.id))unique.set(n.id,n);
 const q=query.trim().toLocaleLowerCase('fr'),nodes=[...unique.values()].filter(n=>(!type||n.type===type)&&(!q||n.title.toLocaleLowerCase('fr').includes(q))&&(!until||creationDay(n.created_at)&&creationDay(n.created_at)<=until)&&(!since||creationDay(n.created_at)>=since)),ids=new Set(nodes.map(n=>n.id));
 return {nodes,edges:data.edges.filter(e=>ids.has(e.source_id)&&ids.has(e.target_id)&&(e.status==='confirmed'||suggestions&&e.status==='suggested'))};
}
// Work only on the already filtered, permission-scoped graph.
export function memoryTimeline(graph){
 const byId=new Map(),totals=new Map();
 for(const node of graph.nodes){
  const day=creationDay(node.created_at);
  if(!day)continue;
  byId.set(node.id,day);
  totals.set(day,(totals.get(day)||0)+1);
 }
 const days=[...totals.keys()].sort();
 return {days,unknown:graph.nodes.length-byId.size,at(index){
  const day=days[index];
  if(!day)return graph;
  const nodes=graph.nodes.filter(n=>byId.has(n.id)&&byId.get(n.id)<=day);
  const ids=new Set(nodes.map(n=>n.id));
  const edges=graph.edges.filter(e=>ids.has(e.source_id)&&ids.has(e.target_id));
  return {nodes,edges};
 },count:index=>totals.get(days[index])||0};
}
// Shortest undirected path of confirmed relations in the loaded graph.
export function memoryPath(graph,from,to){
 const nodes=new Map(graph.nodes.map(n=>[n.id,n]));
 if(!nodes.has(from)||!nodes.has(to)||from===to)return null;
 const adj=new Map([...nodes.keys()].map(id=>[id,[]]));
 for(const e of graph.edges){
  if(e.status!=='confirmed'||!nodes.has(e.source_id)||!nodes.has(e.target_id))continue;
  adj.get(e.source_id).push([e.target_id,e]);adj.get(e.target_id).push([e.source_id,e]);
 }
 const queue=[from],seen=new Map([[from,null]]);
 for(let i=0;i<queue.length&&!seen.has(to);i++){
  for(const [id,edge] of adj.get(queue[i])){
   if(seen.has(id))continue;
   seen.set(id,{previous:queue[i],edge});queue.push(id);
  }
 }
 if(!seen.has(to))return null;
 const pathNodes=[nodes.get(to)],edges=[];
 for(let id=to;id!==from;){const step=seen.get(id);edges.push(step.edge);id=step.previous;pathNodes.push(nodes.get(id));}
 return {nodes:pathNodes.reverse(),edges:edges.reverse()};
}
export function mountGalaxy(root,data,open,{newIds=[],initialView='neural',studio=false,compact=false}={}){
 if(studio)root.className+=' studio-renderer';
 const doc=root.ownerDocument||document,win=doc.defaultView||globalThis;
 const el=(tag,text,cls)=>{const a=doc.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;};
 const btn=(text,fn)=>{const b=el('button',text,'secondary');b.type='button';b.addEventListener('click',fn);return b;};
 const tools=el('div',undefined,'galaxy-controls'),canvas=el('canvas',undefined,'galaxy-canvas'),detail=el('div',undefined,'galaxy-detail'),list=el('div',undefined,'galaxy-list'),counts=el('p',undefined,'galaxy-count'),legend=el('div',undefined,'galaxy-legend');
 const select=el('select');select.setAttribute('aria-label','Type de mémoire');for(const [v,label] of [['','Toutes les mémoires'],...Object.entries(LABELS)]){const o=el('option',label);o.value=v;select.append(o);}
 const search=el('input');search.type='search';search.placeholder='Filtrer par titre';search.setAttribute('aria-label','Filtrer les étoiles');
 const timeFilter=el('select');timeFilter.setAttribute('aria-label','Période de création');for(const [v,label] of [['','Toutes les dates'],['7','7 derniers jours'],['30','30 derniers jours'],['cutoff','Jusqu’à une date']]){const o=el('option',label);o.value=v;timeFilter.append(o);}
 const cutoff=el('input');cutoff.type='date';cutoff.setAttribute('aria-label','Date limite de création (Paris)');cutoff.max=creationDay(new Date());cutoff.value=cutoff.max;cutoff.hidden=true;
 const timeNote=el('p','Filtre des fiches encore présentes selon leur date de création (Paris). Les liens sont ceux d’aujourd’hui, pas une reconstruction du passé.','galaxy-mode');
 let choice=initialView==='3d'?'galaxy':STUDIO_MODES.some(m=>m[0]===initialView)?initialView:'neural',projection=choice==='cinematic'?'galaxy':choice,phase=0,cycleSince=0;
 const camera={yaw:.22,pitch:projection==='neural'?Math.PI/2:1.04,zoom:projection==='neural'?1:1.55,flat:projection==='neural',target:{x:0,y:0,z:0}};let selected=null,filter={},frame=0,dead=false,hit=[],width=0,height=0,scene={nodes:[],edges:[]},ctx=null;
 try{ctx=canvas.getContext?.('2d')||null}catch{}
 const gpu=el('canvas',undefined,'galaxy-canvas'),stage=el('div',undefined,'galaxy-stage'),mode=el('p',undefined,'galaxy-mode');
 let renderer=createWebGLRenderer(gpu),paused=!!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,immersive=false,flight=null,last=0,dirty=true,ratio=1,eco=true,arrivalStart=null,coast=null,sceneClock=0,clockLast=null;
 const added=new Set(newIds),zero={x:0,y:0,z:0};const reduced=!!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;let transition=null,blend=1,positions=new Map(),filtered={nodes:[],edges:[]};
 let pathStart=null,pathEnd=null,path=null,pathStatus='';
 let onScreen=true,capturing=false,closeCapture=()=>{},toggleBar=()=>{};
 if(studio)camera.flat=false;
 function active(){return renderer&&!camera.flat?gpu:canvas;}
 const sceneTitle=el('strong'),sceneSubtitle=el('small');
 function sync(){if(studio){const meta=STUDIO_MODES.find(m=>m[0]===projection);sceneTitle.textContent=path?'Chemin de connexions':choice==='cinematic'?'Cinematic · '+meta[2]:meta[2];sceneSubtitle.textContent=path?'Relations confirmées':meta[3];for(const [id,b] of modeButtons){const on=choice===id;b.className=on?'selected':'secondary';b.setAttribute('aria-pressed',String(on));}stage.setAttribute('data-projection',projection);}gpu.hidden=active()!==gpu;canvas.hidden=active()!==canvas;mode.textContent=(camera.flat?'Carte neuronale':(renderer?'WebGL':'Canvas')+' · '+STUDIO_MODES.find(m=>m[0]===projection)[2])+' · Chaque point correspond à une fiche réelle.';canvas.className='galaxy-canvas'+(camera.flat?' neural-map':'');}
 function upload(){if(renderer){const target=buildGeometry(scene,positions,COLORS,capturing?undefined:selected?.id,added);const previous=transition?buildGeometry(scene,transition.from,COLORS,capturing?undefined:selected?.id,added):target;renderer.setScene(target,previous);}}
 function motion(){return !paused&&(renderer||ctx)&&!doc.hidden&&((scene.nodes.length&&!camera.flat&&(studio||renderer))||choice==='cinematic');}
 function resetCamera(){
  const front=['matrix','command','timeline'].includes(projection);
  Object.assign(camera,{yaw:front||camera.flat?0:.22,pitch:camera.flat?Math.PI/2:front?0:projection==='orbit'?.65:projection==='galaxy'?.5:.25,zoom:camera.flat?1:projection==='galaxy'?1.27:front?1.98:projection==='sphere'?1.76:1.88,target:{...zero}});
 }
 function stopCamera(){if(transition)transition.camera=null;}
 function updateScene(animate=false,previousCamera=null){
  const before=transition?blendPositions(transition.from,positions,blend):positions;scene=path|| (projection==='focus'?focusGraph(filtered,selected?.id):filtered);positions=path?new Map(path.nodes.map((n,i)=>[n.id,{x:(i/(path.nodes.length-1)-.5)*2.5,y:.18*Math.sin(i*.9),z:0}])):studioPositions(scene,projection,{hash,coordinates,focusId:selected?.id});transition=animate&&!reduced&&!camera.flat&&before.size&&scene.nodes.length?{from:blendPositions(before,positions,0),start:sceneClock,camera:previousCamera,end:{...camera}}:null;
  if(transition?.camera)Object.assign(camera,previousCamera);
  blend=transition?0:1;
  upload();counts.textContent=scene.nodes.length+' fiche(s) · '+scene.edges.length+' lien(s) visible(s) · '+data.nodes.length+' fiches chargées'+(data.partial?' · Chargement partiel (limites de sécurité)':'');
  if(projection==='focus')mode.textContent+=' '+(selected?'Voisinage de « '+selected.title+' ». Sélectionne une autre fiche dans la liste.':'Sélectionne une fiche dans la liste ou la scène pour centrer son voisinage.');
  if(projection==='timeline'){const r=dateRange(scene.nodes);mode.textContent+=' '+(r.min===null?'Aucune date connue.':creationDay(r.min)+' → '+creationDay(r.max)+' (Paris).')+(r.unknown?' '+r.unknown+' date(s) inconnue(s), à droite.':'')+' Liens actuels, pas une reconstruction du passé.';}
  drawSoon();
 }
 function travel(n){const p=(camera.flat?neural.positions:positions).get(n.id);if(!p)return;transition=null;blend=1;upload();coast=null;if(paused){camera.target={...p};camera.zoom=3.1;}else flight={from:{...camera.target},to:p,z:camera.zoom,start:null};drawSoon();}
 function immersion(){immersive=!immersive;root.className=immersive?root.className+' galaxy-immersive':root.className.replace(/ galaxy-immersive/g,'');immersiveButton.textContent=immersive?'Quitter l’immersion':'Immersion';resize();}
 function onKey(e){if(e.key==='Escape'&&!capturing&&immersive){immersion();}}
 function visibility(){clockLast=null;scheduleReplay();if(doc.hidden||!onScreen){coast=null;flight=null;if(frame)win.cancelAnimationFrame(frame);frame=0;}else drawSoon();}
 function lost(e){e.preventDefault();renderer?.dispose();renderer=null;flight=null;coast=null;sync();if(!ctx){stopReplay();closeCapture();if(immersive)immersion();mode.textContent='Rendu graphique indisponible : utilise la liste des fiches.';stage.hidden=true;}resize();}
 
 const neural=neuralLayout(data.nodes,LABELS);
 const pointFor=p=>camera.flat?neuralPoint(p,camera,width,height):projectPoint(p,camera,width,height);
 const layout=()=>camera.flat?neural.positions:transition?blendPositions(transition.from,positions,blend):positions;
 gpu.setAttribute('aria-label','Galaxie WebGL interactive ; utiliser la liste pour accéder aux fiches.');
 canvas.setAttribute('aria-label','Galaxie interactive : glisser pour déplacer ou tourner, pincer pour zoomer. Liste des fiches disponible sous la carte.');
 const reset=btn('Recentrer',()=>{stopCamera();resetCamera();flight=null;coast=null;drawSoon()});
 function setProjection(next,animate=true,map=false){
  const flatBefore=camera.flat,prior={...camera,target:{...camera.target}};
  projection=next;camera.flat=projection==='neural'&&!!ctx&&(!studio||map);resetCamera();flat.textContent=camera.flat?'Vue 3D':'Carte neuronale';flight=null;coast=null;sync();updateScene(animate&&!flatBefore&&!paused,prior);resize();}
 function selectMode(next){resetPath();choice=next;if(next==='cinematic'){phase=0;cycleSince=sceneClock;if(!reduced){paused=false;pause.textContent='Pause';pause.setAttribute('aria-pressed','false');}setProjection(CYCLE_MODES[0]);}else setProjection(next);}
 const flat=btn(camera.flat?'Vue 3D':'Carte neuronale',()=>{resetPath();choice=camera.flat?'galaxy':'neural';setProjection(choice,false,true);});
 const modeButtons=new Map(STUDIO_MODES.map(([id,icon,label,desc])=>{const b=btn(icon+' '+label,()=>selectMode(id));b.setAttribute('title',desc);b.setAttribute('data-mode',id);return [id,b];}));
 const plus=btn('＋',()=>zoom(1.25)),minus=btn('−',()=>zoom(.8));plus.setAttribute('aria-label','Zoom avant');minus.setAttribute('aria-label','Zoom arrière');
 const suggestions=btn('Suggestions : masquées',()=>{filter.suggestions=!filter.suggestions;suggestions.setAttribute('aria-pressed',String(filter.suggestions));suggestions.textContent=filter.suggestions?'Suggestions : visibles':'Suggestions : masquées';refresh()});
 let timeline=null,cursor=-1,playing=false,timer=null,interval=1600;
 const replayBars=[];
 function replayControls(){
  const panel=el('div',undefined,'memory-replay');
  const label=el('strong'),note=el('small'),slider=el('input');
  slider.type='range';slider.min='0';slider.step='1';
  slider.setAttribute('aria-label','Jour de création à Paris');
  slider.addEventListener('input',()=>seek(Number(slider.value),false));
  const run=btn('Lire',()=>{
   if(playing){stopReplay();return}
   seek(cursor<0||cursor===timeline.days.length-1?0:cursor,true);
  });
  const speed=btn('1×',()=>{
   interval=interval===1600?800:interval===800?400:1600;
   scheduleReplay();syncReplay();
  });
  speed.setAttribute('title','Vitesse de lecture');
  const live=btn('Retour au présent',()=>seek(-1,false));
  panel.append(label,slider,run,speed,live,note);
  replayBars.push({panel,label,slider,run,speed,live,note});
  return panel;
 }
 function syncReplay(){
  if(!timeline)return;
  const {days,unknown}=timeline,day=days[cursor];
  for(const {panel,label,slider,run,speed,live,note} of replayBars){
   panel.hidden=!days.length;
   if(panel.hidden)continue;
   const date=day?day.split('-').reverse().join('/'):'Présent';
   label.textContent=day?date+' · +'+timeline.count(cursor)+' · '+filtered.nodes.length+' fiche(s) au total':'Évolution · '+days.length+' jour(s) de création';
   slider.max=String(days.length-1);
   slider.value=String(day?cursor:days.length-1);
   slider.setAttribute('aria-valuetext',date);
   slider.disabled=days.length<2;
   run.textContent=playing?'Suspendre':cursor<0||cursor===days.length-1?'Rejouer':'Reprendre';
   run.disabled=speed.disabled=days.length<2;
   speed.textContent=(1600/interval)+'×';
   live.disabled=cursor<0;
   note.textContent='Fiches actuelles · Paris · liens actuels'+(unknown?' · '+unknown+' sans date hors lecture':'')+(data.partial?' · données partielles':'');
  }
 }
 function stopReplay(){playing=false;scheduleReplay();syncReplay()}
 function seek(index,play){
  resetPath();cursor=index;
  playing=play&&index<timeline.days.length-1;
  scheduleReplay();flight=null;coast=null;
  filtered=timeline.at(index);
  renderFiltered(play);
  syncReplay();
 }
 function scheduleReplay(){
  if(timer!==null)win.clearTimeout(timer);
  timer=null;
  if(!playing||dead||doc.hidden||!onScreen)return;
  timer=win.setTimeout(()=>{
   timer=null;
   if(!playing||dead||doc.hidden||!onScreen)return;
   if(pointers.size)scheduleReplay();
   else seek(cursor+1,true);
  },interval);
 }
 function installCapture(strip,controls){
  const dialog=el('dialog',undefined,'galaxy-capture');
  if(typeof dialog.showModal!=='function'||(!ctx&&!renderer))return;
  dialog.setAttribute('aria-label','Capture de la galaxie sans titres');
  const bar=el('div',undefined,'capture-bar'),hint=el('small');
  hint.setAttribute('role','status');
  const format=el('select');
  format.setAttribute('aria-label','Format de la capture');
  for(const [key,label] of [['auto','Écran'],['portrait','9:16'],['square','Carré']]){
   const option=el('option',label);option.value=key;format.append(option);
  }
  format.addEventListener('change',()=>{
   dialog.setAttribute('data-format',format.value);resize();
  });
  const play=btn('',()=>{pause.click();play.textContent=pause.textContent});
  function save(){
   if(!capturing||dead||doc.hidden)return;
   try{
    // Copy immediately after drawing, before WebGL discards its framebuffer.
    if(frame)win.cancelAnimationFrame(frame);
    dirty=true;draw(win.performance.now());
    if(!hit.length){hint.textContent='Aucune fiche visible dans le cadre.';return}
    const source=active(),image=el('canvas');
    image.width=source.width;image.height=source.height;
    const g=image.getContext('2d');
    g.fillStyle='#03070c';g.fillRect(0,0,image.width,image.height);
    g.drawImage(source,0,0);
    const link=el('a');
    link.download='galaxie-'+Date.now()+'.png';
    link.href=image.toDataURL('image/png');
    if(!link.href.startsWith('data:image/png;'))throw Error();
    bar.append(link);try{link.click()}finally{link.remove()}
    hint.textContent='PNG demandé · Vérifie tes téléchargements.';
   }catch{hint.textContent='Image indisponible. Essaie le mode Éco.'}
  }
  function exit(){
   if(!capturing)return;
   capturing=false;pointers.clear();
   root.insertBefore(stage,strip);
   if(dialog.open)dialog.close();
   if(!dead){upload();resize()}
  }
  closeCapture=exit;
  toggleBar=()=>{bar.hidden=!bar.hidden};
  dialog.addEventListener('cancel',e=>{e.preventDefault();exit()});
  dialog.addEventListener('close',()=>{if(!dialog.open)exit()});
  dialog.addEventListener('keydown',e=>{if(e.key==='Tab')bar.hidden=false});
  bar.append(format,play,btn('PNG',save),btn('Quitter',exit),hint);
  bar.append(replayControls());dialog.append(bar);root.append(dialog);
  controls.append(btn('Capture',()=>{
   if(dead||capturing)return;
   capturing=true;pointers.clear();flight=null;coast=null;
   bar.hidden=false;play.textContent=pause.textContent;
   hint.textContent='Titres masqués · Touche la scène pour masquer ou afficher les commandes.';
   dialog.append(stage);
   try{dialog.showModal();upload();resize()}catch{exit();mode.textContent='Capture indisponible.'}
  }));
 }
 const immersiveButton=btn('Immersion',immersion),pause=btn(paused?'Animer':'Pause',()=>{paused=!paused;pause.textContent=paused?'Animer':'Pause';if(paused){flight=null;coast=null;}pause.setAttribute('aria-pressed',String(paused));clockLast=null;drawSoon()}),quality=btn('Éco',()=>{eco=!eco;quality.textContent=eco?'Éco':'HD';resize()});

 const pathPanel=el('details',undefined,'memory-path'),pathResult=el('div',undefined,'memory-path-result');
 const endpoints=el('p'),pathInfo=el('p');
 pathInfo.setAttribute('role','status');
 const findPath=btn('Afficher le chemin',()=>{
  if(playing)stopReplay();
  path=memoryPath(filtered,pathStart?.id,pathEnd?.id);
  if(!path){
   pathStatus='Aucun chemin confirmé dans les fiches chargées et filtrées.'+(data.partial?' Chargement partiel.':'');
   sync();updateScene();renderPath();return;
  }
  pathStatus=path.edges.length+' relation(s) confirmée(s) · '+path.nodes.length+' fiche(s)';
  if(selected&&!path.nodes.some(n=>n.id===selected.id))choose(null);choice='galaxy';setProjection('galaxy',false);renderPath();
 });
 const clearPath=btn('Effacer le chemin',()=>{
  pathStart=pathEnd=path=null;pathStatus='';sync();updateScene();renderPath();
 });
 pathPanel.append(el('summary','Explorer les connexions'),el('p','Sélectionne deux fiches dans la scène ou la liste, puis définis le départ et l’arrivée. Recherche dans les liens confirmés, parcourus dans les deux sens.'),endpoints,findPath,clearPath,pathInfo,pathResult);
 function renderPath(){
  endpoints.textContent='Départ : '+(pathStart?.title||'—')+' · Arrivée : '+(pathEnd?.title||'—');
  findPath.disabled=!pathStart||!pathEnd||pathStart.id===pathEnd.id;
  clearPath.disabled=!pathStart&&!pathEnd&&!path;
  pathInfo.textContent=pathStatus||(data.partial?'Données partielles.':'');
  pathResult.replaceChildren();
  if(!path)return;
  for(const [i,n] of path.nodes.entries()){
   if(i===50&&path.nodes.length>51){pathResult.append(el('small',(path.nodes.length-51)+' fiche(s) intermédiaire(s) non listée(s)'));}
   if(i>=50&&i<path.nodes.length-1)continue;
   if(i&&(i<50||path.nodes.length===51)){const e=path.edges[i-1];pathResult.append(el('small',(e.source_id===path.nodes[i-1].id?'↓ ':'↑ ')+e.type));}
   pathResult.append(btn(n.title,()=>{choose(n);travel(n)}));
  }
 }
 function endpoint(n,isStart){
  path=null;pathStatus='';
  if(isStart)pathStart=n;else pathEnd=n;
  pathPanel.open=true;sync();updateScene();renderPath();
 }
 function resetPath(){
  pathStart=pathEnd=path=null;pathStatus='';renderPath();
 }
 renderPath();
 pause.setAttribute('aria-pressed',String(paused));suggestions.setAttribute('aria-pressed','false');const filters=el('div',undefined,'galaxy-filters');filters.append(select,search,timeFilter,cutoff,suggestions);tools.append(flat,immersiveButton,pause,quality,minus,plus,reset);
 if(!ctx&&!studio){if(projection==='neural')projection=choice='galaxy';camera.flat=false;camera.zoom=1.55;flat.disabled=true;modeButtons.get('neural').disabled=true;}
 if(!ctx)flat.disabled=true;
 if(ctx||renderer){stage.append(canvas,gpu);}else{stage.append(el('p','Rendu graphique indisponible : utilise la liste des fiches.','scene-unavailable'));plus.disabled=minus.disabled=flat.disabled=reset.disabled=immersiveButton.disabled=pause.disabled=quality.disabled=true;for(const b of modeButtons.values())b.disabled=true;}
 for(const [type,label] of Object.entries(LABELS)){const l=el('span',label,'galaxy-type');l.style.color=COLORS[type];legend.append(l);}
 if(studio){
  const head=el('div',undefined,'studio-scene-head'),name=el('div',undefined,'studio-scene-name'),actions=el('div',undefined,'studio-scene-actions'),bottom=el('div',undefined,'studio-scene-bottom'),strip=el('div',undefined,'studio-mode-strip');
  name.append(sceneTitle,sceneSubtitle);actions.append(pause,reset,immersiveButton);head.append(name,actions);const miniLegend=el('div',undefined,'studio-mini-legend');for(const type of ['project','knowledge','skill','document','report','task','note','appointment','decision','goal']){if(!data.nodes.some(n=>n.type===type))continue;const chip=el('span',LABELS[type]);chip.style.color=COLORS[type];miniLegend.append(chip);}bottom.append(miniLegend,el('span','Glisser · Pincer · Explorer','studio-gesture-hint'));
  stage.append(head,bottom);strip.setAttribute('aria-label','Modes de visualisation');strip.append(...modeButtons.values());const viewControls=el('div',undefined,'studio-view-controls');viewControls.append(flat,minus,plus,quality);root.append(stage,strip,viewControls,counts,mode);if(ctx||renderer)root.append(replayControls());installCapture(strip,viewControls);
  if(!compact)root.append(filters,timeNote,legend,el('p','Traits pleins : relations confirmées. Pointillés : suggestions (si affichées).','galaxy-mode'));
  root.append(pathPanel,detail);if(compact){const records=el('details',undefined,'studio-records');records.append(el('summary','Fiches de la galaxie'),list);root.append(records);}else root.append(list);
 }else{root.append(counts,tools,stage,mode,filters,timeNote,legend,el('p','Traits pleins : relations confirmées. Pointillés : suggestions (si affichées).','galaxy-mode'),detail,list);}
 sync();
 function zoom(f){stopCamera();flight=null;coast=null;camera.zoom=Math.max(.5,Math.min(camera.flat?12:5,camera.zoom*f));drawSoon();}
 function choose(n){if(path&&n&&!path.nodes.some(x=>x.id===n.id)){path=null;pathStatus="";sync();updateScene();renderPath();}selected=n;if(projection==='focus'){sync();const prior={...camera};resetCamera();updateScene(!paused,prior);}else upload();detail.hidden=compact&&!n;detail.replaceChildren();if(!n){detail.append(el('p','Sélectionne un neurone ou une fiche.'));drawSoon();return;}
  detail.append(el('strong',n.title),el('p',(LABELS[n.type]||n.type)+' · Importance '+n.importance+'/5'+(creationDay(n.created_at)?' · Créée le '+creationDay(n.created_at):'')),btn('Ouvrir la fiche',()=>{if(immersive)immersion();open(n.id)}),btn('Centrer sur la fiche',()=>travel(n)));
  if(studio)detail.append(btn('Définir comme départ',()=>endpoint(n,true)),btn('Définir comme arrivée',()=>endpoint(n,false)));
  const neighbors=(cursor<0?data:filtered).edges.filter(e=>e.source_id===n.id||e.target_id===n.id).filter(e=>e.status==='confirmed'||filter.suggestions&&e.status==='suggested');
  detail.append(el('p',neighbors.length+' relation(s) chargée(s)'));
  for(const e of neighbors.slice(0,12)){const other=data.nodes.find(x=>x.id===(e.source_id===n.id?e.target_id:e.source_id));if(other)detail.append(btn(other.title+' · '+(e.status==='suggested'?'suggestion':e.type),()=>{if(filtered.nodes.some(x=>x.id===other.id))choose(other);else{if(immersive)immersion();open(other.id);}}));}
  if(neighbors.length>12)detail.append(el('p','12 premières relations affichées ; ouvrir la fiche pour la suite.'));
  drawSoon();
 }
 function refresh(){resetPath();filter.type=select.value;filter.query=search.value;cutoff.hidden=timeFilter.value!=='cutoff';filter.until=timeFilter.value==='cutoff'?cutoff.value:'';const days=Number(timeFilter.value);const date=new Date(creationDay(new Date())+'T00:00:00Z');date.setUTCDate(date.getUTCDate()-Math.max(0,days-1));filter.since=days>0?date.toISOString().slice(0,10):'';filtered=visibleGraph(data,filter);
  if(replayBars.length){timeline=memoryTimeline(filtered);cursor=-1;stopReplay()}
  renderFiltered(false);
 }
 function renderFiltered(animate){
  if(selected&&(cursor>=0||!filtered.nodes.some(n=>n.id===selected.id)))choose(null);
  sync();updateScene(animate&&!paused&&interval>=1600);
  list.replaceChildren(el('h3','Fiches de la galaxie'),el('p',filtered.nodes.length?'50 premières fiches filtrées au maximum ; affiner par titre.':'Aucune fiche correspondante.'));
  for(const n of filtered.nodes.slice(0,50))list.append(btn(n.title+' · '+(LABELS[n.type]||n.type),()=>choose(n)));drawSoon();
 }
 function resize(){if((!ctx&&!renderer)||dead)return;const rect=active().getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);const size=renderSize(width,height,win.devicePixelRatio||1,eco);ratio=size.dpr;const a=active();a.width=size.width;a.height=size.height;if(a===canvas&&ctx)ctx.setTransform(size.width/width,0,0,size.height/height,0,0);drawSoon();}
 function drawSoon(){dirty=true;if((ctx||renderer)&&!frame&&!dead&&onScreen&&!doc.hidden)frame=win.requestAnimationFrame(draw);}
 function tick(){if(!frame&&!dead&&onScreen&&!doc.hidden&&(motion()||flight||coast||(transition&&!paused)))frame=win.requestAnimationFrame(draw);}
 const sprites=new Map();function sprite(color){if(sprites.has(color))return sprites.get(color);const c=doc.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,1,32,32,32);grad.addColorStop(0,'#fff');grad.addColorStop(.12,color);grad.addColorStop(.34,color+'99');grad.addColorStop(1,color+'00');g.fillStyle=grad;g.fillRect(0,0,64,64);sprites.set(color,c);return c;}
 function draw(timestamp=0){frame=0;if(dead||(!ctx&&!renderer)||doc.hidden)return;if(!dirty&&!flight&&timestamp-last<(coast?33:transition?16:eco?33:16)){tick();return;}dirty=false;last=timestamp;if(clockLast!==null&&!paused){const dt=Math.min(100,Math.max(0,timestamp-clockLast));sceneClock+=dt;if(studio&&!camera.flat&&!transition&&!flight&&!coast&&!pointers.size){
   const front=['matrix','command','timeline'].includes(projection);
   camera.yaw+=front?.12*(Math.sin(sceneClock/4800)-Math.sin((sceneClock-dt)/4800)):dt*.000095;
  }}clockLast=timestamp;if(choice==='cinematic'&&!paused&&!pointers.size&&sceneClock-cycleSince>=6500){cycleSince=sceneClock;do{phase=(phase+1)%CYCLE_MODES.length;}while(!studio&&!ctx&&CYCLE_MODES[phase]==='neural');setProjection(CYCLE_MODES[phase]);}
 if(transition){
  blend=easeMorph(sceneClock-transition.start);
  if(transition.camera)Object.assign(camera,cameraAt(transition.camera,transition.end,blend));
  if(blend===1)transition=null;
 }
 if(coast){coast.v=orbitStep(camera,coast.v,timestamp-coast.last);coast.last=timestamp;if(Math.hypot(coast.v.x,coast.v.y)<.00025)coast=null;}if(added.size){if(arrivalStart===null)arrivalStart=sceneClock;if(sceneClock-arrivalStart>8000){added.clear();upload();}}
 if(flight){if(flight.start===null)flight.start=timestamp;const u=Math.min(1,(timestamp-flight.start)/950),v=u*u*(3-2*u);for(const k of ['x','y','z'])camera.target[k]=flight.from[k]+(flight.to[k]-flight.from[k])*v;camera.zoom=flight.z+(3.1-flight.z)*v;if(u===1)flight=null;}
 if(!(renderer&&!camera.flat)&&ctx)ctx.clearRect(0,0,width,height);const projected=new Map(),points=[],locations=layout();
  for(const n of scene.nodes){const p=pointFor(locations.get(n.id));if(p.x< -40||p.y< -40||p.x>width+40||p.y>height+40)continue;const size=camera.flat?Math.min(12,Math.max(n.type==='project'?3:1.15,(n.type==='project'?7:2.1+(n.importance||1)*.25)*Math.sqrt(camera.zoom)*Math.min(1,20/Math.sqrt(Math.max(1,scene.nodes.length))))):Math.min(25,Math.max(4,(3+n.importance*1.6)*(3/p.depth)*Math.sqrt(camera.zoom)));const point={...p,n,size};points.push(point);projected.set(n.id,point);}
  hit=points;
  if(renderer&&!camera.flat){const center=projectPoint(zero,camera,width,height);renderer.draw({camera,width:gpu.width,height:gpu.height,dpr:ratio,time:sceneClock/1000,blend,gallery:studio||projection!=='galaxy',origin:{x:2*center.x/width-1,y:1-2*center.y/height}});tick();return;}
  if(!ctx)return;
  for(const kind of ['confirmed','suggested']){ctx.beginPath();ctx.strokeStyle=kind==='confirmed'?'rgba(188,174,238,.36)':'rgba(144,177,223,.56)';ctx.lineWidth=kind==='confirmed'?.8:1;ctx.setLineDash(kind==='confirmed'?[]:[3,5]);for(const e of scene.edges){if(e.status!==kind)continue;const a=projected.get(e.source_id),b=projected.get(e.target_id);if(a&&b){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}}ctx.stroke();}
  if(camera.flat&&selected){ctx.beginPath();ctx.setLineDash([]);ctx.strokeStyle='#e2d5a5';ctx.lineWidth=1.5;for(const e of scene.edges){if(e.status!=='confirmed'||(e.source_id!==selected.id&&e.target_id!==selected.id))continue;const a=projected.get(e.source_id),b=projected.get(e.target_id);if(a&&b){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}}ctx.stroke();}
  ctx.setLineDash([]);points.sort((a,b)=>b.depth-a.depth);for(const p of points){const color=COLORS[p.n.type]||'#fff';if(camera.flat&&scene.nodes.length>1200){ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}else {const radius=camera.flat?p.size*2.3:p.size;ctx.drawImage(sprite(color),p.x-radius,p.y-radius,radius*2,radius*2);}if(!capturing&&selected?.id===p.n.id){ctx.beginPath();ctx.arc(p.x,p.y,p.size+3,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.stroke();ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText(p.n.title.slice(0,42),Math.max(5,Math.min(width-130,p.x+8)),Math.max(18,p.y-12));}}
  if(camera.flat&&!capturing){
   const visible=new Set(scene.nodes.map(n=>n.id));
   ctx.font='11px system-ui';ctx.fillStyle='#d5d8e6';
   const occupied=[];
   for(const c of neural.clusters){
    if(!c.members.some(n=>visible.has(n.id)))continue;
    const p=neuralPoint(c,camera,width,height),label=c.label.slice(0,24),x=p.x,y=p.y-c.radius*p.scale-7;
    const tw=ctx.measureText?.(label).width||label.length*6;
    if(x-tw/2<4||x+tw/2>width-4||y<12||y>height||occupied.some(o=>Math.abs(o.y-y)<14&&Math.abs(o.x-x)<(o.w+tw)/2+5))continue;
    ctx.textAlign='center';ctx.fillText(label,x,y);occupied.push({x,y,w:tw});
   }
   ctx.textAlign='start';
  }
  hit=points;tick();
 }
 const pointers=new Map();let moved=false,velocity={x:0,y:0},lastMove=0;
 function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);}
 function down(e){if(!ctx&&!renderer||pointers.size>=2)return;stopCamera();flight=null;coast=null;active().setPointerCapture?.(e.pointerId);if(!pointers.size){moved=false;velocity={x:0,y:0};lastMove=e.timeStamp;}else{moved=true;velocity={x:0,y:0};}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});}
 function move(e){const old=pointers.get(e.pointerId);if(!old)return;const dist=pointers.size===2?distance():0;
  let dx=e.clientX-old.x,dy=e.clientY-old.y;pointers.set(e.pointerId,{...old,x:e.clientX,y:e.clientY});
  if(pointers.size===2){if(dist>0)zoom(distance()/dist);moved=true;velocity={x:0,y:0};}
  else if(pointers.size===1){if(!moved){dx=e.clientX-old.startX;dy=e.clientY-old.startY;if(Math.hypot(dx,dy)<8)return;moved=true;}
   if(camera.flat){const scale=Math.min(width,height)*.34*camera.zoom;camera.target.x-=dx/scale;camera.target.y-=dy/scale;velocity={x:0,y:0};drawSoon();return;}
   const dt=Math.max(8,Math.min(80,e.timeStamp-lastMove||16));camera.yaw+=dx*.009;if(!camera.flat)camera.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,camera.pitch+dy*.009));
   velocity={x:Math.max(-.012,Math.min(.012,dx*.009/dt)),y:camera.flat?0:Math.max(-.012,Math.min(.012,dy*.009/dt))};lastMove=e.timeStamp;drawSoon();}
 }
 function up(e){if(!pointers.has(e.pointerId))return;const was=pointers.size;pointers.delete(e.pointerId);
  if(was===2){velocity={x:0,y:0};lastMove=e.timeStamp;return;}
  if(!moved&&was===1&&e.type==='pointerup'){if(capturing){toggleBar();return}const r=active().getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,min=Infinity;for(const p of hit){const d=Math.hypot(p.x-x,p.y-y);if(d<Math.max(14,p.size)&&d<min){min=d;best=p.n;}}if(best)choose(best);}
  else if(e.type==='pointerup'&&!paused&&e.timeStamp-lastMove<90&&Math.hypot(velocity.x,velocity.y)>.00025){coast={v:velocity,last:e.timeStamp};drawSoon();}
  velocity={x:0,y:0};
 }
 function wheel(e){e.preventDefault();zoom(e.deltaY<0?1.12:.89);}
 select.addEventListener('change',refresh);timeFilter.addEventListener('change',refresh);cutoff.addEventListener('change',refresh);search.addEventListener('input',refresh);
 for(const a of [canvas,gpu]){a.addEventListener('pointerdown',down);a.addEventListener('pointermove',move);a.addEventListener('pointerup',up);a.addEventListener('pointercancel',up);a.addEventListener('lostpointercapture',up);a.addEventListener('wheel',wheel,{passive:false});}
 gpu.addEventListener('webglcontextlost',lost);doc.addEventListener?.('visibilitychange',visibility);doc.addEventListener?.('keydown',onKey);
 const inView=typeof win.IntersectionObserver==='function'?new win.IntersectionObserver(entries=>{
  if(!entries.length||dead)return;
  onScreen=entries[entries.length-1].isIntersecting;visibility();
 }):null;
 inView?.observe(stage);
 const observer=(ctx||renderer)&&typeof win.ResizeObserver==='function'?new win.ResizeObserver(resize):null;if(observer)observer.observe(stage);else if(ctx||renderer)win.addEventListener('resize',resize);
 if(!camera.flat)resetCamera();choose(null);refresh();resize();
 return ()=>{dead=true;scheduleReplay();closeCapture();renderer?.dispose();doc.removeEventListener?.('visibilitychange',visibility);doc.removeEventListener?.('keydown',onKey);inView?.disconnect();observer?.disconnect();win.removeEventListener?.('resize',resize);if(frame)win.cancelAnimationFrame(frame);pointers.clear();positions.clear();transition=null;sprites.clear();hit=[];};
}
