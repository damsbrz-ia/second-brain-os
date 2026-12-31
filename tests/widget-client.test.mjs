import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../public/second-brain-widget.js',import.meta.url),'utf8');
test('Widget script: dashboard, galaxy, true points, links, empty and error states (Scriptable API test doubles)',async()=>{
 const token='sbwg_'+'a'.repeat(64),base='https://second-brain-os.d-bidalliersou.workers.dev';
 const fixture={counts:{total:2,projects:1,open_tasks:0,knowledge:1,documents:0},updated_at:'2026-12-31T12:00:00Z',galaxy:{points:[{x:100,y:100,type:'project',importance:3},{x:500,y:500,type:'knowledge',importance:2}],links:[[0,1]],partial:false}};
 async function simulate(parameter,family,data=fixture,authorized=true){
  const outputs=[],texts=[],ellipses=[],lines=[],requests=[];
  class Stack{addStack(){return new Stack()}addText(t){texts.push(String(t));return {}}addImage(){return {}}addSpacer(){}layoutVertically(){}centerAlignContent(){}setPadding(){}}
  class Request{constructor(url){this.url=url;requests.push(this)}async loadJSON(){this.response={statusCode:data?200:401};return data||{error:'unauthorized'}}}
  class DrawContext{addPath(p){lines.push(p)}setStrokeColor(){}setLineWidth(){}strokePath(){}setFillColor(){}fillEllipse(rect){ellipses.push(rect)}getImage(){return {}}}
  class Path{move(){}addLine(){}}
  class Color{constructor(...a){this.a=a}}
  class DateFormatter{string(){return '13:00'}}
  const ctx={config:{runsInWidget:true,widgetFamily:family},args:{widgetParameter:parameter},ListWidget:Stack,Color,Font:{boldSystemFont:()=>{},systemFont:()=>{}},Size:Color,Point:Color,Rect:Color,DateFormatter,DrawContext,Path,Request,Keychain:{contains:()=>authorized,get:()=>token},Script:{setWidget:w=>outputs.push(w),complete:()=>{}}};
  await vm.runInNewContext('(async()=>{'+code+'})()',ctx);
  return {outputs,texts,ellipses,lines,requests};
 }
 const dash=await simulate('dashboard','medium');assert.ok(dash.texts.includes('2 fiches'));assert.equal(dash.requests[0].url,base+'/api/widget/snapshot');assert.equal(dash.requests[0].headers.Authorization,'Bearer '+token);assert.equal(dash.requests[0].onRedirect(),null);assert.equal(dash.ellipses.length,0);
 const galaxy=await simulate('galaxie','large');assert.equal(galaxy.ellipses.length,4);assert.equal(galaxy.lines.length,1);assert.equal(galaxy.outputs[0].url,base+'/?view=galaxy');
 const combined=await simulate('dashboard','large');assert.equal(combined.ellipses.length,4);assert.ok(combined.texts.includes('2 fiches'));
 const empty=await simulate('galaxie','small',{...fixture,counts:{total:0},galaxy:{points:[],links:[]}});assert.equal(empty.ellipses.length,0);assert.ok(empty.texts.includes('Aucune fiche'));
 const denied=await simulate('dashboard','medium',null);assert.ok(denied.texts.includes('Widget indisponible'));assert.equal(denied.ellipses.length,0);
 const missing=await simulate('dashboard','medium',fixture,false);assert.equal(missing.requests.length,0);assert.ok(missing.texts.includes('Widget indisponible'));
});
