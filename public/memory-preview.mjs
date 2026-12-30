import {neuralLayout} from './neural-layout.mjs';
import {COLORS,LABELS,visibleGraph} from './galaxy.mjs';

// A bounded, static overview of the same authenticated graph. No invented points.
export function previewGeometry(data){
 const scene=visibleGraph(data),{positions}=neuralLayout(scene.nodes,LABELS);
 return {nodes:scene.nodes.map(n=>({...positions.get(n.id),id:n.id,type:n.type,importance:n.importance})),edges:scene.edges,partial:data.partial};
}
export function drawMemoryPreview(canvas,data){
 const graph=previewGeometry(data);
 const ctx=canvas.getContext?.('2d');if(!ctx)return false;
 const w=canvas.width=680,h=canvas.height=520;
 ctx.clearRect(0,0,w,h);
 if(!graph.nodes.length)return true;
 const scale=Math.min(w,h)*.365,points=new Map(graph.nodes.map(n=>[n.id,{...n,x:w/2+n.x*scale,y:h/2+n.y*scale}]));
 ctx.lineWidth=1.1;ctx.strokeStyle='#a99cf470';ctx.beginPath();
 for(const e of graph.edges){const a=points.get(e.source_id),b=points.get(e.target_id);if(a&&b){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}}
 ctx.stroke();
 for(const n of points.values()){
  const color=COLORS[n.type]||'#e4e6eb',r=n.type==='project'?5:2.5+Math.min(5,Math.max(1,n.importance||1))*.35;
  const glow=ctx.createRadialGradient(n.x,n.y,0,n.x,n.y,r*4);
  glow.addColorStop(0,color+'c0');glow.addColorStop(.28,color+'70');glow.addColorStop(1,color+'00');
  ctx.fillStyle=glow;ctx.fillRect(n.x-r*4,n.y-r*4,r*8,r*8);
  ctx.beginPath();ctx.arc(n.x,n.y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 }
 return true;
}
