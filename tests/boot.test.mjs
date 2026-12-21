import test from 'node:test';
import assert from 'node:assert/strict';
import {orbit,startBoot,BOOT_MS} from '../public/boot.mjs';
test('Trajectoire du trou noir converge vers le centre',()=>{let prev=Infinity;for(let i=0;i<=100;i++){const p=orbit(i/100,0,100);const r=p.scale;assert.ok(r<=prev);prev=r;}assert.deepEqual(orbit(1,0,100),{x:-0,y:0,scale:0});assert.equal(BOOT_MS,5000);});
test('Animation respecte la réduction des mouvements',()=>{const el={hidden:true};assert.equal(startBoot({getElementById:()=>el},{matchMedia:()=>({matches:true})}),undefined);assert.equal(el.hidden,true);});
