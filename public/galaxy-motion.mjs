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
