import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coordinates,projectPoint,visibleGraph,collectGalaxy} from '../public/galaxy.mjs';
test('Galaxie : coordonnées stables, profondeur et caméra 3D/2D',()=>{
 const n={id:'a',type:'project'},c=coordinates(n);assert.deepEqual(c,coordinates(n));assert.notDeepEqual(c,coordinates({id:'b'}));assert.ok(Object.values(c).every(Number.isFinite));
 const cam={yaw:.22,pitch:1,zoom:1,flat:false},a=projectPoint(c,cam,400,600),b=projectPoint(c,{...cam,yaw:1.6},400,600);assert.notDeepEqual(a,b);assert.ok(a.depth>0);assert.equal(projectPoint(c,{...cam,flat:true},400,600).depth,3);
});
test('Galaxie : filtres, suggestions distinctes, aucun lien inventé',()=>{
 const data={nodes:[{id:'a',title:'Alpha',type:'project'},{id:'b',title:'Beta',type:'knowledge'}],edges:[{id:'1',source_id:'a',target_id:'b',status:'confirmed'},{id:'2',source_id:'a',target_id:'b',status:'suggested'},{id:'3',source_id:'a',target_id:'b',status:'rejected'},{id:'4',source_id:'a',target_id:'missing',status:'confirmed'}]};
 assert.equal(visibleGraph(data).edges.length,1);assert.equal(visibleGraph(data,{suggestions:true}).edges.length,2);assert.equal(visibleGraph(data,{type:'project'}).nodes.length,1);assert.equal(visibleGraph(data,{query:'Beta'}).edges.length,0);
});
test('Galaxie : pagination jusqu’à 3000 fiches, bornes et vérification de révision',async()=>{
 const nodes=Array.from({length:3001},(_,i)=>({id:String(i).padStart(4,'0'),type:'note',title:'Fixture '+i})),edges=[{id:'e',source_id:'0000',target_id:'3000',status:'confirmed'}];let calls=0;
 const request=async path=>{calls++;const u=new URL('https://fixture/'+path).searchParams,kind=u.get('kind'),list=(kind==='nodes'?nodes:edges).filter(n=>n.id>u.get('after')),size=Number(u.get('limit'));return {kind,revision:'r',rows:list.slice(0,size),next:list.length>size?list[size-1].id:null};};
 const data=await collectGalaxy(request);assert.equal(data.nodes.length,3000);assert.equal(data.edges.length,0);assert.equal(data.partial,true);assert.equal(calls,11);
 await assert.rejects(collectGalaxy(async path=>{const p=await request(path);return {...p,revision:path.includes('revision=')?'changed':'r'};}),/incohérente/);
});
test('Galaxie : harnais Canvas, dessin, boutons et ouverture de fiche',async()=>{
 const {mountGalaxy}=await import('../public/galaxy.mjs');
 let frames=new Map(),seq=0,strokes=0,draws=0,cleared=0,opened='';
 const gradient={addColorStop(){}};
 const ctx={setTransform(){},clearRect(){cleared++},createRadialGradient(){return gradient},fillRect(){},beginPath(){},setLineDash(){},moveTo(){},lineTo(){},stroke(){strokes++},drawImage(){draws++},fill(){draws++},arc(){},fillText(){}};
 const win={devicePixelRatio:2,requestAnimationFrame(fn){const id=++seq;frames.set(id,fn);return id},cancelAnimationFrame(id){frames.delete(id)},addEventListener(){},removeEventListener(){}};
 class E{constructor(tag){this.tagName=tag;this.children=[];this.style={};this.handlers={};this.value='';this.textContent='';this.ownerDocument=doc;this.className='';this.attrs={};}append(...xs){this.children.push(...xs)}replaceChildren(...xs){this.children=xs}setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){this.handlers[k]=f}getContext(){return ctx}getBoundingClientRect(){return {width:430,height:600,left:0,top:0}}}
 const doc={defaultView:win,createElement:t=>new E(t)},root=new E('div');
 const nodes=[{id:'a',title:'Alpha',type:'project',importance:3},{id:'b',title:'Beta',type:'knowledge',importance:4}];
 const cleanup=mountGalaxy(root,{nodes,edges:[{id:'x',source_id:'a',target_id:'b',status:'confirmed',type:'test'}],partial:false},id=>opened=id);
 function find(r,t){if(r.textContent===t)return r;return r.children.map(c=>find(c,t)).find(Boolean);}
 function tick(time=0){const pending=[...frames.values()];frames.clear();for(const f of pending)f(time);}
 tick();assert.equal(draws,2);assert.ok(strokes>0);assert.ok(cleared>0);
 find(root,'Vue 3D').handlers.click();tick();assert.ok(find(root,'Carte neuronale'));
 find(root,'Carte neuronale').handlers.click();tick();assert.ok(find(root,'Vue 3D'));
 find(root,'Alpha · Projets').handlers.click();tick();find(root,'Ouvrir la fiche').handlers.click();assert.equal(opened,'a');
 cleanup();assert.equal(frames.size,0);
 const second=new E('div');const stop=mountGalaxy(second,{nodes,edges:[],partial:false},()=>{},{initialView:'3d'});assert.ok(find(second,'Carte neuronale'));tick();stop();assert.equal(frames.size,0);
 let viewChange;
 win.IntersectionObserver=class{constructor(fn){viewChange=fn}observe(){}disconnect(){}};
 const studio=new E('div');const stopStudio=mountGalaxy(studio,{nodes:[...nodes,{id:'c',title:'Gamma',type:'note',importance:1}],edges:[{source_id:'a',target_id:'b',status:'confirmed',type:'fixture'}],partial:true},id=>opened=id,{initialView:'3d',studio:true,compact:true});
 assert.equal(find(studio,'✳ Galaxy 3D').attrs['aria-pressed'],'true');assert.ok(find(studio,'Pause'));tick();
 find(studio,'⌘ Neural').handlers.click();tick();assert.equal(find(studio,'⌘ Neural').attrs['aria-pressed'],'true');
 for(const label of ['◉ Sphere','◎ Orbit','▦ Matrix','◈ Command Center','≋ Timeline','⊙ Focus']){
  const b=find(studio,label);assert.ok(b);b.handlers.click();tick();assert.equal(b.attrs['aria-pressed'],'true');}
 find(studio,'Alpha · Projets').handlers.click();tick();
 const count=studio.children.find(x=>x.className==='galaxy-count');assert.match(count.textContent,/2 fiche\(s\).*1 lien.*3 fiches chargées/);
 assert.ok(find(studio,'Gamma · Notes'));find(studio,'Gamma · Notes').handlers.click();tick();assert.match(count.textContent,/1 fiche\(s\).*0 lien/);
 viewChange([{isIntersecting:false}]);assert.equal(frames.size,0);
 viewChange([{isIntersecting:true}]);assert.equal(frames.size,1);
 find(studio,'Carte neuronale').handlers.click();tick();assert.ok(find(studio,'Vue 3D'));
 find(studio,'Vue 3D').handlers.click();tick();
 const cinematic=find(studio,'▷ Cinematic');cinematic.handlers.click();assert.equal(cinematic.attrs['aria-pressed'],'true');
 const stage=studio.children.find(x=>x.className==='galaxy-stage');assert.equal(stage.attrs['data-projection'],'galaxy');
 for(let i=1;i<=70;i++)tick(i*100);assert.equal(stage.attrs['data-projection'],'neural');
 find(studio,'Pause').handlers.click();tick(8000);assert.equal(frames.size,0);
 find(studio,'✳ Galaxy 3D').handlers.click();tick();assert.equal(find(studio,'✳ Galaxy 3D').attrs['aria-pressed'],'true');assert.match(count.textContent,/3 fiche\(s\)/);
 find(studio,'Immersion').handlers.click();assert.match(studio.className,/galaxy-immersive/);
 find(studio,'Quitter l’immersion').handlers.click();assert.doesNotMatch(studio.className,/galaxy-immersive/);
 find(studio,'Alpha · Projets').handlers.click();find(studio,'Ouvrir la fiche').handlers.click();assert.equal(opened,'a');
 find(studio,'Définir comme départ').handlers.click();
 find(studio,'Beta · Connaissances').handlers.click();
 find(studio,'Définir comme arrivée').handlers.click();
 find(studio,'Afficher le chemin').handlers.click();tick();
 assert.match(count.textContent,/2 fiche\(s\).*1 lien/);
 assert.ok(find(studio,'Chemin de connexions'));
 find(studio,'Effacer le chemin').handlers.click();tick();
 assert.match(count.textContent,/3 fiche\(s\)/);
 find(studio,'Définir comme départ').handlers.click();
 find(studio,'Gamma · Notes').handlers.click();
 find(studio,'Définir comme arrivée').handlers.click();
 find(studio,'Afficher le chemin').handlers.click();
 assert.ok(find(studio,'Aucun chemin confirmé dans les fiches chargées et filtrées. Chargement partiel.'));
 assert.match(count.textContent,/3 fiche\(s\)/);
 stopStudio();assert.equal(frames.size,0);
});
test('V0.14 : ciblage caméra, géométrie réelle et plafond de pixels',async()=>{
 const {buildGeometry,renderSize}=await import('../public/galaxy-webgl.mjs');
 const nodes=[{id:'a',type:'project',importance:5},{id:'b',type:'knowledge',importance:2}],pos=new Map(nodes.map(n=>[n.id,coordinates(n)]));
 const data={nodes,edges:[{source_id:'a',target_id:'b',status:'confirmed'},{source_id:'b',target_id:'a',status:'suggested'},{source_id:'a',target_id:'missing',status:'confirmed'}]};
 const g=buildGeometry(data,pos,{project:'#ff923f',knowledge:'#65d9ff'},'a',new Set(['b']));
 assert.equal(g.stars.length,18);assert.equal(g.stars[7],1);assert.equal(g.stars[17],1);assert.equal(g.confirmed.length,18);assert.equal(g.suggested.length,18);
 const p=projectPoint(pos.get('a'),{yaw:1,pitch:.8,zoom:3.1,target:pos.get('a')},430,700);assert.equal(p.x,215);assert.equal(p.y,350);
 for(const eco of [true,false]){const r=renderSize(1200,2400,3,eco);assert.ok(r.width*r.height<(eco?721000:1102000));assert.ok(r.dpr<=1.3);}
 assert.equal(buildGeometry({nodes:[],edges:[]},pos,{}).stars.length,0);
});
test('V0.14 : cycle de rendu WebGL et libération des ressources',async()=>{
 const {createWebGLRenderer,buildGeometry}=await import('../public/galaxy-webgl.mjs');
 const calls=[],deleted=[],uploads=[],uniforms=[];let id=0;
 const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,FLOAT:7,BLEND:8,TRIANGLE_STRIP:9,POINTS:10,LINES:11,SRC_ALPHA:12,ONE:13,ONE_MINUS_SRC_ALPHA:14,
 createShader:()=>++id,createProgram:()=>++id,createBuffer:()=>++id,getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(p,n)=>n==='a_quad'?0:1,getUniformLocation:()=>null,
 deleteBuffer:x=>deleted.push(x),deleteProgram:x=>deleted.push(x),deleteShader:x=>deleted.push(x),drawArrays:(...a)=>calls.push(a)};
 for(const name of ['shaderSource','compileShader','attachShader','linkProgram','bindBuffer','bufferData','enableVertexAttribArray','vertexAttribPointer','disableVertexAttribArray','viewport','disable','useProgram','uniform1f','uniform2f','uniform3f','enable','blendFunc'])gl[name]=()=>{};
 gl.bufferData=(target,data)=>uploads.push([...data]);gl.getUniformLocation=(p,n)=>n;gl.uniform1f=(n,v)=>uniforms.push([n,v]);
 const r=createWebGLRenderer({getContext:()=>gl});assert.ok(r);
 const nodes=[{id:'a',type:'note',importance:3},{id:'b',type:'project',importance:4}],p=new Map(nodes.map(n=>[n.id,coordinates(n)]));
 const graph={nodes,edges:[{source_id:'a',target_id:'b',status:'confirmed'},{source_id:'a',target_id:'b',status:'suggested'}]};
 const previous=new Map(nodes.map(n=>[n.id,{x:2,y:3,z:4}]));r.setScene(buildGeometry(graph,p,{}),buildGeometry(graph,previous,{}));
 assert.equal(uploads[1].length,24);assert.deepEqual(uploads[1].slice(9,12),[2,3,4]);
 r.draw({camera:{yaw:0,pitch:1,zoom:1},width:430,height:700,dpr:1,time:0,origin:{x:0,y:0},blend:.5,gallery:true});assert.ok(uniforms.some(([n,v])=>n==='blend'&&v===.5));assert.ok(uniforms.some(([n,v])=>n==='gallery'&&v===1));
 assert.deepEqual(calls,[[9,0,4],[11,0,2],[11,0,2],[10,0,2]]);r.setScene(buildGeometry({nodes:[],edges:[]},new Map(),{}));
 calls.length=0;
 r.draw({camera:{yaw:0,pitch:1,zoom:1},width:430,height:700,dpr:1,time:0,origin:{x:0,y:0}});
 assert.deepEqual(calls,[[9,0,4]]);
 r.dispose();assert.equal(deleted.length,13);
 assert.equal(createWebGLRenderer({getContext:()=>null}),null);
});
test('V0.15 : évolution de galaxie, fuseau Paris et liens actuels entre fiches retenues',async()=>{
 const {creationDay}=await import('../public/galaxy.mjs');
 assert.equal(creationDay('2026-12-20T23:30:00Z'),'2026-12-21');assert.equal(creationDay('invalid'),'');
 const data={nodes:[{id:'a',title:'A',type:'note',created_at:'2026-12-19T23:00:00Z'},{id:'b',title:'B',type:'skill',created_at:'2026-12-20T23:30:00Z'}],edges:[{source_id:'a',target_id:'b',status:'confirmed'}]};
 assert.equal(visibleGraph(data,{until:'2026-12-20'}).nodes[0].id,'a');assert.equal(visibleGraph(data,{until:'2026-12-20'}).edges.length,0);
 assert.equal(visibleGraph(data,{since:'2026-12-21'}).nodes[0].id,'b');assert.equal(visibleGraph(data,{until:'2026-12-21'}).edges.length,1);
});
test('Refonte visuelle : inertie bornée, freinage et limites de caméra',async()=>{
 const {orbitStep}=await import('../public/galaxy.mjs');const cam={yaw:0,pitch:1.55,flat:false};
 const v={x:.01,y:.01},next=orbitStep(cam,v,16);assert.ok(cam.yaw>0);assert.ok(cam.pitch<=Math.PI/2);assert.ok(next.x<v.x);
 const yaw=cam.yaw;orbitStep(cam,next,10000);assert.ok(cam.yaw-yaw<.5);
 const flat={yaw:0,pitch:1,flat:true};orbitStep(flat,v,16);assert.equal(flat.pitch,1);
});

