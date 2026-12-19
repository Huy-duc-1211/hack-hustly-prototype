import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeTester} from './contract.mjs';
import {startHarness} from './harness.mjs';
import {seedV47} from './seed-v47.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const {PDFDocument}=require('pdf-lib');
const {Document,Paragraph,Packer}=require('docx');
const h=await startHarness(process.argv[2]);
let browser,P,T;
const errors=[];
try{
 await seedV47(h);
 const {signup,call}=await makeTester(h);
 const [host,student,other]=await Promise.all(['browser-ai-host','browser-ai-student','browser-ai-other'].map(signup));
 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH});
 async function open(user,width=1366){
  const context=await browser.newContext({viewport:{width,height:850}});
  await context.route('**/*',route=>new URL(route.request().url()).origin===h.url?route.continue():route.abort());
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  await page.goto(h.url+'/login');
  const f=page.locator('form[data-form="login"]');
  await f.locator('[name=handle]').fill(user.handle);
  await f.locator('[name=password]').fill(user.password);
  await f.locator('button[type=submit]').click();
  await page.locator('.home-listcard').first().waitFor();
  return page;
 }
 const ai=(p,name)=>p.locator('[data-ai="'+name+'"]').first();
 const action=(p,x)=>p.locator('[data-a="'+x+'"]').first().click();
 const at=days=>new Date(Date.now()+days*86400000+7*3600000).toISOString().slice(0,10).split('-').reverse().join('/');
 P=await open(host);
 await action(P,'go:create');
 await P.locator('#create-basic').waitFor();
 // Test through PDF.js, the extraction API and v47's local draft autosave.
 // Standard PDF fonts only support Latin-1, so also exercise unaccented labels.
 for(const variant of ['normal','shift','missing','manual']){
  const manual=variant==='manual',missing=variant==='missing';
  const opening=variant==='shift'?'08:05':'08:00';
  const input=await PDFDocument.create();
  const choices=missing?['Category: Unknown','Sub-category: AI & Machine Learning','Competition type: Hackathon plus',
   'Open to: Professional; Unknown','Host type: Unknown']:['Category: Technology & Engineering',
   'Sub-category: AI & Machine Learning','Competition type: Hackathon','Open to: University Student',
   ...(variant==='normal'?[]:['Host type: Student Organization / University'])];
  input.addPage().drawText([
   ...choices,
   'Description: Students build an accessible','registration form.','Hinh thuc: Truc tuyen',
   'Dia diem: Ha Noi (office; online for participants)',
   'Ten cuoc thi: Import '+variant,'Ngay bat dau: 19/12/2026 08:00','Ngay ket thuc: 19/12/2026 21:00',
   'Ngay bat dau nhan don: 19/12/2026 '+opening,...(missing?[]:['Han nop don: 19/12/2026 15:30']),
   'URL trang web: https://example.org/site','Ten giai thuong: First prize','Mo ta giai thuong: Mentoring',
   'Ten dau moi: Demo','Vai tro: Lead','URL ho so: https://example.org/profile'
  ].join('\n'),{x:25,y:760,size:11,lineHeight:18});
  if(manual){
   await P.selectOption('#createCategory','Business & Economics');
   await P.locator('.creator-subcategory summary').first().click();
   await P.locator('[name=createSubcategories][value=Marketing]').check();
   await P.selectOption('#createType','Case Competition');
   await P.locator('[name=createHost][value="Company / Corporate / NGO"]').check();
   await P.locator('[name=createAudience][value=Professional]').check();
   await P.locator('#newDesc').fill('Manual description');
   await P.locator('#create-location-trigger').click();
   await P.locator('[data-location-option]').filter({hasText:/^Đà Nẵng$/}).click();
   await P.locator('#createAppEndTime').fill('17:45');
   await P.locator('#createDateStartTime').fill('10:00');
   await P.locator('#createDateStartTime').fill('23:59');
   await P.locator('#createSite').fill('https://example.org/own');
  }
  await action(P,'existing-import');
  await P.locator('#createImportFiles').setInputFiles({name:'schedule.pdf',mimeType:'application/pdf',buffer:Buffer.from(await input.save())});
  const response=P.waitForResponse(r=>r.url()===h.url+'/api/ai/extract');
  await action(P,'create-import-go');
  const parsed=await (await response).json();
  assert.equal(parsed.desc,'Students build an accessible registration form.');
  assert.equal(parsed.location,'Ha Noi (office; online for participants)');
  assert.equal(parsed.deadline?.time,missing?undefined:'15:30');
  await P.locator('#ai-warnings').waitFor();
  const expected={createDateStartTime:manual?'23:59':'08:00',createDateEndTime:'21:00',createAppStartTime:opening,
   createCategory:manual?'Business & Economics':missing?'':'Technology & Engineering',
   createSubcategory:manual?'Marketing':missing?'':'AI & Machine Learning',
   createType:manual?'Case Competition':missing?'':'Hackathon',
   newDesc:manual?'Manual description':parsed.desc,createLocation:manual?'Đà Nẵng':parsed.location,
   createAppEndTime:manual?'17:45':missing?'':'15:30',createSite:'https://example.org/'+(manual?'own':'site'),
   cPrizeName0:'First prize',cPrizeDesc0:'Mentoring',cContactName0:'Demo',cContactRole0:'Lead',cContactSocial0:'https://example.org/profile'};
  for(const key of ['createDateStart','createDateEnd','createAppStart','createAppEnd']){
   expected[key]=missing&&key==='createAppEnd'?'':'2026-12-19';
  }
  for(const reload of [false,true]){
   if(reload){
    await P.reload();
    await P.locator('.home-listcard').first().waitFor();
    await action(P,'go:create');
   }
   for(const [key,value] of Object.entries(expected))assert.equal(await P.locator('#'+key).inputValue(),value,variant+' '+key);
   const selected=name=>P.locator('[name='+name+']:checked').evaluateAll(inputs=>inputs.map(x=>x.value));
   assert.deepEqual(await selected('createSubcategories'),missing?[]:[expected.createSubcategory]);
   assert.deepEqual(await selected('createAudience'),missing?[]:[manual?'Professional':'University Student']);
   assert.deepEqual(await selected('createHost'),manual?['Company / Corporate / NGO']:variant==='shift'?['Student Organization / University']:[]);
  }
  await action(P,'create-draft-toggle');await action(P,'create-draft-new');
 }
 console.log('PASS PDF schedule, missing deadline, manual time overrides, separate URLs and draft reload.');
 await action(P,'existing-import');
 const pdf=await PDFDocument.create();
 pdf.addPage().drawText('Competition title: AI Workflow QA');
 const pdfFile={name:'notice.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())};
 const doc=await Packer.toBuffer(new Document({sections:[{children:[new Paragraph('Đơn vị tổ chức: QA Local'),new Paragraph('Miễn phí tham gia.')]}]}));
 const docFile={name:'notice.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:doc};
 await P.locator('#createImportFiles').setInputFiles([pdfFile,docFile]);
 await P.locator('#createImportText').fill('Mô tả: Sân chơi cho sinh viên.\nMỗi đội có 1–3 người.\nĐăng ký từ 08:00 ngày '+at(0)+' đến 19:00 ngày '+at(2));
 await action(P,'create-import-go');
 await P.locator('#ai-warnings').waitFor();
 assert.equal(await P.locator('#newTitle').inputValue(),'AI Workflow QA');
 assert.equal(await P.locator('#newOrg').inputValue(),'QA Local');
 assert.equal(await P.locator('#newMax').inputValue(),'3');
 assert.equal(await P.locator('#createAppEndTime').inputValue(),'19:00');
 await P.locator('#newMax').fill('4');
 await P.locator('#ai-warnings').getByText('Khác thể lệ').waitFor();
 for(const selector of ['#createCategory','#createType']){
  await P.locator(selector).selectOption(await P.locator(selector+' option').evaluateAll(xs=>xs.find(x=>x.value&&!x.disabled).value));
 }
 if(await P.locator('[name=createSubcategories]').count()){
  await P.locator('.creator-subcategory summary').first().click();
  await P.locator('[name=createSubcategories]').first().check();
 }
 await P.locator('#createDateStartText').fill(at(3));
 await P.locator('#createDateEndText').fill(at(5));
 await P.locator('#createSite').fill('https://example.test');
 await P.locator('[name=createHost]').first().check();
 await P.locator('[name=createAudience]').first().check();
 if(await P.locator('#create-location-trigger').count()){
  await P.locator('#create-location-trigger').click();
  await P.locator('[data-location-option]').first().click();
 }
 await P.locator('#create-basic .create-next button').last().click();
 await action(P,'create-template:free');
 const picker=P.locator('.creator-type-picker-add').first();
 await picker.locator('[data-creator-type-open]').click();
 await picker.getByRole('option',{name:/Short answer/}).click();
 await P.locator('#cQuestion0').fill('Bạn muốn thử thách gì?');
 await P.locator('#create-registration button[type=submit],#create-registration .create-next button').last().click();
 await action(P,'create-review-tab:event');
 await action(P,'create-review-back');
 await P.locator('#create-registration button[type=submit],#create-registration .create-next button').last().click();
 await P.locator('#createTerms').check();
 await action(P,'create-publish-confirm');
 await P.waitForURL(/\/competitions\/[a-f0-9-]{36}$/);
 const url=P.url(),id=url.split('/').at(-1);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM ai_rules WHERE competition_id=?').get(id).n,1);
 const round=h.sqlite.prepare('SELECT id FROM competition_rounds WHERE competition_id=?').get(id).id;
 await action(P,'go:host');
 await ai(P,'rules').click();
 await P.locator('#assistant').getByText('Khác thể lệ').waitFor();
 await P.locator('#ai-scope').selectOption(round);
 await P.locator('#ai-source').fill('Kinh nghiệm dự án: 60 điểm\nKết quả có số liệu: 40 điểm');
 await ai(P,'save').click();
 await P.locator('#ai-state').getByText('Đã lưu nguồn trả lời.').waitFor();
 await ai(P,'close').click();
 // Move only the isolated fixture through the registration and upload windows.
 h.sqlite.prepare('UPDATE competition_organizer SET registration_opens_at=? WHERE competition_id=?').run(Date.now()-60000,id);
 const path='/api/competitions/'+id+'/entries';
 const entry=(await call(path,201,{session:student.session,body:{team:'QA PDF',answers:['Nghiên cứu']}})).data.id;
 await call(path+'/'+entry+'/advance',200,{session:host.session,body:{}});
 h.sqlite.prepare('UPDATE competition_rounds SET starts_at=? WHERE id=?').run(Date.now()-1000,round);
 const cv=await PDFDocument.create();
 cv.addPage().drawText('Du an phan mem. Toi da giam thoi gian cho 30%.');
 const uploaded=await fetch(h.url+path+'/'+entry+'/pdf',{method:'POST',headers:{Cookie:student.session,Origin:h.url,'Content-Type':'application/pdf'},body:await cv.save()});
 assert.equal(uploaded.status,200);
 await P.locator('#host-info-form #ai-warnings').getByText('Khác thể lệ').waitFor();
 await action(P,'htab:teams');
 await action(P,'hround:build');
 await ai(P,'review').click();
 await P.locator('#ai-files [data-ai="check"]').click();
 await P.locator('#ai-files').getByText(/QA PDF.*100\/100/).waitFor();
 assert.equal(h.sqlite.prepare('SELECT status FROM entries WHERE id=?').get(entry).status,'submitted');
 await P.locator('#ai-tools summary').filter({hasText:'Kiểm tra một tài liệu riêng'}).click();
 await P.locator('#ai-text').fill('Tôi đã làm dự án. Đạt 35 lượt sử dụng.');
 await P.locator('#ai-tools details [data-ai="check"]').click();
 await P.locator('#ai-report').getByText(/100\/100/).waitFor();
 await P.locator('#ai-kind').selectOption('proposal');
 await P.locator('#ai-tools summary').filter({hasText:'Kiểm tra một tài liệu riêng'}).click();
 await P.locator('#ai-text').fill('Bài này có một dự án.');
 await P.locator('#ai-tools details [data-ai="check"]').click();
 await P.locator('#ai-report').getByText(/60\/100/).waitFor();
 await ai(P,'close').click();
 // Missing unweighted evidence stays visible even at full coverage of weighted criteria.
 await call('/api/competitions/'+id+'/ai/rules',200,{session:host.session,body:{scope:round,source:'Giải pháp: 100 điểm\nĐường dẫn demo bắt buộc.'}});
 await ai(P,'review').click();
 await P.locator('#ai-tools summary').filter({hasText:'Kiểm tra một tài liệu riêng'}).click();
 await P.locator('#ai-text').fill('Giải pháp hỗ trợ đọc màn hình. Tài liệu tham khảo: https://example.org/paper.pdf');
 await P.locator('#ai-tools details [data-ai="check"]').click();
 await P.locator('#ai-report').getByText('Chưa đủ bằng chứng bắt buộc').waitFor();
 assert.match(await P.locator('#ai-report').innerText(),/100\/100 · Cần xem lại/);
 assert.doesNotMatch(await P.locator('#ai-report').innerText(),/· 0\/0/);
 await P.locator('#ai-text').fill('Giải pháp hỗ trợ đọc màn hình. Demo: https://example.org/app');
 await P.locator('#ai-tools details [data-ai="check"]').click();
 await P.locator('#ai-report').getByText(/Có bằng chứng/).waitFor();
 assert.doesNotMatch(await P.locator('#ai-report').innerText(),/Chưa đủ bằng chứng bắt buộc/);
 await ai(P,'close').click();
 T=await open(student,390);
 await T.goto(url);
 assert.equal(await ai(P,'ask').count(),0,'the organizer keeps their own controls, not the participant launcher');
 await action(T,'etab:teams');
 const tabs=T.locator('.pool-tabs [data-a]');
 assert.deepEqual(await tabs.evaluateAll(xs=>xs.map(x=>x.dataset.a)),
  ['etab:teams','etab:rounds','etab:announcements','etab:discussion','etab:coming']);
 assert.equal(await T.locator('#ai-launcher').count(),1);
 assert.equal(await T.locator('.pool-support button').count(),0);
 await action(T,'etab:rounds');
 assert.equal(await T.locator('.pool-tabs [data-a="etab:rounds"]').getAttribute('aria-selected'),'true');
 assert.equal(await T.locator('#ai-launcher').count(),1);
 await ai(T,'ask').click();
 assert.deepEqual(await T.locator('#ai-scope').selectOption(round),[round]);
 await ai(T,'close').click();
 await T.locator('#ai-launcher').waitFor();
 assert.equal(await T.evaluate(()=>document.activeElement?.id),'ai-launcher');
 await action(T,'etab:overview');
 await ai(T,'ask').click();
 assert.equal(await ai(T,'review').count(),0);
 assert.equal(await T.locator('#ai-scope').count(),1,'registered participant retains the round picker');
 const ask=async(page,q)=>{await page.locator('#ai-question').fill(q);await ai(page,'send').click()};
 await ask(T,'Có mất phí không?');
 await T.locator('#ai-result').getByText(/Miễn phí/).first().waitFor();
 assert.equal(await T.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await ask(T,'Có xe buýt đưa đón không?');
 await T.locator('#ai-result').getByText(/Đã chuyển/).waitFor();
 await ai(P,'inbox').click();
 await P.locator('#ai-history textarea').first().fill('Ban tổ chức bố trí xe buýt đưa đón ở cổng trường.');
 await ai(P,'reply').click();
 await P.locator('#ai-history summary').first().click();
 await ai(P,'approve').click();
 await ai(P,'revoke').waitFor();
 await ai(T,'refresh').click();
 await T.locator('#ai-history').getByText(/cổng trường/).waitFor();
 const U=await open(other,390);await U.goto(url);
 await U.getByRole('button',{name:'Hỏi đáp về cuộc thi',exact:true}).click();
 assert.equal(await U.locator('#content [data-ai="ask"], .event-assistant-actions [data-a="ai:participant"]').count(),0);
 assert.equal(await U.locator('#ai-scope').count(),0,'pre-registration uses competition scope only');
 assert.equal(await U.locator('.ai-chat-messages').evaluate(el=>getComputedStyle(el).display),'grid');
 assert.equal(await U.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await ai(U,'close').click();
 await action(U,'etab:apply');
 const next=U.locator('.apply-actions .apply-next .btn').first();
 await next.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().bottom-innerHeight+32));
 await U.waitForFunction(()=>{
  const a=document.querySelector('#ai-launcher').getBoundingClientRect(),b=document.querySelector('.apply-actions .apply-next .btn').getBoundingClientRect();
  return !(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top);
 });
 assert.equal(await U.locator('#content [data-ai="ask"]').count(),0);
 await U.locator('#ai-launcher').click();
 assert.equal(await U.locator('#ai-scope').count(),0,'the registration form also uses competition scope only');
 const asked=U.waitForRequest(r=>r.url().endsWith('/ai/ask')&&r.method()==='POST');
 await U.locator('#ai-question').fill('Xe buýt đưa đón có không?');
 await U.locator('#ai-question').press('Enter');
 assert.deepEqual((await asked).postDataJSON(),{scope:'',question:'Xe buýt đưa đón có không?'});
 await U.locator('#ai-result').getByText(/BTC đã duyệt/).waitFor();
 const own=U.locator('.ai-chat-messages .ai-chat-bubble.is-user');
 assert.equal(await own.locator('.ai-chat-sender').innerText(),'Bạn');
 assert.equal(await own.locator('p').innerText(),'Xe buýt đưa đón có không?');
 assert.equal(await U.locator('#ai-result').getByText('Đã chuyển tới BTC',{exact:true}).count(),0);
 await ai(U,'close').click();
 await action(U,'etab:overview');
 await action(U,'etab:teams');
 await action(U,'etab:discussion');
 assert.equal(await U.locator('.pool-tabs [data-ai="ask"]').count(),0);
 assert.equal(await U.locator('.pool-discussion [data-ai="ask"]').count(),1);
 assert.equal(await U.locator('.pool-discussion #discussionSearch').count(),1);
 await U.getByRole('button',{name:'Hỏi về cuộc thi',exact:true}).click();
 assert.equal(await U.locator('#ai-discussion-entry').getAttribute('aria-expanded'),'true');
 assert.equal(await U.locator('#ai-launcher').getAttribute('aria-expanded'),'true');
 assert.equal(await U.locator('#ai-scope').count(),0);
 await ai(U,'close').click();
 assert.equal(await U.evaluate(()=>document.activeElement?.id),'ai-discussion-entry');
 await U.locator('#ai-launcher').click();
 assert.equal((await call('/api/competitions/'+id+'/ai/inbox',200,{session:other.session})).data.items.length,0);
 await ai(P,'revoke').click();
 await P.locator('#ai-history').getByText(/Đã thu hồi/).waitFor();
 await ask(U,'Xe buýt đưa đón có không?');
 const handed='Mình chưa có đủ thông tin để trả lời câu này. Mình đã chuyển câu hỏi cho ban tổ chức nhé.';
 await U.locator('#ai-result').getByText(handed,{exact:true}).waitFor();
 assert.equal(await U.locator('.ai-chat-messages .ai-chat-bubble.is-user').count(),1);
 await ask(U,'Xe buýt đưa đón có không?');
 await U.locator('#ai-result').getByText(/đã được gửi tới ban tổ chức trước đó/).waitFor();
 assert.equal(await U.locator('#ai-result').getByText(handed,{exact:true}).count(),0);
 await U.route('**/ai/ask',route=>route.abort());
 await ask(U,'Lịch hoạt động ngoài trời?');
 await U.locator('#ai-result').getByText(/Chưa xác nhận được việc gửi/).waitFor();
 assert.equal(await U.locator('#ai-result').getByText(handed,{exact:true}).count(),0);
 assert.equal(await U.locator('#ai-question').inputValue(),'Lịch hoạt động ngoài trời?');
 const locker='Có phải tủ gửi đồ miễn phí ở sảnh B không?';
 await ask(T,locker);
 await T.locator('#ai-history').getByText(locker,{exact:true}).waitFor();
 assert.match(await T.locator('#ai-result').innerText(),/Đã chuyển tới BTC/);
 assert.doesNotMatch(await T.locator('#ai-result').innerText(),/Miễn phí tham gia/);
 await ai(P,'refresh').click();
 await P.locator('#ai-history').getByText(locker,{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS v47 browser: PDF + DOCX, inline mismatch, publish, round criteria, CV/proposal, mobile questions, private replies, reuse and revocation.');
}catch(e){
 console.error(errors);
 for(const p of [P,T])if(p)console.error(p.url(),(await p.locator('#assistant,#dialog,#toast').allTextContents()).join(' ').slice(-600),await p.locator(':invalid').evaluateAll(xs=>xs.map(x=>x.id).slice(0,10)));
 throw e;
}finally{await browser?.close();await h.close()}
