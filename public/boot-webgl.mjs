// Local procedural cinematic. Units are normalized to the shorter viewport side.
export const SPACE_VERTEX=`attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}`;
export const SPACE_FRAGMENT=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 resolution;uniform float time;
float hash(vec2 p){vec2 q=fract(p*vec2(.1031,.11369));q+=dot(q,q.yx+19.19);return fract((q.x+q.y)*q.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float clouds(vec2 p){return noise(p)*.57+noise(p*2.08)*.27+noise(p*4.31)*.12+noise(p*8.6)*.04;}
vec3 stars(vec2 p,float scale){vec2 q=p*scale,i=floor(q),f=fract(q)-.5;float h=hash(i),v=exp(-dot(f,f)*75.)*step(.91,h);return v*mix(vec3(.58,.68,.85),vec3(1.,.88,.72),hash(i+9.));}
void main(){
 vec2 screen=(gl_FragCoord.xy-resolution*.5)/min(resolution.x,resolution.y);
 screen.y-=.10;
 float zoom=mix(.85,1.14,smoothstep(0.,1.,time));
 vec2 p=screen/zoom;
 float r=length(p),horizon=.142;
 // Lens the background around the shadow. Layered star fields remain decorative.
 vec2 lens=p*(1.+.017/max(r*r,.017));
 float dust=clouds(lens*4.+vec2(4.1,2.7));
 vec3 col=vec3(.004,.006,.011)+vec3(.09,.105,.15)*pow(dust,3.);
 col+=stars(lens,69.)*.62+stars(lens+3.,139.)*.36+stars(lens+7.,31.)*.82;
 // Accretion material in a tilted disk; Kepler-like differential rotation.
 float c=cos(.24),s=sin(.24);vec2 q=mat2(c,-s,s,c)*p;
 vec2 disk=vec2(q.x,q.y/.265);float d=length(disk);
 float angle=atan(disk.y,disk.x+0.00001);
 float turn=angle-time*2.7/pow(max(d,.12),.9);
 float flow=clouds(vec2(d*78.,turn*3.1));
 float bands=.5+.5*sin(d*360.+flow*12.+sin(turn*4.)*2.);
 float density=smoothstep(.15,.185,d)*(1.-smoothstep(.255,.49,d));
 float hotness=exp(-max(0.,d-.17)*5.5);
 float heat=density*(.16+bands*.35+flow*.67)*(.62+.38*cos(angle-.45));
 vec3 amber=mix(vec3(.82,.085,.014),vec3(1.,.80,.57),hotness);
 vec3 hot=mix(amber,vec3(1.,.96,.82),clamp(heat*hotness,0.,1.));
 // Bent far-side image arches above/below the circular shadow.
 float arcR=length(vec2(q.x,q.y*(q.y>0.?.81:1.04)));
 float arc=exp(-abs(arcR-.157)*110.)*(.30+.70*abs(sin(atan(q.y,q.x+.00001))))*(.45+.55*clouds(q*57.));
 float photon=exp(-abs(r-horizon)*380.);
 float corona=exp(-abs(r-horizon)*22.)*.14;
 col+=vec3(.78,.20,.035)*corona+vec3(1.,.43,.12)*arc*1.6+hot*heat*2.8;
 if(r<horizon)col=vec3(.0006);
 if(q.y<0. && d>.155)col+=hot*heat*1.25;
 col+=photon*vec3(1.,.71,.39)*1.5;
 col=1.-exp(-col*1.48);col*=1.-.48*smoothstep(.3,1.0,r);
 // Soft reveal and closing exposure, synchronized with the object procession.
 col*=mix(.45,1.,smoothstep(0.,.12,time))*(1.-.80*smoothstep(.88,1.,time));
 gl_FragColor=vec4(col,1.);

}`;
export const OBJECT_VERTEX=`
attribute vec3 position;attribute vec3 normal;attribute vec3 tint;
uniform vec3 center;uniform vec3 rotation;uniform float size;uniform vec2 aspect;
varying vec3 color;varying float depth;varying vec2 projected;
vec3 rot(vec3 p){float a=rotation.x,b=rotation.y,c=rotation.z;
 p.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.yz;
 p.xz=mat2(cos(b),-sin(b),sin(b),cos(b))*p.xz;
 p.xy=mat2(cos(c),-sin(c),sin(c),cos(c))*p.xy;return p;}
void main(){vec3 v=center+rot(position)*size;float perspective=1./(1.+v.z*.48);
 projected=v.xy*perspective;depth=v.z;
 vec3 n=rot(normal);float diff=max(0.,dot(n,normalize(vec3(-.6,.8,-1.))));
 float rim=pow(1.-abs(n.z),2.);float spec=pow(max(0.,dot(n,normalize(vec3(-.2,.35,-1.)))),18.);
 color=tint*(.28+.70*diff)+vec3(.36,.15,.045)*rim+vec3(.40,.27,.15)*spec;
 gl_Position=vec4((projected+vec2(0.,.10))*2./aspect,clamp(v.z*.35,-.95,.95),1.);}
`;
export const OBJECT_FRAGMENT=`precision mediump float;varying vec3 color;varying float depth;varying vec2 projected;uniform float fade;uniform float zoom;
void main(){if(depth>0. && length(projected)<.142*zoom)discard;gl_FragColor=vec4(color,fade);}`;
export function trajectory(t,i){
 const p=Math.max(0,Math.min(1,t)),angle=i*2.399963+p*4.8+p*p*4.2,r=(.58+(i%5)*.12)*(1-p)**1.42;
 return {center:[Math.cos(angle)*r,Math.sin(angle)*r*.58,Math.sin(angle)*r*.95],rotation:[i*.8+p*3.2,i*.42+p*5.7,angle*.9],size:(.075+(i%3)*.010)*(1-p)**.62,fade:Math.min(1,p*9,(1-p)*9)};
}
const ivory=[.76,.79,.82],metal=[.26,.29,.34],orange=[.87,.35,.08],ink=[.10,.12,.15];
// Cuboids with independent face normals, real thickness and raised inlay details.
export function mesh(type){
 const vertices=[];
 function box(x,y,z,w,h,d,col){
  const pts=Array.from({length:8},(_,i)=>[x+(i&1?1:-1)*w/2,y+(i&2?1:-1)*h/2,z+(i&4?1:-1)*d/2]);
  for(const [ids,n] of [[[0,2,3,1],[0,0,-1]],[[4,5,7,6],[0,0,1]],[[0,4,6,2],[-1,0,0]],[[1,3,7,5],[1,0,0]],[[0,1,5,4],[0,-1,0]],[[2,6,7,3],[0,1,0]]]){
   for(const j of [0,1,2,0,2,3])vertices.push(...pts[ids[j]],...n,...col);
  }
 }
 if(type===0){ // bound volume, stacked paper and two covers
  box(0,0,0,1.25,1.65,.3,ivory);box(0,0,-.19,1.37,1.76,.08,metal);box(0,0,.19,1.37,1.76,.08,metal);box(-.66,0,0,.15,1.76,.46,orange);
  for(let i=0;i<8;i++)box(.63,0,-.14+i*.039,.013,1.48,.006,ink);
  box(.1,.36,-.238,.7,.08,.018,orange);box(.1,.18,-.238,.42,.045,.018,ivory);
 }else if(type===1){ // conversation card with embossed bubbles
  box(0,0,0,1.6,1.08,.16,metal);box(-.13,-.52,0,.26,.23,.16,metal);
  for(let i=0;i<3;i++)box(-.42+i*.42,.03,-.11,.16,.16,.06,i===2?orange:ivory);
 }else{ // layered document stack
  box(.09,-.08,.06,1.08,1.48,.10,metal);box(0,0,-.04,1.08,1.48,.1,ivory);
  box(-.23,.46,-.105,.36,.10,.018,orange);
  for(let i=0;i<5;i++)box(-.06,.22-i*.17,-.105,.72-(i===4?.26:0),.043,.018,ink);
 }
 return new Float32Array(vertices);
}
export function createBootRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)return null;
 const resources=[];
 function shader(type,source){const s=gl.createShader(type);resources.push(()=>gl.deleteShader(s));gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('boot shader');return s;}
 function program(v,f){const p=gl.createProgram();resources.push(()=>gl.deleteProgram(p));gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('boot program');return p;}
 function buffer(data){const b=gl.createBuffer();resources.push(()=>gl.deleteBuffer(b));gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;}
 function dispose(){for(const release of resources.splice(0).reverse())release();}
 try{
  const space=program(SPACE_VERTEX,SPACE_FRAGMENT),obj=program(OBJECT_VERTEX,OBJECT_FRAGMENT),quad=buffer(new Float32Array([-1,-1,1,-1,-1,1,1,1]));
  const meshes=[0,1,2].map(type=>{const data=mesh(type);return {buf:buffer(data),count:data.length/9};});
  const u=(p,n)=>gl.getUniformLocation(p,n),a=(p,n)=>gl.getAttribLocation(p,n);
  const pos=a(space,'position'),res=u(space,'resolution'),time=u(space,'time');
  const attrs=['position','normal','tint'].map(n=>a(obj,n)),uniforms=Object.fromEntries(['center','rotation','size','aspect','fade','zoom'].map(n=>[n,u(obj,n)]));
  return {dispose,draw(p){
   if(gl.isContextLost())return false;
   const w=canvas.width,h=canvas.height,m=Math.min(w,h);if(!m)return true;
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   gl.useProgram(space);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.uniform2f(res,w,h);gl.uniform1f(time,p);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(pos);
   gl.useProgram(obj);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform2f(uniforms.aspect,w/m,h/m);gl.uniform1f(uniforms.zoom,.85+.29*p*p*(3-2*p));
   const objects=[];for(let i=0;i<27;i++){const t=(p-(i%9)*.055)/.50;if(t>0&&t<1)objects.push({...trajectory(t,i),type:i%3});}
   objects.sort((a,b)=>b.center[2]-a.center[2]);
   for(const o of objects){const mesh=meshes[o.type];gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buf);attrs.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,3,gl.FLOAT,false,36,i*12);});gl.uniform3fv(uniforms.center,o.center);gl.uniform3fv(uniforms.rotation,o.rotation);gl.uniform1f(uniforms.size,o.size);gl.uniform1f(uniforms.fade,o.fade);gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
   attrs.forEach(v=>gl.disableVertexAttribArray(v));return true;
  }};
 }catch{dispose();return null;}
}