test('LARP : aucun point ou lien ne dépasse les fiches visibles, coffre vide sans étoiles',async()=>{
 const {buildGeometry,BACKGROUND_FRAGMENT}=await import('../public/galaxy-webgl.mjs');
 const nodes=[{id:'a',type:'project',importance:3},{id:'b',type:'knowledge',importance:2}],positions=new Map(nodes.map(n=>[n.id,coordinates(n)]));
 const edges=[{source_id:'a',target_id:'b',status:'confirmed'},{source_id:'a',target_id:'a',status:'rejected'}];
 const filtered=buildGeometry({nodes:[nodes[0]],edges},positions,{});
 assert.equal(filtered.stars.length,9);assert.equal(filtered.confirmed.length,0);assert.equal(filtered.suggested.length,0);
 const empty=buildGeometry({nodes:[],edges},positions,{});
 assert.deepEqual([empty.stars.length,empty.confirmed.length,empty.suggested.length],[0,0,0]);
 assert.doesNotMatch(BACKGROUND_FRAGMENT,/float star|vec2 grid/);
});

test('Command Center : aperçu dessine une fois les fiches et les liens confirmés réels',async()=>{
 const {previewGeometry,drawMemoryPreview}=await import('../public/memory-preview.mjs');
 const nodes=[{id:'p',title:'Fixture projet',type:'project',importance:5},{id:'k',title:'Fixture savoir',type:'knowledge',project_id:'p',importance:3}];
 const edges=[{source_id:'p',target_id:'k',status:'confirmed'},{source_id:'k',target_id:'p',status:'suggested'},{source_id:'p',target_id:'absent',status:'confirmed'}];
 const data={nodes,edges,partial:true},g=previewGeometry(data);assert.equal(g.nodes.length,2);assert.equal(g.edges.length,1);assert.equal(g.partial,true);
 let points=0,links=0,cleared=0;
 const ctx={clearRect(){cleared++},beginPath(){},moveTo(){},lineTo(){links++},stroke(){},createRadialGradient(){return {addColorStop(){}}},fillRect(){},arc(){points++},fill(){}};
 const canvas={getContext:()=>ctx};
 assert.equal(drawMemoryPreview(canvas,data),true);assert.equal(canvas.width,680);assert.equal(canvas.height,520);assert.equal(points,2);assert.equal(links,1);
 drawMemoryPreview(canvas,{nodes:[],edges:[],partial:false});assert.equal(points,2);assert.equal(links,1);assert.equal(cleared,2);
 assert.equal(drawMemoryPreview({},data),false);
});

