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
 vec2 p=(gl_FragCoord.xy-resolution*.5)/min(resolution.x,resolution.y);p.y-=.10;
 float zoom=mix(.85,1.14,smoothstep(0.,1.,time));p/=zoom;
 float r=length(p);float horizon=.142;
 vec2 lens=p*(1.+.014/max(r*r,.013));
 float cloud=clouds(lens*6.+vec2(3.2,1.));
 vec3 col=vec3(.008,.009,.014)+vec3(.095,.105,.15)*pow(cloud,2.4);
 col+=stars(lens,74.)*.55+stars(lens+3.,151.)*.3+stars(lens+7.,38.)*.7;
 // Inclined accretion disk, turbulent differential rotation and Doppler-like bright side.
 float c=cos(.19),s=sin(.19);vec2 q=mat2(c,-s,s,c)*p;
 vec2 disk=vec2(q.x,q.y/.30);float d=length(disk);
 float angle=atan(disk.y,disk.x+0.00001);
 float turbulence=clouds(vec2(d*78.,angle*3.-time*5./max(d,.12)));
 float bands=.55+.45*sin(d*490.+turbulence*8.);
 float density=smoothstep(.15,.19,d)*(1.-smoothstep(.25,.49,d));
 float heat=density*(.28+bands*.35+turbulence*.7)*(.68+.32*cos(angle));
 vec3 hot=mix(vec3(.88,.16,.025),vec3(1.,.88,.61),clamp(heat*1.3,0.,1.));
 // Lensed rear arc above and below shadow, plus narrow photon-ring approximation.
 float halo=exp(-abs(r-horizon)*19.)*.12;
 float arcR=length(vec2(q.x,q.y*.86));
 float arc=exp(-abs(arcR-.17)*85.)*(.25+.75*abs(sin(atan(q.y,q.x+0.00001))))*(.5+.5*clouds(q*48.));
 float ring=exp(-abs(r-horizon)*300.);
 col+=vec3(.75,.23,.055)*halo+vec3(1.,.52,.17)*arc*1.15+hot*heat*2.3;
 if(r<horizon)col=vec3(.001);
 // Foreground material crosses the silhouette only on the near side.
 if(q.y<0. && d>.16)col+=hot*heat*1.05;
 col+=ring*vec3(1.,.67,.33)*.95;
 col=1.-exp(-col*1.35);col*=1.-.40*smoothstep(.25,1.1,r);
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
 float rim=pow(1.-abs(n.z),2.);color=tint*(.32+.67*diff)+vec3(.29,.12,.034)*rim;
 gl_Position=vec4((projected+vec2(0.,.10))*2./aspect,clamp(v.z*.35,-.95,.95),1.);}
`;
export const OBJECT_FRAGMENT=`precision mediump float;varying vec3 color;varying float depth;varying vec2 projected;uniform float fade;uniform float zoom;
void main(){if(depth>0. && length(projected)<.142*zoom)discard;gl_FragColor=vec4(color,fade);}`;
export function trajectory(t,i){
 const p=Math.max(0,Math.min(1,t)),angle=i*2.399963+p*8.4,r=(.62+(i%5)*.11)*(1-p)**1.4;
 return {center:[Math.cos(angle)*r,Math.sin(angle)*r*.58,Math.sin(angle)*r*.95],rotation:[i*.8+p*5,i*.42+p*7,angle*.9],size:(.063+(i%3)*.008)*(1-p)**.55,fade:Math.min(1,p*9,(1-p)*9)};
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
  for(let i=0;i<5;i++)box(.63,0,-.12+i*.06,.015,1.48,.012,ink);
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
