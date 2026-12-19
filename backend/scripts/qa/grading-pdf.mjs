// Local Node binding. No participant-provided transcript is trusted.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
export async function readGradingPDF(bytes){
 const pdf=await import(pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href);
 let job;
 try{
  job=pdf.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,verbosity:0});
  const doc=await job.promise, pages=[];
  if(doc.numPages>80)return null;
  let length=0;
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i),content=await page.getTextContent();
   const text=content.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();
   if((length+=text.length)>110000)return null;
   pages.push(text);
  }
  return pages;
 }catch{return null}
 finally{await job?.destroy()}
}