test('LARP Studio : projections déterministes, vraies dates, voisinage et coffre vide',async()=>{
 const {studioPositions,focusGraph,dateRange,blendPositions,STUDIO_MODES,CYCLE_MODES}=await import('../public/galaxy-layouts.mjs');
 const {hash}=await import('../public/galaxy.mjs');
 const nodes=[{id:'p',type:'project',title:'Projet fixture',created_at:'2026-12-01T00:00Z'},{id:'a',type:'knowledge',title:'Savoir fixture',project_id:'p',created_at:'2026-12-10T00:00Z'},{id:'z',type:'document',title:'Document fixture',created_at:'2026-12-20T00:00Z'},{id:'u',type:'note',title:'Note sans date'}];
 const graph={nodes,edges:[{source_id:'p',target_id:'a',status:'confirmed'},{source_id:'p',target_id:'z',status:'suggested'}]};
 assert.equal(STUDIO_MODES.length,9);assert.equal(CYCLE_MODES.length,7);
 const options={hash,coordinates,focusId:'p'},signatures=new Set();
 for(const mode of ['galaxy','sphere','orbit','matrix','command','timeline','focus']){
  const pos=studioPositions(graph,mode,options);assert.equal(pos.size,nodes.length);assert.deepEqual(pos,studioPositions({...graph,nodes:[...nodes].reverse()},mode,options));assert.ok([...pos.values()].every(p=>Object.values(p).every(Number.isFinite)));
  assert.equal(studioPositions({nodes:[],edges:[]},mode,options).size,0);signatures.add(JSON.stringify([...pos]));
 }
 assert.equal(signatures.size,7);
 const t=studioPositions(graph,'timeline',options);assert.ok(t.get('p').x<t.get('a').x&&t.get('a').x<t.get('z').x&&t.get('z').x<t.get('u').x);assert.equal(dateRange(nodes).unknown,1);
 const sphere=studioPositions(graph,'sphere',options);for(const p of sphere.values())assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-1.35)<1e-8);
 const focused=focusGraph(visibleGraph(graph),'p');assert.deepEqual(focused.nodes.map(n=>n.id),['p','a']);assert.equal(focused.edges.length,1);assert.deepEqual(studioPositions(focused,'focus',options).get('p'),{x:0,y:0,z:0});
 assert.equal(focusGraph(visibleGraph(graph,{suggestions:true}),'p').nodes.length,3);
 const a=new Map([['p',{x:0,y:2,z:4}]]),b=new Map([['p',{x:2,y:4,z:6}],['a',{x:1,y:1,z:1}]]);assert.deepEqual(blendPositions(a,b,.5).get('p'),{x:1,y:3,z:5});assert.deepEqual(blendPositions(a,b,0).get('a'),b.get('a'));
});

