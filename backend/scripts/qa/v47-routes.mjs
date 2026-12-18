import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {startHarness} from './harness.mjs';

const mode=process.env.HUSTLY_V47_UI||'root';
const phase=mode==='legacy'?'/':mode==='root'?'/':'/v47/';
const uid=['8f60a53a-24b2-455a-ae02-6346d40142cf','14002697-b0f2-49d3-a7f4-d529bb339753'];
const unknown='fedcba98-7654-4012-8123-0123456789ab';
const h=await startHarness(process.argv[2]);
try{
 const get=(path,headers={},method='GET')=>fetch(h.url+path,{headers,method,redirect:'manual'});
 const file=await readFile('prototype/index.html','utf8');
 const exact=mode==='legacy'?[]:[phase,...uid.map(id=>phase+'competitions/'+id)];
 for(const path of exact){
  const denied=await get(path);
  assert.equal(denied.status,302,path);
  assert.equal(denied.headers.get('location'),'/login?'+new URLSearchParams({next:path}),path);
  assert.match(denied.headers.get('cache-control'),/no-store/);
 }
 const password='long-synthetic-test-passphrase';
 const auth=await fetch(h.url+'/api/signup',{method:'POST',headers:{Origin:h.url,'Content-Type':'application/json'},body:JSON.stringify({handle:'localroutecheck',password})});
 assert.equal(auth.status,201);
 const Cookie=auth.headers.get('set-cookie').split(';')[0];
 for(const path of exact){
  const doc=await get(path,{Cookie});
  assert.equal(doc.status,200,path);assert.equal(await doc.text(),file,path);
  assert.match(doc.headers.get('cache-control'),/private.*no-store/,path);
  const head=await get(path,{Cookie},'HEAD');
  assert.equal(head.status,200,path);
  assert.equal(await head.text(),'');
  for(const relative of ['style.css','language.js','fonts/Manrope.ttf','hack-hustly-cover.png','app.js']){
   const asset=new URL(relative,h.url+path);
   const r=await get(asset.pathname);
   assert.equal(r.status,200,asset.pathname);
   if(relative!=='app.js')assert.deepEqual(Buffer.from(await r.arrayBuffer()),await readFile('prototype/'+relative),relative);
   else assert.match(await r.text(),/Hustlyspace|hustlyspace|HACK@HUSTLY/i);
  }
 }
 if(mode!=='legacy'){
  const forbidden=await get('/v47/index.html');
  assert.equal(forbidden.status,404);
  assert.equal((await get('/v47/competitions/'+unknown,{Cookie})).status,404);
  const login=await get('/login');
  assert.equal(login.status,200);
  assert.match(await login.text(),new RegExp('data-v47-ui="'+mode+'"'));
  const js=await (await get('/live.js')).text();
  assert.match(js,/Tài khoản thử nghiệm\. Không dùng mật khẩu của Hustlyspace gốc\./);
  assert.match(js,/location\.assign\(back\?\.href\?\?v47Home\)/);
  const expired=await get(phase,{Cookie:Cookie.replace(/.$/,'z')});
  assert.equal(expired.status,302);
  h.sqlite.exec('UPDATE sessions SET expires_at=0');
  assert.equal((await get(phase,{Cookie})).status,302);
 }
 if(mode==='root'){
  for(const path of ['/live','/live/competitions/'+uid[0],'/competitions/'+unknown,'/competitions/'+uid[1]+'/manage']){
   const r=await get(path);
   assert.equal(r.status,200,path);
   assert.match(await r.text(),/id="account"/,path);
  }
 }else{
  for(const path of ['/','/competitions/'+uid[0],'/competitions/'+unknown,'/competitions/'+uid[1]+'/manage']){
   const r=await get(path);
   assert.equal(r.status,200,path);
   assert.match(await r.text(),/id="account"/,path);
  }
 }
 assert.deepEqual(await (await get('/api/health')).json(),{ok:true});
 console.log('PASS isolated Worker route gate, real synthetic session, exact shell/static bytes, restored redirects/legacy routes and expiry:',mode);
}finally{await h.close();}
