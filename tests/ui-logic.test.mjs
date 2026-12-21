import test from 'node:test';
import assert from 'node:assert/strict';
import {parisLocal,parisCandidates,localToIso,monthGrid,monthBounds,coversDay,statusFolder,countRows,markdownBlocks,inlineTokens} from '../public/ui-logic.mjs';
test('Europe/Paris : heures d’hiver, d’été, changement d’heure et conservation des choix',()=>{
 assert.equal(localToIso('2026-12-21T09:00'),'2026-12-21T08:00:00.000Z');
 assert.equal(localToIso('2026-07-21T09:00'),'2026-07-21T07:00:00.000Z');
 assert.deepEqual(parisCandidates('2026-03-29T02:30'),[]);
 assert.throws(()=>localToIso('2026-03-29T02:30'));
 const choices=parisCandidates('2026-10-25T02:30');assert.equal(choices.length,2);
 assert.throws(()=>localToIso('2026-10-25T02:30'));assert.equal(localToIso('2026-10-25T02:30',choices[1]),choices[1]);
 assert.equal(parisLocal(choices[0]),'2026-10-25T02:30');
});
test('calendrier : lundi, année bissextile, limites du mois et événements sur plusieurs jours',()=>{
 const grid=monthGrid(2028,1);assert.equal(grid.filter(x=>x.inMonth).length,29);assert.equal(grid.length%7,0);
 assert.equal(monthBounds(2026,2).to,'2026-03-31T22:00:00.000Z');
 const n={metadata:{start:'2026-12-21T22:00:00Z',end:'2026-12-22T00:00:00Z'}};
 assert.equal(coversDay(n,'2026-12-21'),true);assert.equal(coversDay(n,'2026-12-22'),true);assert.equal(coversDay(n,'2026-12-23'),false);
});
test('Markdown : rendu structuré, pas de HTML actif ni liens à schéma dangereux',()=>{
 const blocks=markdownBlocks('# Titre\n\n- A\n- B\n\n> citation\n\n```\n<script>\n```');assert.deepEqual(blocks.map(x=>x.type),['h2','ul','blockquote','pre']);
 assert.equal(blocks[3].text,'<script>');const tokens=inlineTokens('**gras** *italique* [ok](https://example.test) [non](javascript:alert%281%29) <img>');
 assert.equal(tokens.filter(x=>x.type==='a').length,1);assert.equal(tokens.find(x=>x.type==='a').url,'https://example.test');assert.ok(tokens.some(x=>x.text.includes('<img>')));assert.ok(tokens.some(x=>x.type==='text'&&x.text.includes('javascript:')));
});
test('statuts : déplacement dans les dossiers standard seulement et compte réel',()=>{
 assert.equal(statusFolder('projects-ongoing','done'),'projects-finished');assert.equal(statusFolder('custom','done'),'custom');
 assert.equal(countRows([{type:'task',status:'done',total:3},{type:'task',status:'active',total:2}],'task'),5);
});