test('LARP Studio — interpolation continue, cadence et caméra',async()=>{
 const {easeMorph,cameraAt}=await import('../public/galaxy-motion.mjs');
 assert.deepEqual([-1,0,625,1250,1800].map(easeMorph),[0,0,.5,1,1]);
 const a={yaw:0,pitch:1,zoom:1,target:{x:1,y:2,z:3}},b={yaw:2,pitch:0,zoom:2,target:{x:0,y:0,z:0}};
 assert.deepEqual(cameraAt(a,b,.5),{yaw:1,pitch:.5,zoom:1.5,target:{x:.5,y:1,z:1.5}});
});

test('Chaque point représente une fiche unique, même en transition',async()=>{
 const {studioPositions,STUDIO_MODES,blendPositions,focusGraph}=await import('../public/galaxy-layouts.mjs');
 const {buildGeometry}=await import('../public/galaxy-webgl.mjs');
 const {hash}=await import('../public/galaxy.mjs');
 const p={id:'p',title:'P',type:'project'};
 const data={nodes:[p,p,{id:'n',title:'N',type:'note'},{id:'a',title:'A',type:'skill'},{title:'Sans identifiant'}],edges:[{source_id:'p',target_id:'n',status:'confirmed'}]};
 const all=visibleGraph(data);
 assert.deepEqual(all.nodes.map(n=>n.id),['p','n','a']);
 for(const graph of [all,visibleGraph(data,{type:'note'}),visibleGraph(data,{query:'aucun'})]){
  let from=new Map();
  for(const [mode] of STUDIO_MODES){
   const scene=mode==='focus'?focusGraph(graph,'p'):graph;
   const to=studioPositions(scene,mode,{hash,coordinates,focusId:'p'});
   for(const t of [0,.5,1]){
    const pos=blendPositions(from,to,t);
    const geo=buildGeometry(scene,pos,{});
    assert.equal(geo.stars.length,9*scene.nodes.length);
    assert.equal(geo.confirmed.length,18*scene.edges.length);
    assert.equal(geo.suggested.length,0);
    scene.nodes.forEach(({id},i)=>{
     const {x,y,z}=pos.get(id);
     assert.deepEqual(geo.stars.slice(i*9,i*9+3),new Float32Array([x,y,z]));
    });
   }
   from=to;
  }
 }
});

