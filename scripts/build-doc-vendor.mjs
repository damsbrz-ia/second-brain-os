import {cpSync,mkdirSync,rmSync,readdirSync,statSync} from 'node:fs';
const out='public/vendor';rmSync(out,{recursive:true,force:true});
const copy=(from,to)=>{mkdirSync(to.substring(0,to.lastIndexOf('/')),{recursive:true});cpSync(from,to,{recursive:true});};
const pdf='node_modules/pdfjs-dist';
for(const f of ['pdf.min.mjs','pdf.worker.min.mjs'])copy(pdf+'/legacy/build/'+f,out+'/pdf/'+f);
for(const f of ['cmaps','standard_fonts','iccs','wasm','LICENSE'])copy(pdf+'/'+f,out+'/pdf/'+f);
for(const f of ['tesseract.esm.min.js','worker.min.js','worker.min.js.LICENSE.txt','tesseract.min.js.LICENSE.txt'])copy('node_modules/tesseract.js/dist/'+f,out+'/ocr/'+f);
copy('node_modules/tesseract.js/LICENSE.md',out+'/ocr/LICENSE.md');
for(const f of ['tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm.js','LICENSE'])copy('node_modules/tesseract.js-core/'+f,out+'/ocr/core/'+f);
for(const lang of ['fra','eng'])copy('node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz',out+'/ocr/lang/'+lang+'.traineddata.gz');
let count=0,total=0;
function check(dir){for(const f of readdirSync(dir)){const path=dir+'/'+f,s=statSync(path);if(s.isDirectory())check(path);else{if(s.size>25*1024*1024)throw Error('Asset >25 MiB: '+path);count++;total+=s.size;}}}
check(out);console.log('Assets documentaires : '+count+' fichiers, '+Math.ceil(total/1048576)+' Mio.');
