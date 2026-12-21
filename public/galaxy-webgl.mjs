// Local procedural renderer; no textures, external services or private data transfer.
export const BACKGROUND_VERTEX=`attribute vec2 a_quad; varying vec2 uv; void main(){uv=a_quad;gl_Position=vec4(a_quad,0.,1.);}`;
export const BACKGROUND_FRAGMENT=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv; uniform vec2 resolution; uniform float time; uniform vec2 origin; uniform float zoom;
float rand(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
float fbm(vec2 p){return .52*noise(p)+.26*noise(p*2.03)+.13*noise(p*4.11)+.065*noise(p*8.21);}
void main(){
 vec2 p=(uv-origin)*resolution/min(resolution.x,resolution.y);
 vec2 q=vec2(.91*p.x+.41*p.y,-.41*p.x+.91*p.y);
 float r=length(p),angle=atan(q.y,q.x+.00001);
 float n=fbm(q*3.8+vec2(time*.006,0.)), filament=fbm(q*10.+n*3.);
 // Layered dust and a broad curved galactic plane, not interactive records.
 float plane=exp(-abs(q.y+sin(q.x*2.)*.15)*3.1);
 float arm=pow(.5+.5*cos(angle*2.-length(q)*5.5+n*3.),4.);
 float cloud=pow(max(0.,n-.19),1.9)*exp(-r*.58);
 float lane=1.-smoothstep(.36,.66,filament);
 vec3 col=vec3(.003,.005,.012)+cloud*(vec3(.12,.19,.38)+plane*arm*vec3(.62,.27,.10))*3.5;
 col+=plane*cloud*lane*vec3(.20,.22,.35);
 float scale=clamp(zoom/1.55,.65,2.4);
 float dr=length(vec2(q.x,q.y*3.35));
 float disk=exp(-abs(dr-.24*scale)*31./scale)*(.25+.75*filament);
 float corona=exp(-abs(r-.105*scale)*95./scale);
 col+=disk*vec3(1.,.39,.12)*1.65+corona*vec3(1.,.68,.37)*.80;
 float hole=1.-smoothstep(.091*scale,.108*scale,r);
 col*=1.-hole*.997;
 // Two static scales, tiny distant suns. No data-sized star is drawn here.
 vec2 grid=(uv+1.)*resolution/5.;float seed=rand(floor(grid));
 float star=step(.987,seed)*exp(-length(fract(grid)-.5)*9.)*(1.-hole);
 vec2 grid2=(uv+1.)*resolution/17.;float seed2=rand(floor(grid2)+11.);
 float star2=step(.973,seed2)*exp(-length(fract(grid2)-.5)*19.)*(1.-hole);
 col+=star*vec3(.57,.70,.95)*.62+star2*vec3(.92,.81,.65)*.78;
 col*=1.-.34*smoothstep(.65,1.75,length(uv));
 gl_FragColor=vec4(1.-exp(-col*1.4),1.);

}`;
export const GRAPH_VERTEX=`attribute vec3 a_pos; attribute vec3 a_color; attribute float a_size; attribute float a_selected; attribute float a_phase;
uniform vec3 target; uniform vec2 angles; uniform vec2 resolution; uniform float zoom; uniform float dpr;
varying vec3 color; varying float phase; varying float selected;
void main(){vec3 p=a_pos-target;float co=cos(angles.x),si=sin(angles.x),ct=cos(angles.y),st=sin(angles.y);
float x=p.x*co-p.z*si,z=p.x*si+p.z*co,yy=p.y*ct-z*st,zz=p.y*st+z*ct;
float depth=max(.25,3.+zz),scale=min(resolution.x,resolution.y)*.98*zoom/depth;
gl_Position=vec4(2.*x*scale/resolution.x,-2.*yy*scale/resolution.y,0.,1.);
gl_PointSize=min(50.*dpr,max(8.*dpr,2.*(3.+a_size*1.6)*(3./depth)*sqrt(zoom)*dpr))*(1.+a_selected*.3);
color=a_color;phase=a_phase;selected=a_selected;
}`;
export const STAR_FRAGMENT=`precision mediump float; varying vec3 color; varying float phase; varying float selected;uniform float time;
void main(){vec2 p=gl_PointCoord-.5;float r=length(p);if(r>.5)discard;float glow=exp(-r*r*24.)*.45,core=exp(-r*r*115.);float rays=exp(-min(abs(p.x),abs(p.y))*120.)*exp(-r*12.)*.33;float ring=selected*exp(-abs(r-.40)*70.);float pulse=phase*exp(-abs(r-.30-.07*sin(time*3.))*46.)*.55;
gl_FragColor=vec4(mix(color,vec3(1.),core*.9)+ring*.7,clamp(glow+core+rays+ring+pulse,0.,1.));}`;
export const LINE_FRAGMENT=`precision mediump float;varying vec3 color;varying float phase;uniform float suggested;
void main(){if(suggested>.5&&fract(phase*14.)>.55)discard;gl_FragColor=vec4(color,mix(.32,.43,suggested));}`;
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);}
export function buildGeometry(scene,positions,colors,selectedId,newIds=new Set()){
 const stars=[],confirmed=[],suggested=[];
 for(const n of scene.nodes){const p=positions.get(n.id);if(!p)continue;stars.push(p.x,p.y,p.z,...rgb(colors[n.type]||'#ffffff'),n.importance||1,Number(n.id===selectedId),Number(newIds.has(n.id)));}
 for(const e of scene.edges){if(!['confirmed','suggested'].includes(e.status))continue;const a=positions.get(e.source_id),b=positions.get(e.target_id);if(!a||!b)continue;const s=e.status==='suggested',out=s?suggested:confirmed,c=s?[.47,.65,1]:[1,.49,.21];out.push(a.x,a.y,a.z,...c,1,0,0,b.x,b.y,b.z,...c,1,0,1);}
 return {stars:new Float32Array(stars),confirmed:new Float32Array(confirmed),suggested:new Float32Array(suggested)};
}
export function renderSize(w,h,dpr=1,eco=false){const d=Math.min(dpr,eco?1:1.3,Math.sqrt((eco?720000:1100000)/Math.max(1,w*h)));return {width:Math.max(1,Math.round(w*d)),height:Math.max(1,Math.round(h*d)),dpr:d};}
export function createWebGLRenderer(canvas){
 let gl;try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});}catch{return null;}
 if(!gl?.createShader)return null;
 const shaders=[],programs=[],buffers=[];
 const dispose=()=>{for(const b of buffers)gl.deleteBuffer(b);for(const p of programs)gl.deleteProgram(p);for(const s of shaders)gl.deleteShader(s);};
 try{
  function shader(type,source){const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader');return s;}
  function program(v,f){const p=gl.createProgram();programs.push(p);gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Programme');return p;}
  const bg=program(BACKGROUND_VERTEX,BACKGROUND_FRAGMENT),star=program(GRAPH_VERTEX,STAR_FRAGMENT),line=program(GRAPH_VERTEX,LINE_FRAGMENT);
  const buffer=()=>{const b=gl.createBuffer();buffers.push(b);return b;};const quad=buffer(),sets={stars:buffer(),confirmed:buffer(),suggested:buffer()},counts={};
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const uniform=(p,n)=>gl.getUniformLocation(p,n);
  const attr=(p,n,size,stride,offset,enabled)=>{const a=gl.getAttribLocation(p,n);if(a<0)return;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,stride,offset);enabled.push(a);};
  const disable=a=>a.forEach(x=>gl.disableVertexAttribArray(x));
  return {dispose,setScene(geometry){for(const k of Object.keys(sets)){gl.bindBuffer(gl.ARRAY_BUFFER,sets[k]);gl.bufferData(gl.ARRAY_BUFFER,geometry[k],gl.STATIC_DRAW);counts[k]=geometry[k].length/9;}},
   draw({camera,width,height,dpr,time,origin}){
    gl.viewport(0,0,width,height);gl.disable(gl.BLEND);gl.useProgram(bg);gl.bindBuffer(gl.ARRAY_BUFFER,quad);const a=[];attr(bg,'a_quad',2,0,0,a);
    gl.uniform2f(uniform(bg,'resolution'),width,height);gl.uniform2f(uniform(bg,'origin'),origin.x,origin.y);gl.uniform1f(uniform(bg,'time'),time);gl.uniform1f(uniform(bg,'zoom'),camera.zoom);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);disable(a);
    gl.enable(gl.BLEND);
    for(const k of ['confirmed','suggested','stars']){if(!counts[k])continue;const isStar=k==='stars',p=isStar?star:line,attrs=[];gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,sets[k]);
     for(const [name,size,offset] of [['a_pos',3,0],['a_color',3,12],['a_size',1,24],['a_selected',1,28],['a_phase',1,32]])attr(p,name,size,36,offset,attrs);
     const t=camera.target||{x:0,y:0,z:0};gl.uniform3f(uniform(p,'target'),t.x,t.y,t.z);gl.uniform2f(uniform(p,'angles'),camera.yaw,camera.pitch);gl.uniform2f(uniform(p,'resolution'),width,height);gl.uniform1f(uniform(p,'zoom'),camera.zoom);gl.uniform1f(uniform(p,'dpr'),dpr);gl.uniform1f(uniform(p,'time'),time);gl.uniform1f(uniform(p,'suggested'),Number(k==='suggested'));
     gl.blendFunc(gl.SRC_ALPHA,isStar?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(isStar?gl.POINTS:gl.LINES,0,counts[k]);disable(attrs);
    }
   }};
 }catch{dispose();return null;}
}
