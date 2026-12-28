// PDF and OCR stay in this browser; only reviewed text is sent by the caller.
export const MAX_PAGES=15, MAX_OCR=5, MAX_CHARS=50000;
const asset=(s)=>new URL('./vendor/'+s,import.meta.url).href;
const clean=s=>s.replace(/\0/g,'').trim();
const abortError=()=>new Error('Analyse annulée ou délai dépassé.');
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export async function analyzeDocument(bytes,mime,{language='fra',ocr=true,signal,onProgress=()=>{}}={}){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>524288||!['fra','eng','fra+eng'].includes(language))throw Error('Fichier ou langue invalide.');
 let pdfTask,worker,renderTask,stopped=false,timeout;
 let rejectStop;
 const stop=new Promise((_,reject)=>{rejectStop=reject;});
 const cancel=()=>{stopped=true;rejectStop(abortError());renderTask?.cancel();pdfTask?.destroy().catch(()=>{});worker?.terminate().catch(()=>{});};
 const check=()=>{if(stopped||signal?.aborted)throw abortError();};
 const race=async p=>{check();return Promise.race([p,stop]);};
 const getWorker=async()=>{
  if(worker)return worker;
  const {default:Tesseract}=await race(import('./vendor/ocr/tesseract.esm.min.js'));
  const ready=Tesseract.createWorker(language,1,{workerPath:asset('ocr/worker.min.js'),corePath:asset('ocr/core'),langPath:asset('ocr/lang'),workerBlobURL:false,cacheMethod:'none',logger:m=>{if(!stopped)onProgress('OCR : '+m.status+' '+Math.round((m.progress||0)*100)+' %');},errorHandler:()=>{}});
  ready.then(w=>{if(stopped)w.terminate().catch(()=>{});},()=>{});
  worker=await race(ready);return worker;
 };
 const recognize=async c=>{const w=await getWorker();const r=await race(w.recognize(c));return clean(r.data.text||'');};
 let pagesTotal=1,pagesProcessed=0,ocrPages=0,textPages=0,partial=false,parts=[];
 const append=(i,t)=>{if(t)parts.push('[Page '+i+']\n'+t);else partial=true;};
 signal?.addEventListener('abort',cancel,{once:true});timeout=setTimeout(cancel,180000);
 try{
  check();
  if(mime==='application/pdf'){
   const pdfjs=await race(import('./vendor/pdf/pdf.min.mjs'));
   pdfjs.GlobalWorkerOptions.workerSrc=asset('pdf/pdf.worker.min.mjs');
   pdfTask=pdfjs.getDocument({data:bytes,isEvalSupported:false,maxImageSize:8000000,canvasMaxAreaInBytes:16000000,enableXfa:false,cMapUrl:asset('pdf/cmaps/'),cMapPacked:true,standardFontDataUrl:asset('pdf/standard_fonts/'),wasmUrl:asset('pdf/wasm/'),iccUrl:asset('pdf/iccs/')});
   const pdf=await race(pdfTask.promise);pagesTotal=pdf.numPages;partial=pagesTotal>MAX_PAGES;
   for(let i=1;i<=Math.min(pagesTotal,MAX_PAGES);i++){
    check();onProgress('Page '+i+' / '+pagesTotal);const page=await race(pdf.getPage(i));
    try{
     const content=await race(page.getTextContent());
     let t=clean(content.items.map(item=>typeof item.str==='string'?item.str+(item.hasEOL?'\n':' '):'').join(''));
     if(t.replace(/\s/g,'').length<20&&ocr&&ocrPages<MAX_OCR){
      const size=page.getViewport({scale:1});const scale=Math.min(2.5,Math.sqrt(3000000/(size.width*size.height)),2400/Math.max(size.width,size.height));
      const viewport=page.getViewport({scale});const c=canvas(Math.max(1,Math.floor(viewport.width)),Math.max(1,Math.floor(viewport.height)));
      try{renderTask=page.render({canvasContext:c.getContext('2d'),viewport,canvas:c});await race(renderTask.promise);renderTask=null;ocrPages++;const scan=await recognize(c);if(scan)t=scan;else partial=true;}finally{c.width=c.height=1;}
     }else if(t.replace(/\s/g,'').length<20)partial=true;
     else textPages++;
     append(i,t);pagesProcessed++;
    }finally{page.cleanup();}
   }
  }else if(['image/png','image/jpeg','image/webp','image/gif'].includes(mime)){
   if(!ocr)throw Error('Active l’OCR pour analyser une image.');
   const blob=new Blob([bytes],{type:mime}),url=URL.createObjectURL(blob),img=new Image();
   try{img.src=url;await race(img.decode());if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>16000000)throw Error('Image trop grande : 16 mégapixels maximum.');const scale=Math.min(1,Math.sqrt(3000000/(img.naturalWidth*img.naturalHeight)),2400/Math.max(img.naturalWidth,img.naturalHeight));const c=canvas(Math.max(1,Math.floor(img.naturalWidth*scale)),Math.max(1,Math.floor(img.naturalHeight*scale)));try{const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);ocrPages=1;append(1,await recognize(c));pagesProcessed=1;}finally{c.width=c.height=1;}}finally{URL.revokeObjectURL(url);img.src='';}
  }else throw Error('Format non pris en charge.');
  let text=parts.join('\n\n');if(Array.from(text).length>MAX_CHARS){text=Array.from(text).slice(0,MAX_CHARS).join('');partial=true;}
  if(!text.trim())throw Error('Aucun texte reconnu. Essaie une image plus nette ou une autre langue.');
  return {text,analysis:{method:ocrPages?(textPages?'mixed':'ocr'):'pdf-text',language,pages_total:pagesTotal,pages_processed:pagesProcessed,ocr_pages:ocrPages,partial}};
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel);stopped=true;try{await worker?.terminate();}catch{}try{await pdfTask?.destroy();}catch{}}
}
