import { DatabaseSync } from 'node:sqlite';
import {readGradingPDF} from './grading-pdf.mjs';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { readFile, mkdtemp, rm, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { resolve, join, extname, sep } from 'node:path';

const types = {'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.pdf':'application/pdf'};
export async function startHarness(input, {AI,localAcademicDemo=false}={}) {
 const dir = resolve(input || '.');
 const backend = join(dir,'backend');
 const build = spawnSync(process.execPath,[join(backend,'scripts/build.mjs')],{
  cwd:backend, encoding:'utf8',
  env:{...process.env,HUSTLY_QUICK_FILM:'0',HUSTLY_D1_DATABASE_ID:'00000000-0000-4000-8000-000000000000',WRANGLER_CI_OVERRIDE_NAME:'hackhustly-qa'}
 });
 if(build.status!==0)throw Error('Build failed:\n'+build.stdout+build.stderr);
 const {default:worker}=await import(pathToFileURL(join(backend,'worker.mjs')).href);
 const scratch = await mkdtemp(join(tmpdir(),'hh-qa-db-'));
 const sqlite=new DatabaseSync(join(scratch,'data.sqlite'));
 sqlite.exec('PRAGMA foreign_keys = ON');
 const migrations=(await readdir(join(backend,'migrations'))).filter(x=>x.endsWith('.sql')).sort();
 try {
  for(const item of migrations)sqlite.exec(await readFile(join(backend,'migrations',item),'utf8'));
 }catch(error){sqlite.close();await rm(scratch,{recursive:true,force:true});throw error;}
 const D1 = {
  prepare(sql) {
   const stmt=sqlite.prepare(sql);
   function bind(...args) {
    const row=()=>stmt.get(...args)??null;
    const result=()=>{
      if(/^\s*SELECT\b/i.test(sql))return {success:true,results:stmt.all(...args),meta:{changes:0}};
      const info=stmt.run(...args);
      return {success:true,results:[],meta:{changes:info.changes,last_row_id:Number(info.lastInsertRowid)}};
    };
    return {bind,first:async column=>{const x=row();return column?(x?.[column]??null):x;},all:async()=>({success:true,results:stmt.all(...args),meta:{}}),raw:async()=>stmt.all(...args).map(Object.values),run:async()=>result(),_result:result};
   }
   return bind();
  },
  exec:async sql=>{sqlite.exec(sql);return {count:1,duration:0};},
  batch:async ([...statements])=>{
   // Match the atomic behavior expected by D1 batch operations.
   sqlite.exec('SAVEPOINT qa_batch');
   try {const results=statements.map(s=>s._result());sqlite.exec('RELEASE qa_batch');return results;}
   catch(e){sqlite.exec('ROLLBACK TO qa_batch; RELEASE qa_batch');throw e;}
  }
 };
 const assetDir=join(backend,'.build'), prototypeDir=join(dir,'prototype');
 const bindings=JSON.parse(await readFile(join(backend,'wrangler.generated.json'),'utf8')).vars??{};
 async function staticFile(req,root,prefix=''){
  const pathname=decodeURIComponent(new URL(req.url).pathname).slice(prefix.length);
  if(pathname.split('/').some(x=>x==='..')||/[\\\0]/.test(pathname))return new Response('Not Found',{status:404});
  let relative=pathname.replace(/^\/+/, '');
  if(!relative||relative.endsWith('/'))relative+='index.html';
  let filename=resolve(root,relative), bytes;
  if(!filename.startsWith(root+sep))return new Response('Not Found',{status:404});
  try{bytes=await readFile(filename);}catch(e){
   if(e.code!=='EISDIR')return new Response('Not Found',{status:404});
   filename=join(filename,'index.html');
   try{bytes=await readFile(filename);}catch{return new Response('Not Found',{status:404});}
  }
  return new Response(req.method==='HEAD'?null:bytes,{headers:{'content-type':types[extname(filename)]??'application/octet-stream'}});
 }
 const ASSETS={fetch:req=>{
  const url=new URL(req.url);
  if(/^\/(?:login|signup)-v47\.html$/.test(url.pathname))return new Response(null,{status:307,headers:{Location:url.pathname.slice(0,-5)}});
  if(/^\/(?:login|signup)-v47$/.test(url.pathname))return staticFile(new Request(url.origin+url.pathname+'.html',req),assetDir);
  return staticFile(req,assetDir);
 }};
 async function run(request,response){
  try{
   const url='http://'+request.headers.host+request.url;
   const headers=new Headers();
   for(const [name,value] of Object.entries(request.headers))if(value!=null)headers.set(name,Array.isArray(value)?value.join(', '):value);
   // Synthetic reserved IP only; use actual same-origin semantics/auth as the Worker.
   headers.set('CF-Connecting-IP','192.0.2.126');
   const method=request.method??'GET';
   const options={headers,method};
   if(!['GET','HEAD'].includes(method)){options.body=request;options.duplex='half';}
   const webRequest=new Request(url,options);
   const p=new URL(url).pathname;
   const out=p.startsWith('/__qa_prototype__/')&&['GET','HEAD'].includes(method)
    ?await staticFile(webRequest,prototypeDir,'/__qa_prototype__')
    :await worker.fetch(webRequest,{DB:D1,ASSETS,...bindings,AI,readGradingPDF,AUTH_PEPPER:'synthetic-only-not-a-production-secret-v1',
      ...(localAcademicDemo?{HUSTLY_LOCAL_DEMO_AUTO_APPROVE:'academic-ai-cv'}:{})});
   response.statusCode=out.status;
   for(const [name,value] of out.headers)if(name!=='set-cookie')response.setHeader(name,value);
   const set=out.headers.getSetCookie();if(set.length)response.setHeader('Set-Cookie',set);
   response.end(method==='HEAD'?null:Buffer.from(await out.arrayBuffer()));
  }catch(error){response.writeHead(500,{'content-type':'text/plain'});response.end('QA harness: '+error.stack);}
 }
 const server=createServer(run);
 await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes);});
 const url='http://127.0.0.1:'+server.address().port;
 const close=async()=>{await new Promise(yes=>{server.close(yes);server.closeAllConnections();});sqlite.close();await rm(scratch,{force:true,recursive:true});};
 return {url,close,sqlite,migrations};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const harness=await startHarness(process.argv[2]);
 console.log(harness.url);
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await harness.close();process.exit(0);});
}
