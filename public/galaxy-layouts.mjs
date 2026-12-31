// Alternate spatial projections of actual memory records. No generated records or links.
export const STUDIO_MODES=[
 ['galaxy','✳','Galaxy 3D','Cartographie de la mémoire'],
 ['neural','⌘','Neural','Réseau de connaissances'],
 ['sphere','◉','Sphere','Mémoire sphérique'],
 ['orbit','◎','Orbit','Orbites par type de fiche'],
 ['matrix','▦','Matrix','Grille ordonnée par type'],
 ['command','◈','Command Center','Groupes de projets et domaines'],
 ['timeline','≋','Timeline','Dates de création des fiches'],
 ['focus','⊙','Focus','Voisinage de la fiche sélectionnée'],
 ['cinematic','▷','Cinematic','Séquence des projections']
];
export const CYCLE_MODES=['galaxy','neural','sphere','orbit','matrix','command','timeline'];
export const TYPE_ORDER=['project','knowledge','skill','document','report','task','note','appointment','decision','goal'];
const TAU=Math.PI*2;
const typeIndex=n=>Math.max(0,TYPE_ORDER.indexOf(n.type));
const stamp=n=>n.created_at?Date.parse(n.created_at):NaN;
const compare=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const dateOrder=(a,b)=>(Number.isFinite(stamp(a))?stamp(a):Infinity)-(Number.isFinite(stamp(b))?stamp(b):Infinity)||compare(a,b);
export function focusGraph(graph,id){
 if(!id||!graph.nodes.some(n=>n.id===id))return graph;
 const ids=new Set([id]);for(const e of graph.edges){if(e.source_id===id)ids.add(e.target_id);if(e.target_id===id)ids.add(e.source_id);}
 return {nodes:graph.nodes.filter(n=>ids.has(n.id)),edges:graph.edges.filter(e=>ids.has(e.source_id)&&ids.has(e.target_id))};
}
export function dateRange(nodes){
 const dates=nodes.map(stamp).filter(Number.isFinite);return dates.length?{min:Math.min(...dates),max:Math.max(...dates),unknown:nodes.length-dates.length}:{min:null,max:null,unknown:nodes.length};
}
export function studioPositions(graph,mode,{hash,coordinates,focusId}){
 const nodes=[...graph.nodes].sort(compare),positions=new Map(),types=new Map(),groups=new Map();
 for(const n of nodes){const t=typeIndex(n),group=n.project_id|| (n.type==='project'?n.id:'type:'+n.type);if(!types.has(t))types.set(t,[]);types.get(t).push(n);if(!groups.has(group))groups.set(group,[]);groups.get(group).push(n);}
 for(const rows of types.values())rows.sort(dateOrder);
 for(const rows of groups.values())rows.sort(compare);
 const typeRanks=new Map();for(const rows of types.values())rows.forEach((n,i)=>typeRanks.set(n.id,i));
 const groupKeys=[...groups.keys()].sort(),groupIndex=new Map(groupKeys.map((g,i)=>[g,i])),memberRanks=new Map();for(const rows of groups.values())rows.forEach((n,i)=>memberRanks.set(n.id,i));
 const dates=dateRange(nodes),cols=Math.ceil(Math.sqrt(groupKeys.length||1)),rows=Math.ceil(groupKeys.length/cols);
 for(const [i,n] of nodes.entries()){
  const t=typeIndex(n),a=hash(n.id+'orbital')*TAU,g=n.project_id||(n.type==='project'?n.id:'type:'+n.type);let x,y,z;
  switch(mode){
   case 'neural': {const j=groupIndex.get(g),angle=j*TAU/groupKeys.length,r=groupKeys.length===1?0:1,spread=n.type==='project'?0:.32*Math.sqrt(hash(n.id+'spread'));x=r*Math.cos(angle)+spread*Math.cos(a);y=.68*r*Math.sin(angle)+spread*Math.sin(a);z=.52*r*Math.sin(2*angle)+spread*(hash(n.id)-.5);break;}
   case 'sphere': {const u=1-2*(i+.5)/nodes.length,r=1.35,phi=i*Math.PI*(3-Math.sqrt(5));x=r*Math.sqrt(1-u*u)*Math.cos(phi);y=r*u;z=r*Math.sqrt(1-u*u)*Math.sin(phi);break;}
   case 'orbit': {const r=.32+t*.125,tilt=(t-4.5)*.11;x=r*Math.cos(a);y=r*Math.sin(a)*Math.sin(tilt);z=r*Math.sin(a)*Math.cos(tilt);break;}
   case 'matrix': {const j=typeRanks.get(n.id),total=types.get(t).length;x=(t-4.5)*.25;y=total===1?0:(j/(total-1)-.5)*2.3;z=(hash(n.id+'matrix')-.5)*.17;break;}
   case 'command': {const j=groupIndex.get(g),rank=memberRanks.get(n.id),total=groups.get(g).length,step=2.6/Math.max(cols,rows),theta=rank*Math.PI*(3-Math.sqrt(5)),radius=n.type==='project'?0:step*.37*Math.sqrt((rank+.5)/total);x=(j%cols-(cols-1)/2)*step+Math.cos(theta)*radius;y=(Math.floor(j/cols)-(rows-1)/2)*step+Math.sin(theta)*radius;z=(hash(n.id+'command')-.5)*step*.40;break;}
   case 'timeline': {const d=stamp(n);x=Number.isFinite(d)&&dates.min!==null?(dates.max===dates.min?0:((d-dates.min)/(dates.max-dates.min)-.5)*2.25):1.47;y=(t-4.5)*.23+(hash(n.id+'date-row')-.5)*.10;z=(hash(n.id+'date')-.5)*.22;break;}
   case 'focus': {if(n.id===focusId){x=y=z=0;break;}const u=1-2*(i+.5)/nodes.length,r=.78+.33*hash(n.id+'focus'),phi=i*Math.PI*(3-Math.sqrt(5));x=r*Math.sqrt(1-u*u)*Math.cos(phi);y=r*u;z=r*Math.sqrt(1-u*u)*Math.sin(phi);break;}
   default:positions.set(n.id,coordinates(n));continue;
  }
  positions.set(n.id,{x,y,z});
 }
 return positions;
}
export function blendPositions(from,to,t){const result=new Map();for(const [id,b] of to){const a=from.get(id)||b;result.set(id,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});}return result;}
