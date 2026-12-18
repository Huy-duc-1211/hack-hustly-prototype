import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { startHarness } from './harness.mjs';
import { makeTester } from './contract.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
let executablePath=process.env.HH_CHROMIUM_PATH||undefined, nativeArgs=[];
if(process.env.HH_SPARTICUZ_MODULE){
 const imported=await import(process.env.HH_SPARTICUZ_MODULE), binary=imported.default??imported;
 executablePath=await binary.executablePath();
 // Do not inherit package flags that alter security/Origin semantics.
 nativeArgs=binary.args.filter(a=>!['--disable-web-security','--allow-running-insecure-content'].includes(a));
}
// Browser can reach only this newly started loopback server; no external service calls.
const h=await startHarness(process.argv[2]);
let browser;
const wallNow=Date.now;
try{
 browser=await chromium.launch({headless:true,executablePath,args:nativeArgs,timeout:22000});
 const {signup,create,call}=await makeTester(h);
 const starter=await signup('qa-owner-ui'), player=await signup('qa-player-ui');
 const adminOther=await signup('qa-other-owner-ui');
 const seed=await Promise.all([
  create(starter,{title:'Hawk Hollow QA Open',competition_type:'Hackathon',category:'Công nghệ & Kỹ thuật'}),
  create(adminOther,{title:'River Forum QA Open',competition_type:'Nghiên cứu / Bài viết',category:'Khoa học & Nghiên cứu',registrationClose:Date.now()+86400000*2})
 ]);
 const external=[],jsErrors=[];
 const blockExternal=async ctx=>{await ctx.route('**/*',route=>{
  const u=URL.parse(route.request().url());
  if(u?.origin!==h.url){external.push(u?.origin??'<invalid>');return route.abort();}
  return route.continue();
 });};
 const pc=await browser.newContext({viewport:{width:1440,height:900}});
 const mc=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await blockExternal(pc);await blockExternal(mc);
 const admin=await pc.newPage(), participant=await mc.newPage();
 for(const p of [admin,participant])p.on('pageerror',e=>jsErrors.push(e.message));
 const artifacts=process.env.HH_QA_ARTIFACTS;
 const shot=async(p,file)=>{if(artifacts){await mkdir(artifacts,{recursive:true});await p.screenshot({path:join(artifacts,file),fullPage:true});}};
 const wait=async (locator,label)=>locator.waitFor({state:'visible',timeout:8000}).catch(e=>{throw Error(label+' did not render: '+e.message);});
 const mainOf=p=>p.getByRole('main');
 const search=p=>p.getByRole('searchbox',{name:'Tìm kiếm cuộc thi'});
 const card=(p,t)=>p.getByRole('link',{name:new RegExp(t)});
 const root=p=>p.goto(h.url+'/',{waitUntil:'domcontentloaded'});
 await root(admin);
 await wait(card(admin,'Hawk Hollow QA Open').first(),'first database contest');
 await wait(card(admin,'River Forum QA Open').first(),'second database contest');
 const cards=admin.locator('#live-cards a.home-listcard');
 assert.equal(await cards.count(),2);
 const browserIds=await cards.evaluateAll(xs=>xs.map(x=>x.pathname.split('/').at(-1)).sort());
 assert.deepEqual(browserIds,seed.map(x=>x.id).sort());
 const trend=admin.locator('.home-sidebar .card').first();
 assert.match(await trend.innerText(),/Chưa có lượt đăng ký/);
 assert.equal(await trend.getByRole('link').count(),0,'zero entries must not produce false trending metrics');
 await admin.getByRole('checkbox',{name:/^Hackathon/}).check();
 assert.equal(await cards.count(),1);
 assert.match(await cards.first().innerText(),/Hawk Hollow/);
 await admin.getByRole('button',{name:'Xóa bộ lọc'}).click();
 await search(admin).fill('River');
 await admin.getByRole('button',{name:'Tìm kiếm',exact:true}).click();
 assert.equal(await cards.count(),1);
 assert.match(await cards.first().innerText(),/River Forum/);
 assert.doesNotMatch(await admin.locator('body').innerText(),/Cuộc thi dùng chung|\d+[.\d]*K views|85%|Dashboard Demo/);
 await shot(admin,'discovery-desktop.png');
 console.log('PASS browser discovery: canonical real links, two data cards, working search/facet/reset, zero fabricated metrics');

 await admin.getByRole('navigation').getByRole('link',{name:'Đăng cuộc thi',exact:true}).click();
 assert.equal(new URL(admin.url()).pathname,'/create-competition');
 await admin.getByRole('button',{name:'Đăng nhập để tiếp tục',exact:true}).click();
 await wait(mainOf(admin).getByRole('heading',{name:'Đăng nhập tài khoản'}),'login after protected create');
 const auth=new URL(admin.url());assert.equal(auth.pathname,'/login');assert.equal(auth.searchParams.get('next'),'/create-competition');
 assert.match(await mainOf(admin).innerText(),/Tài khoản riêng của hackHustly/);
 const eye=admin.getByRole('button',{name:'Hiện mật khẩu'});
 await eye.click();
 assert.equal(await admin.getByLabel('Mật khẩu',{exact:true}).getAttribute('type'),'text');
 await admin.getByRole('button',{name:'Ẩn mật khẩu'}).click();
 assert.equal(await admin.getByLabel('Mật khẩu',{exact:true}).getAttribute('type'),'password');
 await shot(admin,'login-desktop.png');
 async function signIn(page,account){
  await page.getByLabel('Tên đăng nhập',{exact:true}).fill(account.handle);
  await page.getByLabel('Mật khẩu',{exact:true}).fill(account.password);
  const [response]=await Promise.all([
   page.waitForResponse(r=>r.url().endsWith('/api/login')&&r.request().method()==='POST',{timeout:5000}),
   mainOf(page).getByRole('button',{name:'Đăng nhập',exact:true}).click()
  ]);
  const body=await response.text();
  assert.equal(response.status(),200,'auth response '+body);
  try{await wait(page.getByRole('button',{name:'Đăng xuất'}),'session established via submit');}
  catch(e){
   const cookies=(await page.context().cookies()).map(x=>({name:x.name,secure:x.secure,httpOnly:x.httpOnly,domain:x.domain}));
   console.error('Authentication browser diagnostics',JSON.stringify({pathname:new URL(page.url()).pathname,statusText:await page.locator('#message').textContent(),cookies,pageErrors:jsErrors}));
   throw e;
  }
 }
 await signIn(admin,starter);
 assert.equal(new URL(admin.url()).pathname,'/create-competition');
 const organizerWizard=h.migrations.some(x=>x.includes('0003_organizer'));
 const createForm=admin.locator(organizerWizard?'#organizer-app form':'form[data-form=create]');
 await wait(createForm,'saved login destination');
 await createForm.getByLabel(/^Tên cuộc thi/).fill('Cedar Sprint browser creation');
 await createForm.getByLabel(organizerWizard?/^Đơn vị tổ chức/:'Ban tổ chức').fill('QA browser only');
 await createForm.getByLabel(/^Mô tả(?:\s*\*)?$/).fill('Synthetic local contest created through the browser form.');
 const asLocal=(delta)=>new Date(Date.now()+delta+7*3600000).toISOString().slice(0,16);
 const typeField=createForm.locator('select[name=competition_type]');
 const facetGap=await typeField.count()!==1;
 if(!facetGap)await typeField.selectOption('Hackathon');
 if(organizerWizard){
  await createForm.getByRole('button',{name:'Lưu bản nháp',exact:true}).click();
  await wait(createForm.getByText('Đã lưu bản nháp.',{exact:true}),'persisted owner draft');
  await admin.reload();
  await wait(admin.getByLabel('Bản nháp đã lưu'),'owner draft picker after reload');
  await admin.getByLabel('Bản nháp đã lưu').selectOption({label:'Cedar Sprint browser creation'});
  await admin.getByLabel('Tên cuộc thi *',{exact:true}).waitFor();
  await admin.waitForFunction(()=>document.getElementById('title')?.value==='Cedar Sprint browser creation');
  assert.equal(await typeField.inputValue(),'Hackathon');
  await createForm.getByRole('button',{name:'Tiếp: Đăng ký và vòng thi',exact:true}).click();
 }
 await createForm.getByLabel(/^Hạn đăng ký/).fill(asLocal(86400000));
 await createForm.getByLabel(/^Hạn nộp bài/).fill(asLocal(86400000*3));
 if(organizerWizard){
  await createForm.getByRole('button',{name:'Xem trước cuộc thi',exact:true}).click();
  await wait(createForm.getByRole('heading',{name:'Xem trước trước khi đăng'}),'third owner wizard step');
  admin.once('dialog',dialog=>dialog.accept());
 }
 await createForm.getByRole('button',{name:'Đăng cuộc thi',exact:true}).click();
 await admin.waitForURL(u=>/^\/competitions\/[0-9a-f-]{36}$/.test(u.pathname),{timeout:6000}).catch(async error=>{
  const status=await admin.locator('#org-status,#message').allTextContents();
  throw Error('Organizer publication did not navigate: '+status.filter(Boolean).join(' / '),{cause:error});
 });
 await wait(mainOf(admin).getByRole('heading',{name:'Cedar Sprint browser creation'}),'competition creation');
 const contestHref=new URL(admin.url()).pathname;
 assert.match(contestHref,/^\/competitions\/[0-9a-f-]{36}$/);
 const apiPath='/api'+contestHref;
 if(!facetGap)assert.equal((await call(apiPath,200)).data.competition.competition_type,'Hackathon');
 console.log('PASS browser auth, return URL, independent branding, show/hide fields, and owner form publish');

 await participant.goto(h.url+contestHref);
 await wait(participant.getByRole('button',{name:'Đăng nhập để đăng ký'}),'anonymous participant CTA');
 await participant.getByRole('button',{name:'Đăng nhập để đăng ký'}).click();
 await wait(mainOf(participant).getByRole('heading',{name:'Đăng nhập tài khoản'}),'participant login');
 assert.equal(new URL(participant.url()).searchParams.get('next'),contestHref);
 await shot(participant,'login-mobile.png');
 await signIn(participant,player);
 assert.equal(new URL(participant.url()).pathname,contestHref);
 const overflow=await participant.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 assert.equal(overflow,false,'mobile document has horizontal overflow');
 const twoStep=participant.locator('#participant-register');
 const realReceipts=h.migrations.some(x=>x.includes('participant_receipts'));
 if(realReceipts){
  await wait(twoStep.getByRole('button',{name:'Đăng ký',exact:true}),'start two-step registration');
  await twoStep.getByRole('button',{name:'Đăng ký',exact:true}).click();
  await wait(twoStep.getByRole('heading',{name:'Đội của bạn',exact:true}),'team registration first step');
  await twoStep.getByLabel('Tên đội',{exact:true}).fill('Cedar QA Team');
  await twoStep.getByLabel('Khẩu hiệu',{exact:true}).fill('QA member details');
  await twoStep.getByRole('button',{name:'Tiếp tục',exact:true}).click();
  await wait(twoStep.getByRole('heading',{name:'Thành viên đội',exact:true}),'team registration second step');
  assert.match(await twoStep.innerText(),/Đội trưởng/);
  await twoStep.getByRole('button',{name:/Thêm thành viên/}).click();
  await twoStep.getByLabel('Thành viên 2',{exact:true}).fill('Synthetic Local Member');
  await twoStep.getByRole('button',{name:'Quay lại',exact:true}).click();
  assert.equal(await twoStep.getByLabel('Tên đội',{exact:true}).inputValue(),'Cedar QA Team');
  await twoStep.getByRole('button',{name:'Tiếp tục',exact:true}).click();
  assert.equal(await twoStep.getByLabel('Thành viên 2',{exact:true}).inputValue(),'Synthetic Local Member');
 }else{
  await wait(participant.getByRole('button',{name:'Gửi đăng ký'}),'participant signup form');
  await participant.getByLabel('Tên đội',{exact:true}).fill('Cedar QA Team');
 }
 await participant.getByRole('button',{name:'Gửi đăng ký'}).click();
 if(realReceipts){
  await wait(mainOf(participant).getByText('Biên nhận đăng ký',{exact:true}),'real registration receipt');
  await wait(mainOf(participant).getByText('Synthetic Local Member',{exact:false}),'saved added member');
 }
 await wait(mainOf(participant).getByText('Đã đăng ký',{exact:true}),'saved registration state');
 assert.equal(await participant.getByRole('button',{name:'Duyệt qua vòng'}).count(),0);
 assert.equal(await participant.getByRole('button',{name:'Nộp bài',exact:true}).count(),0);
 await admin.reload();
 await wait(admin.getByRole('button',{name:'Duyệt qua vòng'}),'owner reads state from another session');
 await admin.getByRole('button',{name:'Duyệt qua vòng'}).click();
 await wait(mainOf(admin).getByText('Qua vòng',{exact:true}),'owner advancement');
 await participant.reload();
 if(organizerWizard){
  await wait(mainOf(participant).getByText('Qua vòng',{exact:true}),'participant sees saved advancement');
  const {data:{competition:window}}=await call(apiPath,200);
  assert.ok(window.submission_open>wallNow(),'new organizer contest should not open submissions before its round');
  assert.equal(await mainOf(participant).getByRole('button',{name:'Nộp bài',exact:true}).count(),0,'advanced team cannot submit before the round opens');
  const opens=window.submission_open+1000;
  // Advance the isolated browser/worker test clocks, never application data or a live service.
  const offset=opens-wallNow();
  Date.now=()=>wallNow()+offset;
  await admin.clock.setFixedTime(new Date(opens));
  await participant.clock.setFixedTime(new Date(opens));
  await participant.reload();
 }
 await wait(mainOf(participant).getByRole('button',{name:'Nộp bài',exact:true}),'participant permitted submission');
 await participant.getByLabel('Link bài nộp (HTTPS)',{exact:true}).fill('https://example.com/qa-link');
 await participant.getByRole('button',{name:'Nộp bài',exact:true}).click();
 await wait(mainOf(participant).getByText('Đã nộp bài',{exact:true}),'saved link detached from external fetching');
 if(realReceipts)await wait(mainOf(participant).getByText('Biên nhận nộp bài',{exact:true}),'real submission receipt');
 await admin.reload();
 await wait(admin.getByRole('button',{name:'Gửi nhận xét'}),'owner review');
 await admin.getByLabel('Nhận xét',{exact:true}).fill('Local-only QA review');
 await admin.getByRole('button',{name:'Gửi nhận xét'}).click();
 await wait(mainOf(admin).getByText('Đã nhận xét',{exact:true}),'owner review posted');
 await participant.reload();
 await wait(mainOf(participant).getByText('Local-only QA review',{exact:true}),'review read by participant');
 await shot(participant,'participant-reviewed-mobile.png');
 if(h.migrations.some(x=>x.includes('participant_pdf'))){
  const c=seed[1];
  const created=await call(c.path+'/entries',201,{session:player.session,body:{team:'PDF browser QA',slogan:'Local-only PDF QA'}});
  const ep=c.path+'/entries/'+created.data.id;
  await call(ep+'/advance',200,{session:adminOther.session,body:{}});
  let source='%PDF-1.4\n';const offsets=[];
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>'];
  for(const [i,obj] of objects.entries()){
   offsets.push(Buffer.byteLength(source));source+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  }
  const xref=Buffer.byteLength(source);
  source+='xref\n0 4\n0000000000 65535 f \n'+offsets.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  await participant.goto(h.url+c.path.replace('/api',''));
  await wait(mainOf(participant).getByRole('button',{name:'Nộp tệp PDF'}),'PDF submission chooser');
  await mainOf(participant).getByLabel('Tệp PDF (tối đa 1 MB)',{exact:true}).setInputFiles({name:'local-browser-qa.pdf',mimeType:'application/pdf',buffer:Buffer.from(source)});
  await mainOf(participant).getByRole('button',{name:'Nộp tệp PDF'}).click();
  await wait(mainOf(participant).getByText('Biên nhận nộp bài',{exact:true}),'real PDF receipt');
  const download=mainOf(participant).getByRole('link',{name:'Tải PDF: local-browser-qa.pdf'});
  assert.equal(await download.getAttribute('href'),ep+'/pdf');
  const [saved]=await Promise.all([participant.waitForEvent('download'),download.click()]);
  assert.equal(saved.suggestedFilename(),'local-browser-qa.pdf');
  const fromOwner=await call(ep+'/pdf',200,{session:adminOther.session,raw:true});
  assert.equal(fromOwner.data,source);assert.equal(fromOwner.headers.get('cache-control'),'no-store');
  await call(ep+'/pdf',401);
  await call(ep+'/pdf',404,{session:starter.session});
  console.log('PASS browser PDF upload, receipt and download: exact bytes, owner/entrance private, no anonymous or unrelated access');
 }
 await admin.reload();
 await wait(admin.getByRole('button',{name:'Đóng cuộc thi',exact:true}),'owner can close completed contest');
 admin.once('dialog',d=>d.accept());
 const [closeReply]=await Promise.all([admin.waitForResponse(r=>r.url().endsWith('/close')&&r.request().method()==='POST'),admin.getByRole('button',{name:'Đóng cuộc thi',exact:true}).click()]);
 assert.equal(closeReply.status(),200);
 await wait(admin.getByText('Đã kết thúc',{exact:true}).first(),'event closes');
 await participant.goto(admin.url());
 await wait(mainOf(participant).getByText('Local-only QA review',{exact:true}),'closed event keeps participant receipt and review visible');
 console.log('PASS browser participant can reopen a closed contest and view the review');
 await participant.getByRole('button',{name:'Đăng xuất'}).click();
 await wait(participant.getByRole('link',{name:'Đăng nhập',exact:true}),'logout');
 assert.deepEqual(jsErrors,[],'browser must not produce unhandled script errors');
 assert.deepEqual(external,[],'site must not touch external hosts during QA');
 console.log('PASS browser two independent sessions: apply → advance → link → review → sign-out; mobile no overflow; no browser errors');
 assert.equal(facetGap,false,'P1: creation form must expose competition_type field to make backend category/classification usable');
}finally{Date.now=wallNow;if(browser)await browser.close();await h.close();}