test('V1.4 · capture sans titres, cadrage, gestes, export et fermeture',async()=>{
 const {mountGalaxy}=await import('../public/galaxy.mjs');
 let frame,labels=[],downloads=0,opens=0;
 const ctx=new Proxy({fillText(t){labels.push(t)},measureText(){return {width:50}},
  createRadialGradient(){return {addColorStop(){}}}},{get:(obj,key)=>obj[key]??(()=>{})});
 const win={performance:{now:()=>100},requestAnimationFrame(fn){frame=fn;return 1},
  cancelAnimationFrame(){frame=null},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:true})};
 class Element{
  constructor(tag){Object.assign(this,{tag,children:[],handlers:{},style:{},value:'',className:'',ownerDocument:doc})}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
  append(...items){for(const x of items){x.remove();x.parent=this;this.children.push(x)}}
  insertBefore(x,b){x.remove();x.parent=this;this.children.splice(this.children.indexOf(b),0,x)}
  replaceChildren(...items){this.children=[];this.append(...items)}
  setAttribute(k,v){this[k]=v}
  addEventListener(k,f){this.handlers[k]=f}
  getBoundingClientRect(){return {width:390,height:600,left:0,top:0}}
  getContext(type){return type==='2d'?ctx:null}
  showModal(){this.open=true}
  close(){this.open=false}
  click(){if(this.tag==='a'){assert.match(this.download,/^galaxie-\d+\.png$/);downloads++}else this.handlers.click()}
  toDataURL(type){assert.equal(type,'image/png');return 'data:image/png;base64,fixture'}
  find(key){return [this.tag,this.className,this.textContent].includes(key)?this:this.children.map(x=>x.find(key)).find(Boolean)}
 }
 const doc={defaultView:win,createElement:t=>new Element(t)},root=new Element('div');
 const stop=mountGalaxy(root,{nodes:[{id:'a',title:'Alpha',type:'project',importance:3}],edges:[]},()=>opens++,{studio:true});
 root.find('Carte neuronale').click();root.find('Alpha · Projets').click();frame(0);
 assert.ok(labels.includes('Alpha'));labels=[];
 root.find('Capture').click();frame(20);
 const dialog=root.find('dialog'),bar=dialog.find('capture-bar'),canvas=dialog.find('canvas');
 assert.equal(dialog.open,true);assert.deepEqual(labels,[]);
 const format=bar.find('select');format.value='portrait';format.handlers.change();
 assert.equal(dialog['data-format'],'portrait');
 const event={pointerId:1,clientX:195,clientY:300,timeStamp:50,type:'pointerup'};
 canvas.handlers.pointerdown(event);canvas.handlers.pointerup(event);assert.equal(bar.hidden,true);
 canvas.handlers.pointerdown(event);canvas.handlers.pointermove({...event,clientX:240});canvas.handlers.pointerup(event);
 assert.equal(bar.hidden,true);assert.equal(opens,0);
 canvas.handlers.pointerdown(event);canvas.handlers.pointerup(event);assert.equal(bar.hidden,false);
 bar.find('PNG').click();assert.equal(downloads,1);assert.deepEqual(labels,[]);
 dialog.handlers.cancel({preventDefault(){}});assert.equal(dialog.open,false);
 frame(120);assert.ok(labels.includes('Alpha'));assert.equal(root.find('galaxy-stage').parent,root);
 root.find('Capture').click();stop();assert.equal(dialog.open,false);assert.equal(frame,null);
});

