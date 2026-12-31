import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../public/second-brain-widget.js',import.meta.url),'utf8');
test('Widget script: dashboard, galaxy, true points, links, empty and error states (Scriptable API test doubles)',async()=>{
 const token='sbwg_'+'a'.repeat(64),base='https://second-brain-os.d-bidalliersou.workers.dev';
 const fixture={counts:{total:2,projects:1,open_tasks:0,knowledge:1,documents:0,skills:0,reports:0},updated_at:'2026-12-31T12:00:00Z',galaxy:{points:[{x:100,y:100,type:'project',importance:3},{x:500,y:500,type:'knowledge',importance:2}],links:[[0,1]],partial:false}};
 async function simulate(parameter,family,data=fixture,authorized=true){
  const outputs=[],texts=[],ellipses=[],lines=[],requests=[],fills=[];
  class Stack{addStack(){return new Stack()}addText(t){texts.push(String(t));return {}}addImage(){return {}}addSpacer(){}layoutVertically(){}centerAlignContent(){}setPadding(){}}
  class Request{constructor(url){this.url=url;requests.push(this)}async loadJSON(){this.response={statusCode:data?200:401};return data||{error:'unauthorized'}}}
  class DrawContext{addPath(p){lines.push(p)}setStrokeColor(){}setLineWidth(){}strokePath(){}setFillColor(){}fillRect(rect){fills.push(rect)}fillEllipse(rect){ellipses.push(rect)}getImage(){return {size:this.size}}}
  class Path{move(p){this.from=p}addLine(p){this.to=p}}
  class Color{constructor(...a){this.a=a}}
  class Point{constructor(x,y){this.x=x;this.y=y}}
  class DateFormatter{string(){return '13:00'}}
  const ctx={config:{runsInWidget:true,widgetFamily:family},args:{widgetParameter:parameter},ListWidget:Stack,Color,Font:{boldSystemFont:()=>{},systemFont:()=>{}},Size:Color,Point,Rect:Color,DateFormatter,DrawContext,Path,Request,Keychain:{contains:()=>authorized,get:()=>token},Script:{setWidget:w=>outputs.push(w),complete:()=>{}}};
  await vm.runInNewContext('(async()=>{'+code+'})()',ctx);
  return {outputs,texts,ellipses,lines,requests,fills};
 }
 const dash=await simulate('dashboard','medium');assert.ok(dash.texts.includes('2 fiches'));assert.equal(dash.requests[0].url,base+'/api/widget/snapshot');assert.equal(dash.requests[0].headers.Authorization,'Bearer '+token);assert.equal(dash.requests[0].onRedirect(),null);
 assert.deepEqual(dash.outputs[0].backgroundImage.size.a,[338,158]);assert.equal(dash.fills.length,1);assert.equal(dash.ellipses.length,8);assert.equal(dash.lines.length,1);
 const galaxy=await simulate('galaxie','large');assert.equal(galaxy.ellipses.length,8);assert.equal(galaxy.lines.length,1);assert.equal(galaxy.outputs[0].url,base+'/?view=galaxy');assert.ok(galaxy.texts.includes('2 fiches'));
 const combined=await simulate('dashboard','large');assert.equal(combined.ellipses.length,8);assert.ok(combined.texts.includes('2 fiches'));assert.ok(combined.texts.includes('Skills'));assert.deepEqual(combined.outputs[0].backgroundImage.size.a,[338,354]);
 const small=await simulate('galaxie','small');assert.deepEqual(small.outputs[0].backgroundImage.size.a,[158,158]);assert.equal(small.ellipses.length,8);
 for(const result of [dash,galaxy,combined,small]){
  const [w,h]=result.outputs[0].backgroundImage.size.a;
  for(let i=0;i<result.ellipses.length;i+=4){const centers=result.ellipses.slice(i,i+4).map(({a:[x,y,w,h]})=>[x+w/2,y+h/2]);for(const [x,y] of centers){assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=w&&y>=0&&y<=h);assert.ok(Math.abs(x-centers[0][0])<1e-8&&Math.abs(y-centers[0][1])<1e-8);}}
 }
 assert.deepEqual((await simulate('dashboard','medium')).ellipses.map(e=>e.a),dash.ellipses.map(e=>e.a));
 const partial=await simulate('dashboard','medium',{...fixture,counts:{...fixture.counts,total:1000},galaxy:{...fixture.galaxy,partial:true}});assert.ok(partial.texts.includes('1000 fiches'));assert.ok(partial.texts.includes('2/1000'));assert.equal(partial.ellipses.length,8);
 const empty=await simulate('galaxie','small',{...fixture,counts:{total:0,projects:0,open_tasks:0},galaxy:{points:[],links:[]}});assert.equal(empty.ellipses.length,0);assert.equal(empty.lines.length,0);assert.ok(empty.texts.includes('Aucune fiche'));assert.ok(empty.outputs[0].backgroundImage);
 const denied=await simulate('dashboard','medium',null);assert.ok(denied.texts.includes('Widget indisponible'));assert.equal(denied.ellipses.length,0);assert.equal(denied.outputs[0].backgroundImage,undefined);
 const missing=await simulate('dashboard','medium',fixture,false);assert.equal(missing.requests.length,0);assert.ok(missing.texts.includes('Widget indisponible'));
});
