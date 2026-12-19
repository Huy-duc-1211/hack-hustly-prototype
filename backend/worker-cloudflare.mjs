import worker from './worker.mjs';

// Read the stored PDF on the server. A client-provided transcription is never trusted.
async function readGradingPDF(bytes){
 const pdf=await import('unpdf/pdfjs');
 const job=pdf.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,verbosity:0});
 try{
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
 }finally{await job.destroy();}
}
export default {
 async fetch(request,env,execution){
  if(request.method==='GET'&&new URL(request.url).pathname==='/api/health'){
   // Check the release schema without reading or returning any participant data.
   try{
    await env.DB.prepare('SELECT 1 FROM competitions, ai_questions, ai_rule_deliveries, grading_lists, film_contests LIMIT 0').all();
    return Response.json({ok:true},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Hustly-Build':env.HUSTLY_QUICK_FILM==='1'?'59531':'scheduled'}});
   }catch{
    return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}});
   }
  }
  return worker.fetch(request,Object.assign(Object.create(env),{readGradingPDF}),execution);
 }
};
