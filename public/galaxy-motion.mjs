// Adapted from LARP Studio. Optical particles never enter the graph or hit testing.
export function easeMorph(ms){
 const t=Math.max(0,Math.min(1,ms/1250));
 return t*t*(3-2*t);
}
export function cameraAt(a,b,t){
 const mix=(x,y)=>x+(y-x)*t;
 return {yaw:mix(a.yaw,b.yaw),pitch:mix(a.pitch,b.pitch),zoom:mix(a.zoom,b.zoom),
  target:{x:mix(a.target.x,b.target.x),y:mix(a.target.y,b.target.y),z:mix(a.target.z,b.target.z)}};
}
export function dustBetween(a,b,t){
 if(!a||a.length!==b.length||t>=1)return b;
 const out=new Float32Array(b.length);
 for(let i=0;i<b.length;i++)out[i]=a[i]+(b[i]-a[i])*t;
 return out;
}
export function particleField(){
 const N=9200,TAU=Math.PI*2;
 let seed=49283;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),gauss=()=>Math.sqrt(-2*Math.log(Math.max(rand(),1e-8)))*Math.cos(TAU*rand());
 const pts=Array.from({length:N},(_,i)=>({u:rand(),v:rand(),w:rand(),g:gauss(),h:gauss(),i}));
 const palette=[[.74,.56,1],[.38,.95,.94],[1,.65,.38],[.47,.65,1],[1,.65,.87]];
 const colors=new Float32Array(N*3),sizes=new Float32Array(N);
 for(const p of pts){let c=palette[Math.floor(p.u*5)];let k=.72+.28*p.v;colors.set(c.map(x=>x*k),p.i*3);sizes[p.i]=p.w>.995?5.2:p.w>.96?3.2:.78+p.w*1.35;}
 return function field(mode,nodes,positions){
 if(!nodes.length)return new Float32Array();
 const a=new Float32Array(N*9);
 const hubs=[...new Map(nodes.map(n=>[n.project_id||(n.type==='project'?n.id:'type:'+n.type),positions.get(n.id)])).values()];
 const rings=[...new Map(nodes.map(n=>[n.type,positions.get(n.id)])).values()];
 for(const p of pts){let {u,v,w,g,h,i}=p,x=0,y=0,z=0;
 const phi=TAU*v,beta=Math.acos(2*w-1),arm=i%4;
 if(mode==='galaxy'||mode==='cinematic'){
  const r=1.04*Math.pow(u,1.4),t=arm*TAU/4+r*5.7+.23*g/(.65+r);x=r*Math.cos(t)+.10*g;y=.15*h*(1-r/3);z=r*Math.sin(t)+.10*h;
  if(i%12===0){x=.42*g;y=.32*h;z=.4*Math.cos(phi)}
 }else if(mode==='sphere'||mode==='focus'){
  const radius=(mode==='sphere'?1.35:1.04)*(1+.045*g);x=radius*Math.sin(beta)*Math.cos(phi);y=radius*Math.cos(beta);z=radius*Math.sin(beta)*Math.sin(phi);
  if(i%11===0){x*=u;y*=u;z*=u;}
 }else if(mode==='neural'||mode==='command'){
  const c=hubs[i%hubs.length],r=mode==='command'?.93/Math.ceil(Math.sqrt(hubs.length)):.18;
  if(mode==='command'){
   x=c.x+r*Math.cos(phi)*Math.sin(beta);y=c.y+r*Math.cos(beta);z=c.z+r*Math.sin(phi)*Math.sin(beta);
  }else{
   const t=i%9===0?u:1;
   x=c.x*t+r*g*t;y=c.y*t+r*h*t;z=c.z*t+r*(v-.5)*2;
  }
 }else if(mode==='orbit'){
  const c=rings[i%rings.length],radius=Math.hypot(c.x,c.y,c.z)+.012*g;
  const tilt=Math.atan2(c.y*Math.sign(c.z),Math.abs(c.z));
  x=radius*Math.cos(phi);z=radius*Math.sin(phi);y=z*Math.sin(tilt)+.008*h;z*=Math.cos(tilt);
 }else if(mode==='matrix'){
  x=(i%43/42-.5)*2.4+.006*g;y=(v-.5)*2.35;z=(Math.floor(i/43)%7-3)*.10+.01*h;
 }else if(mode==='timeline'){
  const c=positions.get(nodes[i%nodes.length].id);
  x=c.x+.022*g;y=c.y+.045*h;z=c.z+.12*(v-.5);
 }
 const j=i*9;
 a[j]=x;a[j+1]=y;a[j+2]=z;
 a[j+3]=colors[i*3];a[j+4]=colors[i*3+1];a[j+5]=colors[i*3+2];
 a[j+6]=-sizes[i];a[j+8]=v;
 }
 return a;
 };
}