test('V1.5 · jours de Paris, cumul, dates absentes et liens filtrés',async()=>{
 const {memoryTimeline}=await import('../public/galaxy.mjs');
 const graph={nodes:['2026-07-01T22:15:00Z','2026-07-02T18:00:00Z','2026-08-03T08:00:00Z',null,'invalid'].map((created_at,i)=>({id:String(i),created_at,title:'N'+i,type:i===1?'project':'note'})),
  edges:['1','2','3'].map(target_id=>({source_id:'0',target_id,status:'confirmed'}))};
 const track=memoryTimeline(visibleGraph(graph));
 assert.deepEqual(track.days,['2026-07-02','2026-08-03']);
 assert.equal(track.unknown,2);assert.equal(track.count(0),2);
 assert.equal(track.at(0).edges.length,1);assert.equal(track.at(1).edges.length,2);
 assert.equal(track.at(1).nodes.length,3);assert.equal(track.at(-1).nodes.length,5);
 assert.equal(memoryTimeline(visibleGraph(graph,{type:'note'})).at(0).edges.length,0);
 assert.deepEqual(memoryTimeline({nodes:[],edges:[]}).days,[]);
});

test('V1.5 · lecture, vitesse, pause, veille, filtre et démontage',async()=>{
 const {mountGalaxy}=await import('../public/galaxy.mjs');
 let pending=null,delay,visibility,root;
 const win={matchMedia:()=>({matches:true}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},
  setTimeout(fn,ms){pending=()=>{pending=null;fn()};delay=ms;return 5},clearTimeout(){pending=null},addEventListener(){},removeEventListener(){}};
 class E{
  constructor(tag){Object.assign(this,{tag,children:[],ownerDocument:doc,style:{},handlers:{},value:'',className:''})}
  addEventListener(name,fn){this.handlers[name]=fn}
  setAttribute(name,val){this[name]=val}
  getBoundingClientRect(){return {width:393,height:600}}
  getContext(type){return type==='2d'?{setTransform(){}}:null}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  find(key){return [this.className,this.textContent,this['aria-label']].includes(key)?this:this.children.map(x=>x.find(key)).find(Boolean)}
 }
 const doc={defaultView:win,createElement:t=>new E(t),addEventListener(k,f){if(k==='visibilitychange')visibility=f}};
 root=new E('div');
 const nodes=[1,2,3].map(day=>({id:String(day),type:'note',title:'N'+day,created_at:'2026-12-0'+day+'T12:00:00Z'}));
 const stop=mountGalaxy(root,{nodes,edges:[],partial:true},()=>{},{studio:true});
 const click=key=>root.find(key).handlers.click();
 click('Rejouer');assert.equal(delay,1600);assert.match(root.find('galaxy-count').textContent,/^1 fiche/);
 click('1×');assert.equal(delay,800);pending();
 assert.match(root.find('galaxy-count').textContent,/^2 fiche/);
 click('Suspendre');assert.equal(pending,null);
 click('Reprendre');doc.hidden=true;visibility();assert.equal(pending,null);
 doc.hidden=false;visibility();pending();assert.equal(pending,null);
 assert.match(root.find('galaxy-count').textContent,/^3 fiche/);
 const slider=root.find('Jour de création à Paris');slider.value='0';slider.handlers.input();
 assert.equal(slider['aria-valuetext'],'01/12/2026');
 click('Retour au présent');assert.equal(slider['aria-valuetext'],'Présent');
 click('Rejouer');const search=root.find('Filtrer les étoiles');search.value='N2';search.handlers.input();
 assert.equal(pending,null);assert.equal(slider.disabled,true);
 search.value='';search.handlers.input();click('Rejouer');stop();assert.equal(pending,null);
});

