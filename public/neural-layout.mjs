// Layout only: membership determines proximity, never creates a relation.
export function neuralLayout(nodes,labels={}){
 const byId=new Map(nodes.map(n=>[n.id,n])),groups=new Map();
 for(const n of nodes){
  const key=n.type==='project'?'p:'+n.id:n.project_id?'p:'+n.project_id:'t:'+n.type;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(n);
 }
 const clusters=[...groups].map(([key,members])=>{
  members.sort((a,b)=>a.id.localeCompare(b.id));
  const project=key.startsWith('p:')?byId.get(key.slice(2)):null;
  return {key,members,hub:project?.id,label:project?.title||(key.startsWith('t:')?labels[key.slice(2)]||key.slice(2):'Projet non chargé'),radius:Math.sqrt(members.length)*.13+.20};
 }).sort((a,b)=>b.radius-a.radius||a.key.localeCompare(b.key));
 // Deterministic circular packing, with a bounded angular search per ring.
 const placed=[],positions=new Map(),gold=Math.PI*(3-Math.sqrt(5));
 const shelf=clusters.length>100,side=Math.sqrt(clusters.reduce((sum,c)=>sum+(c.radius*2+.16)**2,0));
 let sx=0,sy=0,rowHeight=0;
 for(const c of clusters){
  let x=0,y=0;
  if(shelf){
   const d=c.radius*2+.16;if(sx+d>side&&sx>0){sx=0;sy+=rowHeight;rowHeight=0;}
   x=sx+c.radius-side/2;y=sy+c.radius-side/2;sx+=d;rowHeight=Math.max(rowHeight,d);
  }else if(placed.length){
   // Try points on a slowly expanding spiral. Spatially separated clusters.
   const step=Math.max(.10,c.radius*.24);
   for(let i=1;i<=20000;i++){
    const r=step*Math.sqrt(i),a=i*gold;
    x=r*Math.cos(a);y=r*Math.sin(a);
    if(placed.every(p=>Math.hypot(x-p.x,y-p.y)>=c.radius+p.radius+.16))break;
    // Guaranteed non-overlapping fallback outside the existing bounds.
    if(i===20000){x=Math.max(...placed.map(p=>p.x+p.radius))+c.radius+.16;y=0;}
   }
  }
  c.x=x;c.y=y;placed.push(c);
  const rest=c.members.filter(n=>n.id!==c.hub);
  if(c.hub)positions.set(c.hub,{x,y,z:0});
  rest.forEach((n,i)=>{
   const a=(i+1)*gold,r=(c.radius-.10)*Math.sqrt((i+(c.hub?1:.45))/Math.max(1,rest.length));
   positions.set(n.id,{x:x+r*Math.cos(a),y:y+r*Math.sin(a),z:0});
  });
 }
 // Normalize to view coordinates (same scale for both axes).
 const extent=Math.max(1,...placed.map(c=>Math.hypot(c.x,c.y)+c.radius+.18));
 const scale=1.27/extent;
 for(const p of positions.values()){p.x*=scale;p.y*=scale;}
 for(const c of placed){c.x*=scale;c.y*=scale;c.radius*=scale;}
 return {positions,clusters:placed};
}
export function neuralPoint(p,c,w,h){
 const scale=Math.min(w,h)*.34*c.zoom;
 return {x:w/2+(p.x-c.target.x)*scale,y:h/2+(p.y-c.target.y)*scale,scale,depth:3};
}

// Fictional, deterministic illustration for the unauthenticated opening only.
// Each segment grows after its parent, with alternating organic branches.
export function introBranches(){
 const branches=[],palette=['#9bd899','#f5ce70','#89bbed','#bdabed','#eea0c4','#d2d4df'];
 function add(x,y,a,len,start,duration,color,r=2){
  const end={x:x+Math.cos(a)*len,y:y+Math.sin(a)*len};
  branches.push({x,y,x2:end.x,y2:end.y,start:start*.83,duration:duration*.83,color,r});
  return end;
 }
 for(let i=0;i<6;i++){
  const a=-Math.PI/2+i*Math.PI/3, color=palette[i],start=.04+i*.035;
  const hub=add(0,0,a,.48,start,.22,color,4);
  for(let j=0;j<7;j++){
   const dir=a+(j-3)*.40,begin=start+.23+j*.025;
   const tip=add(hub.x,hub.y,dir,.18+.025*(j%3),begin,.20,color,2.4);
   for(let k=0;k<8;k++){
    const endAngle=dir+(k-3.5)*.24;
    add(tip.x,tip.y,endAngle,.09+.025*(k%3),begin+.20+k*.012,.15,color,1.3);
   }
  }
 }
 return branches;
}
export function growthProgress(branch,t){return Math.max(0,Math.min(1,(t-branch.start)/branch.duration));}
