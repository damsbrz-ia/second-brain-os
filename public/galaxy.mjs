// Three spatial coordinates, perspective camera, Canvas renderer (no external library).
export const COLORS={project:'#ff923f',knowledge:'#65d9ff',skill:'#b19cff',appointment:'#ff77ac',document:'#e8e4d8',goal:'#f8d260',task:'#69e6ab',decision:'#ff806f',report:'#a8b7ff',note:'#bec7d0'};
export const LABELS={project:'Projets',knowledge:'Connaissances',skill:'Skills',appointment:'Rendez-vous',document:'Documents',goal:'Objectifs',task:'Tâches',decision:'Décisions',report:'Rapports',note:'Notes'};
export function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0)/4294967296;}
export function coordinates(n){
 const id=n.id,base=n.project_id||id,arm=Math.floor(hash(base+'arm')*4),radius=.13+.87*Math.sqrt(hash(base+'radius')),angle=arm*Math.PI/2+radius*3.1+(hash(base+'angle')-.5)*.8;
 const spread=n.project_id ? .18:0,phi=hash(id+'phi')*Math.PI*2,r=spread*Math.sqrt(hash(id+'spread'));
 return {x:Math.cos(angle)*radius+Math.cos(phi)*r,y:(hash(base+'y')-.5)*(.22+.22*radius)+(hash(id+'height')-.5)*spread,z:Math.sin(angle)*radius+Math.sin(phi)*r};
}
export function projectPoint(p,c,w,h){
 const co=Math.cos(c.yaw),si=Math.sin(c.yaw),ct=Math.cos(c.pitch),st=Math.sin(c.pitch);
 const x=p.x*co-p.z*si,z=p.x*si+p.z*co,yy=p.y*ct-z*st,zz=p.y*st+z*ct;
 const depth=c.flat?3:3+zz,scale=Math.min(w,h)*.98*c.zoom/depth;
 return {x:w/2+x*scale,y:h/2+yy*scale,depth,scale};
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
export function visibleGraph(data,{type='',query='',suggestions=false}={}){
 const q=query.trim().toLocaleLowerCase('fr'),nodes=data.nodes.filter(n=>(!type||n.type===type)&&(!q||n.title.toLocaleLowerCase('fr').includes(q))),ids=new Set(nodes.map(n=>n.id));
 return {nodes,edges:data.edges.filter(e=>ids.has(e.source_id)&&ids.has(e.target_id)&&(e.status==='confirmed'||suggestions&&e.status==='suggested'))};
}
export function mountGalaxy(root,data,open){
 const doc=root.ownerDocument||document,win=doc.defaultView||globalThis;
 const el=(tag,text,cls)=>{const a=doc.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;};
 const btn=(text,fn)=>{const b=el('button',text,'secondary');b.type='button';b.addEventListener('click',fn);return b;};
 const tools=el('div',undefined,'galaxy-controls'),canvas=el('canvas',undefined,'galaxy-canvas'),detail=el('div',undefined,'galaxy-detail'),list=el('div',undefined,'galaxy-list'),counts=el('p',undefined,'galaxy-count'),legend=el('div',undefined,'galaxy-legend');
 const select=el('select');select.setAttribute('aria-label','Type de mémoire');for(const [v,label] of [['','Toutes les mémoires'],...Object.entries(LABELS)]){const o=el('option',label);o.value=v;select.append(o);}
 const search=el('input');search.type='search';search.placeholder='Filtrer par titre';search.setAttribute('aria-label','Filtrer les étoiles');
 const camera={yaw:.22,pitch:1.04,zoom:1.55,flat:false};let selected=null,filter={},frame=0,dead=false,hit=[],width=0,height=0,scene={nodes:[],edges:[]},ctx=null;
 try{ctx=canvas.getContext?.('2d')||null}catch{}
 const positions=new Map(data.nodes.map(n=>[n.id,coordinates(n)]));
 canvas.setAttribute('aria-label','Galaxie interactive : glisser pour tourner, pincer pour zoomer. Liste des fiches disponible sous la carte.');
 const reset=btn('Recentrer',()=>{Object.assign(camera,{yaw:.22,pitch:camera.flat?Math.PI/2:1.04,zoom:1.55});drawSoon()});
 const flat=btn('Vue 2D',()=>{camera.flat=!camera.flat;camera.pitch=camera.flat?Math.PI/2:1.04;flat.textContent=camera.flat?'Vue 3D':'Vue 2D';drawSoon()});
 const plus=btn('＋',()=>zoom(1.25)),minus=btn('−',()=>zoom(.8));plus.setAttribute('aria-label','Zoom avant');minus.setAttribute('aria-label','Zoom arrière');
 const suggestions=btn('Suggestions : masquées',()=>{filter.suggestions=!filter.suggestions;suggestions.textContent=filter.suggestions?'Suggestions : visibles':'Suggestions : masquées';refresh()});
 tools.append(select,search,plus,minus,reset,flat,suggestions);root.append(tools,counts);
 if(ctx)root.append(canvas);else{root.append(el('p','Rendu graphique indisponible : utilise la liste des fiches.'));plus.disabled=minus.disabled=flat.disabled=reset.disabled=true;}
 for(const [type,label] of Object.entries(LABELS)){const l=el('span',label,'galaxy-type');l.style.color=COLORS[type];legend.append(l);}
 root.append(legend,detail,list);
 function zoom(f){camera.zoom=Math.max(.5,Math.min(5,camera.zoom*f));drawSoon();}
 function choose(n){selected=n;detail.replaceChildren();if(!n){detail.append(el('p','Sélectionne une étoile ou une fiche.'));drawSoon();return;}
  detail.append(el('strong',n.title),el('p',(LABELS[n.type]||n.type)+' · Importance '+n.importance+'/5'),btn('Ouvrir la fiche',()=>open(n.id)));
  const neighbors=data.edges.filter(e=>e.source_id===n.id||e.target_id===n.id).filter(e=>e.status==='confirmed'||filter.suggestions&&e.status==='suggested');
  detail.append(el('p',neighbors.length+' relation(s) chargée(s)'));
  for(const e of neighbors.slice(0,12)){const other=data.nodes.find(x=>x.id===(e.source_id===n.id?e.target_id:e.source_id));if(other)detail.append(btn(other.title+' · '+(e.status==='suggested'?'suggestion':e.type),()=>choose(other)));}
  if(neighbors.length>12)detail.append(el('p','12 premières relations affichées ; ouvrir la fiche pour la suite.'));
  drawSoon();
 }
 function refresh(){filter.type=select.value;filter.query=search.value;scene=visibleGraph(data,filter);counts.textContent=scene.nodes.length+' étoile(s) · '+scene.edges.length+' lien(s) visible(s) · '+data.nodes.length+' fiches chargées'+(data.partial?' · Chargement partiel (limites de sécurité)':'');
  if(selected&&!scene.nodes.some(n=>n.id===selected.id))choose(null);
  list.replaceChildren(el('h3','Fiches de la galaxie'),el('p',scene.nodes.length?'50 premières fiches filtrées au maximum ; affiner par titre.':'Aucune fiche correspondante.'));
  for(const n of scene.nodes.slice(0,50))list.append(btn(n.title+' · '+(LABELS[n.type]||n.type),()=>choose(n)));drawSoon();
 }
 function resize(){if(!ctx||dead)return;const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);const d=Math.min(win.devicePixelRatio||1,1.5);canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0);drawSoon();}
 function drawSoon(){if(ctx&&!frame&&!dead)frame=win.requestAnimationFrame(draw);}
 const sprites=new Map();function sprite(color){if(sprites.has(color))return sprites.get(color);const c=doc.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,1,32,32,32);grad.addColorStop(0,'#fff');grad.addColorStop(.12,color);grad.addColorStop(.34,color+'99');grad.addColorStop(1,color+'00');g.fillStyle=grad;g.fillRect(0,0,64,64);sprites.set(color,c);return c;}
 function draw(){frame=0;if(dead||!ctx)return;ctx.clearRect(0,0,width,height);const projected=new Map(),points=[];
  for(const n of scene.nodes){const p=projectPoint(positions.get(n.id),camera,width,height);if(p.x< -40||p.y< -40||p.x>width+40||p.y>height+40)continue;const size=Math.min(25,Math.max(4,(3+n.importance*1.6)*(3/p.depth)*Math.sqrt(camera.zoom)));const point={...p,n,size};points.push(point);projected.set(n.id,point);}
  for(const kind of ['confirmed','suggested']){ctx.beginPath();ctx.strokeStyle=kind==='confirmed'?'rgba(255,173,104,.30)':'rgba(144,177,223,.36)';ctx.lineWidth=kind==='confirmed'?.8:1;ctx.setLineDash(kind==='confirmed'?[]:[3,5]);for(const e of scene.edges){if(e.status!==kind)continue;const a=projected.get(e.source_id),b=projected.get(e.target_id);if(a&&b){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}}ctx.stroke();}
  ctx.setLineDash([]);points.sort((a,b)=>b.depth-a.depth);for(const p of points){const color=COLORS[p.n.type]||'#fff';ctx.drawImage(sprite(color),p.x-p.size,p.y-p.size,p.size*2,p.size*2);if(selected?.id===p.n.id){ctx.beginPath();ctx.arc(p.x,p.y,p.size+3,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.stroke();ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText(p.n.title.slice(0,42),Math.min(width-130,Math.max(5,p.x+8)),Math.max(18,p.y-12));}}
  hit=points;
 }
 const pointers=new Map();let moved=false;function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);}
 function down(e){if(!ctx)return;canvas.setPointerCapture?.(e.pointerId);if(!pointers.size)moved=false;else moved=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});}
 function move(e){const old=pointers.get(e.pointerId);if(!old)return;const dist=pointers.size===2?distance():0,dx=e.clientX-old.x,dy=e.clientY-old.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){if(dist>0)zoom(distance()/dist);moved=true;}else if(pointers.size===1){if(Math.abs(dx)+Math.abs(dy)>2)moved=true;camera.yaw+=dx*.009;if(!camera.flat)camera.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,camera.pitch+dy*.009));drawSoon();}}
 function up(e){if(!pointers.has(e.pointerId))return;const was=pointers.size;pointers.delete(e.pointerId);if(!moved&&was===1&&e.type==='pointerup'){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,min=Infinity;for(const p of hit){const d=Math.hypot(p.x-x,p.y-y);if(d<Math.max(14,p.size)&&d<min){min=d;best=p.n;}}if(best)choose(best);}}
 function wheel(e){e.preventDefault();zoom(e.deltaY<0?1.12:.89);}
 select.addEventListener('change',refresh);search.addEventListener('input',refresh);
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('wheel',wheel,{passive:false});
 const observer=ctx&&typeof win.ResizeObserver==='function'?new win.ResizeObserver(resize):null;if(observer)observer.observe(canvas);else if(ctx)win.addEventListener('resize',resize);
 choose(null);refresh();resize();
 return ()=>{dead=true;observer?.disconnect();win.removeEventListener?.('resize',resize);if(frame)win.cancelAnimationFrame(frame);pointers.clear();positions.clear();sprites.clear();hit=[];};
}