test('V1.6 · chemin minimal avec sens d’origine, cycles, suggestions et graphe filtré',async()=>{
 const {memoryPath}=await import('../public/galaxy.mjs');
 const graph={nodes:['a','b','c','d','e'].map(id=>({id,title:id,type:'note'})),edges:[
 {source_id:'b',target_id:'a',status:'confirmed',type:'related'},
 {source_id:'b',target_id:'c',status:'confirmed',type:'related'},
 {source_id:'a',target_id:'d',status:'confirmed'},
 {source_id:'d',target_id:'b',status:'confirmed'},
 {source_id:'a',target_id:'c',status:'suggested'},
 {source_id:'c',target_id:'missing',status:'confirmed'}]};
 const route=memoryPath(graph,'a','c');
 assert.deepEqual(route.nodes.map(n=>n.id),['a','b','c']);
 assert.equal(route.edges[0].source_id,'b');
 assert.ok(route.edges.every(e=>e.status==='confirmed'));
 assert.equal(memoryPath(graph,'a','e'),null);
 assert.equal(memoryPath(graph,'a','a'),null);
 assert.equal(memoryPath(graph,'a','missing'),null);
 assert.equal(memoryPath(visibleGraph(graph,{query:'a'}),'a','c'),null);
 const long={nodes:Array.from({length:3000},(_,i)=>({id:String(i)})),edges:Array.from({length:2999},(_,i)=>({source_id:String(i),target_id:String(i+1),status:'confirmed'}))};
 assert.equal(memoryPath(long,'0','2999').edges.length,2999);
});
