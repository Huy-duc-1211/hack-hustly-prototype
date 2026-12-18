/* Isolated Chromium smoke test. Requires a local playwright package and Chromium. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { readFileSync,readdirSync } from 'node:fs';
import worker from '../../worker.mjs';

const { chromium }=createRequire(import.meta.url)('playwright');
const d=new DatabaseSync(':memory:');
const migrations=new URL('../../migrations/',import.meta.url);
for(const sql of readdirSync(migrations).filter(x=>/^\d+.*\.sql$/.test(x)).sort())d.exec(readFileSync(new URL(sql,migrations),'utf8'));
const DB={prepare(sql){
 const statement=d.prepare(sql);
 const wrap=(...values)=>({bind:wrap,first:async()=>statement.get(...values)??null,all:async()=>({results:statement.all(...values)}),run:async()=>({meta:statement.run(...values)})});
 return wrap();
},batch:async stmts=>Promise.all(stmts.map(s=>s.run()))};
const types={'/':'text/html; charset=utf-8','/style.css':'text/css','/live.css':'text/css','/live.js':'text/javascript','/fonts/inter-regular.woff':'font/woff','/fonts/inter-bold.woff':'font/woff','/fonts/Manrope.ttf':'font/ttf'};
const env={ DB,AUTH_PEPPER:'local-test-only-not-production-auth-secret',ASSETS:{async fetch(r){
 const path=new URL(r.url).pathname;
 const mime=types[path]??(/^\/[a-z-]+\.js$/.test(path)?'text/javascript':/^\/[a-z-]+\.css$/.test(path)?'text/css':null);
 if(!mime)return new Response(null,{status:404});
 try{return new Response(await readFile(new URL('../../.build'+(path==='/'?'/index.html':path),import.meta.url)),{headers:{'Content-Type':mime}});}catch{return new Response(null,{status:404});}
}}};
const server=createServer(async (req,res)=>{
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  const body=['GET','HEAD'].includes(req.method)?undefined:Readable.toWeb(req);
  const answer=await worker.fetch(new Request(origin+req.url,{method:req.method,headers:req.headers,body,duplex:'half'}),env);
  res.writeHead(answer.status,Object.fromEntries(answer.headers));
  res.end(Buffer.from(await answer.arrayBuffer()));
 }catch(e){console.error(e);res.writeHead(500);res.end();}
});
let browser;
try{
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.HH_CHROMIUM_PATH||process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 const errors=[];
 const open=async()=>{const page=await browser.newPage({acceptDownloads:true});page.setDefaultTimeout(7000);page.on('pageerror',e=>errors.push(e.message));return page;};
 const org=await open(),part=await open(),pdfPart=await open(),guest=await open();
 const B=(p,label)=>p.getByRole('button',{name:label,exact:true});
 const signup=async(page,handle)=>{
  await page.goto(origin+'/signup');await page.getByLabel('Tên đăng nhập').fill(handle);
  await page.locator('input[name=password]').fill('LocalOnlyHustly234');
  await B(page,'Tạo tài khoản').click();await page.waitForURL(origin+'/');
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).waitFor();
 };
 for(const [page,handle] of [[org,'orgsynthetic'],[part,'linksynthetic'],[pdfPart,'pdfsynthetic']])await signup(page,handle);
 const headersFor=async page=>{const c=await page.context().cookies();return {Origin:origin,...(c.length?{Cookie:c.map(x=>x.name+'='+x.value).join('; ')}:{})};};
 const json=async(page,route,status,data)=>{
  const headers=await headersFor(page);
  const res=data===undefined?await page.request.get(origin+route,{headers}):await page.request.post(origin+route,{data,headers});
  const result=await res.json();assert.equal(res.status(),status,JSON.stringify({route,result}));return result;
 };
 const now=Date.now(), registrationOpen=now-240000,registrationClose=now+360000,submissionClose=now+780000;
 const configuration={title:'TEST participant QA 2',organization:'Local test only',description:'Isolated participant test',registrationOpen,registrationClose,submissionClose,
  teamMin:2,teamMax:2,questions:['Mục tiêu đội của bạn?'],rounds:[
   {name:'Vòng sàng lọc TEST',description:'Round instructions A',submission_kind:'none',starts_at:registrationOpen,ends_at:registrationClose},
   {name:'Vòng nộp bài TEST',description:'Round instructions B',submission_kind:'link',starts_at:registrationClose,ends_at:submissionClose}]};
 const draft=await json(org,'/api/organizer/drafts',201,{configuration});
 const {id}=await json(org,'/api/organizer/drafts/'+draft.id+'/publish',201,{revision:1});
 const url=origin+'/competitions/'+id,api='/api/competitions/'+id;
 await part.goto(origin+'/profile');
 await part.getByLabel('Tên hiển thị').fill('Hustly Link QA');await part.getByLabel('Giới thiệu').fill('Synthetic private bio');await part.getByLabel('Kỹ năng').fill('Engineering');
 await B(part,'Lưu hồ sơ').click();await part.getByText('Đã lưu hồ sơ.').waitFor();await part.reload();
 assert.equal(await part.getByLabel('Tên hiển thị').inputValue(),'Hustly Link QA');
 assert.equal(await part.getByLabel('Giới thiệu').inputValue(),'Synthetic private bio');
 assert.equal((await json(pdfPart,'/api/profile',200)).profile.display_name,'pdfsynthetic');
 await guest.goto(url);await B(guest,'Đăng nhập để đăng ký').waitFor();
 for(const name of ['Vòng sàng lọc TEST','Vòng nộp bài TEST'])await guest.getByRole('heading',{name}).waitFor();
 assert.deepEqual((await json(guest,api+'/rounds',200)).rounds.map(x=>x.status),['ongoing','upcoming']);
 console.log('PASS browser: profile saved/reloaded privately; guest CTA and two real rounds');
 await part.goto(url);await B(part,'Đăng ký').click();
 await part.getByLabel('Tên đội').fill('Discarded Draft');await part.getByLabel('Khẩu hiệu').fill('Still typing');
 await B(part,'Tiếp tục').click();await part.getByRole('button',{name:'Thêm thành viên'}).click();
 await part.getByLabel('Thành viên 2').fill('Discarded member');
 await B(part,'Quay lại').click();assert.equal(await part.getByLabel('Tên đội').inputValue(),'Discarded Draft');await B(part,'Tiếp tục').click();
 assert.equal(await part.getByLabel('Thành viên 2').inputValue(),'Discarded member');
 await part.reload();await B(part,'Tiếp tục đăng ký').click();assert.equal(await part.getByLabel('Thành viên 2').inputValue(),'Discarded member');
 await B(part,'Quay lại').click();assert.equal(await part.getByLabel('Tên đội').inputValue(),'Discarded Draft');
 await part.reload();await B(part,'Xóa bản nháp').click();await part.reload();
 await B(part,'Đăng ký').click();assert.equal(await part.getByLabel('Tên đội').inputValue(),'');
 await part.getByLabel('Tên đội').fill('Must disappear when logged out');
 await part.getByRole('button',{name:'Đăng xuất',exact:true}).first().click();await part.waitForURL(origin+'/');
 await part.goto(url);await B(part,'Đăng nhập để đăng ký').click();await part.getByLabel('Tên đăng nhập').fill('linksynthetic');await part.locator('input[name=password]').fill('LocalOnlyHustly234');
 await B(part,'Đăng nhập').click();await part.waitForURL(url);
 await B(part,'Đăng ký').click();assert.equal(await part.getByLabel('Tên đội').inputValue(),'');
 await B(part,'Hủy').click();
 console.log('PASS browser: entrant form resumes after refresh incl. members; discard and logout clear draft; login from CTA resumes the contest URL');
 for(const [p,label,member] of [[part,'Team Link','Link Member'],[pdfPart,'Team PDF','PDF Member']]){
  await p.goto(url);await B(p,'Đăng ký').click();await p.getByLabel('Tên đội').fill(label);await p.getByLabel('Khẩu hiệu').fill('Hustly teamwork');
  await p.getByLabel('Ghi chú cho ban tổ chức').fill('QA test note');
  await B(p,'Tiếp tục').click();await p.getByText('Đội trưởng',{exact:true}).waitFor();await B(p,'Tiếp tục').click();await p.getByText('Đội cần 2–2 thành viên.').waitFor();
  const add=p.getByRole('button',{name:'Thêm thành viên'});await add.click();await p.getByLabel('Thành viên 2').fill(member);assert.equal(await add.isDisabled(),true);
  await B(p,'Xóa').click();assert.equal(await add.isEnabled(),true);await add.click();await p.getByLabel('Thành viên 2').fill(member);
  await B(p,'Tiếp tục').click();await p.getByLabel('Mục tiêu đội của bạn?').fill('QA registration answer');await B(p,'Quay lại').click();await B(p,'Tiếp tục').click();
  assert.equal(await p.getByLabel('Mục tiêu đội của bạn?').inputValue(),'QA registration answer');
  await p.reload();await B(p,'Tiếp tục đăng ký').click();assert.equal(await p.getByLabel('Mục tiêu đội của bạn?').inputValue(),'QA registration answer');
  await B(p,'Gửi đăng ký').click();await p.getByText('Biên nhận đăng ký',{exact:true}).waitFor();
  const receipt=await p.locator('.live-receipt code').innerText();await p.reload();assert.equal(await p.locator('.live-receipt code').innerText(),receipt);
  assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('hustly-application-draft:v1:')).length),0);
  assert.equal(await p.locator('input[type=file]').count(),0);
 }
 const ps=await json(part,api,200),pp=await json(pdfPart,api,200);
 assert.equal(ps.entry.registration.members[0],'Link Member');assert.equal(ps.entry.registration.answers[0].answer,'QA registration answer');
 assert.equal((await json(guest,api,200)).entry,null);
 await part.goto(origin+'/your-activities');await part.getByRole('heading',{name:'Cuộc thi bạn tham gia'}).waitFor();assert.equal(await part.locator('.live-grid').last().getByText('TEST participant QA 2',{exact:true}).count(),1);
 console.log('PASS browser: size minimum and add/remove/limit, required question, persisted registration receipt & activity; no guest entry');
 await org.goto(url);
 for(const team of ['Team Link','Team PDF']){
  const card=org.locator('article.card').filter({has:org.getByRole('heading',{name:team})});await card.getByRole('button',{name:'Duyệt qua vòng'}).click();await card.getByText('Qua vòng',{exact:true}).waitFor();
 }
 await part.goto(url);await part.getByText('Qua vòng',{exact:true}).waitFor();assert.equal(await part.locator('input[type=file]').count(),0);
 await json(part,api+'/entries/'+ps.entry.id+'/submit',409,{url:'https://example.test/before.pdf'});
 const fakeNow=registrationClose+60000;Date.now=()=>fakeNow;for(const p of [org,part,pdfPart,guest])await p.clock.setFixedTime(fakeNow);
 await part.reload();await part.getByLabel('Link bài nộp (HTTPS)').fill('http://example.test/clear.pdf');await B(part,'Nộp bài').click();
 await part.getByText('Chỉ chấp nhận link HTTPS không chứa thông tin đăng nhập.').waitFor();
 await part.getByLabel('Link bài nộp (HTTPS)').fill('https://example.test/accepted.pdf');await B(part,'Nộp bài').click();await part.getByText('Biên nhận nộp bài',{exact:true}).waitFor();
 const linkReceipt=await part.locator('.live-receipt code').last().innerText();assert.notEqual(linkReceipt,ps.entry.id);
 await part.reload();assert.equal(await part.locator('.live-receipt code').last().innerText(),linkReceipt);
 assert.equal(await part.getByRole('link',{name:'Mở bài nộp'}).getAttribute('href'),'https://example.test/accepted.pdf');
 console.log('PASS browser: approval, no submission before round, HTTP rejection and HTTPS link submission with persistent receipt');
 await pdfPart.goto(url);const input=pdfPart.locator('input[name=pdf]');assert.equal(await input.getAttribute('accept'),'.pdf,application/pdf');
 const select=async(file)=>{const choice=pdfPart.waitForEvent('filechooser');await input.click();await (await choice).setFiles(file);};
 await select({name:'Wrong.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a PDF')});await B(pdfPart,'Nộp tệp PDF').click();await pdfPart.getByText('Tệp không có định dạng PDF hợp lệ.').waitFor();
 await select({name:'Large.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(1024*1024+1)});await B(pdfPart,'Nộp tệp PDF').click();await pdfPart.getByText('Chọn một tệp PDF tối đa 1 MB.').waitFor();
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>'];
 let out='%PDF-1.4\n';const offsets=[];for(const [i,o] of objs.entries()){offsets.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';}const at=out.length;
 out+='xref\n0 4\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n'+at+'\n%%EOF\n';const bytes=Buffer.from(out);
 await select({name:'TEST biên nhận.pdf',mimeType:'application/pdf',buffer:bytes});await B(pdfPart,'Nộp tệp PDF').click();await pdfPart.getByText('Biên nhận nộp bài',{exact:true}).waitFor();
 const pdfReceipt=await pdfPart.locator('.live-receipt code').last().innerText();assert.notEqual(pdfReceipt,pp.entry.id);
 await pdfPart.reload();assert.equal(await pdfPart.locator('.live-receipt code').last().innerText(),pdfReceipt);
 const download=async(p)=>{const link=p.getByRole('link',{name:'Tải PDF: TEST biên nhận.pdf'});const promise=p.waitForEvent('download');await link.click();const file=await promise;assert.equal(file.suggestedFilename(),'TEST biên nhận.pdf');assert.deepEqual(await readFile(await file.path()),bytes);return link.getAttribute('href');};
 const down=await download(pdfPart);await org.reload();await download(org);
 assert.equal((await part.request.get(origin+down,{headers:await headersFor(part)})).status(),404);assert.equal((await guest.request.get(origin+down)).status(),401);
 console.log('PASS browser: native chooser, malformed/oversize rejection, PDF uploaded + distinct receipt + same bytes downloaded by entrant and organizer; guest/other denied');
 for(const team of ['Team Link','Team PDF']){const card=org.locator('article.card').filter({has:org.getByRole('heading',{name:team})});await card.getByLabel('Nhận xét').fill('Evaluated: '+team);await card.getByRole('button',{name:'Gửi nhận xét'}).click();await card.getByText('Đã nhận xét',{exact:true}).waitFor();}
 await pdfPart.reload();await pdfPart.getByText('Evaluated: Team PDF',{exact:true}).waitFor();assert.equal(await pdfPart.getByText('Evaluated: Team Link',{exact:true}).count(),0);
 const {id:prize}=await json(org,api+'/prizes',201,{title:'Test award',details:'Owner reviewed'});
 await json(org,api+'/awards',200,{prize_id:prize,entry_id:pp.entry.id});
 await pdfPart.reload();assert.equal(await pdfPart.getByText('Test award · Team PDF',{exact:true}).count(),0);
 await json(org,api+'/publish-results',200,{});
 await pdfPart.reload();await pdfPart.getByText('Test award · Team PDF',{exact:true}).waitFor();
 await guest.reload();await guest.getByText('Test award · Team PDF',{exact:true}).waitFor();assert.equal(await guest.getByText('Evaluated: Team PDF',{exact:true}).count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS browser: private per-team review, award hidden before publication and visible afterwards; no JS exceptions');
}finally{
 await browser?.close();if(server.listening)await new Promise(ok=>server.close(ok));d.close();
}
