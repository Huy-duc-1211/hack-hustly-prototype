import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const h=await startHarness(process.argv[2]);
const dir=process.env.HH_QA_ARTIFACTS;if(dir)await mkdir(dir,{recursive:true});
const errors=[], failures=[], external=[];
const browsers=[];
try{
const {call,signup,create}=await makeTester(h);
const [host,team,other,outsider]=await Promise.all(['qa-ht-owner','qa-ht-target','qa-ht-other','qa-ht-visitor'].map(signup));
const c=await create(host,{title:'Synthetic Notice Audit'});
const path=c.path.replace('/api',''), p=c.path, np=p+'/announcements';
const set=(path,s,a,body)=>call(path,s,{session:a.session,body});
const entry=(await set(p+'/entries',201,team,{team:'Team Pine'})).data.id;
await set(p+'/entries',201,other,{team:'Team Moss'});

const open=async(account,width=1440)=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote'],timeout:18000});browsers.push(browser);
 const ctx=await browser.newContext(width===390?{viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width,height:920}});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():(external.push(r.request().url()),r.abort()));
 const page=await ctx.newPage();page.setDefaultTimeout(2700);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',async r=>{if(r.request().method()==='POST')console.log('QA browser POST',account?.handle,r.status(),new URL(r.url()).pathname,(await r.text().catch(()=>'' )).slice(0,180));});
 if(account){await page.goto(h.url+'/login?'+new URLSearchParams({next:path}));await page.getByLabel('Tên đăng nhập',{exact:true}).fill(account.handle);await page.getByLabel('Mật khẩu',{exact:true}).fill(account.password);await page.getByRole('main').getByRole('button',{name:'Đăng nhập',exact:true}).click();await page.waitForURL(h.url+path);await page.getByRole('button',{name:'Đăng xuất',exact:true}).waitFor();}
 if(!account)await page.goto(h.url+path);
 await page.locator('[data-hh-event-notices] .pool-notices').waitFor();
 return page;
};
const a=await open(host), t=await open(team,390), o=await open(other), v=await open(outsider), g=await open(null);
for(const [page,account] of [[a,host],[t,team],[o,other],[v,outsider],[g,null]]){
 assert.equal(await page.evaluate(async()=>(await (await fetch('/api/me')).json()).handle),account?.handle??null);
}
const notice=x=>x.locator('[data-hh-event-notices]');
const bell=x=>x.locator('#hh-engagement-bell');
const browserCheck=async(label,fn)=>{try{await fn();console.log('PASS '+label)}catch(e){failures.push(label+': '+e.message);console.log('FAIL '+failures.at(-1)); console.log('PAGE',await a.evaluate(()=>({body:document.body.dataset.screen,announcement:document.querySelector('[data-hh-event-notices]')?.innerText, activeForm:document.querySelector('.hh-notice-compose')?.outerHTML, result:document.querySelector('#event-feedback')?.innerText,url:location.pathname,msg:document.querySelector('#message')?.innerText}))); await shot(a,'failure-'+failures.length);}};
const shown=async(x)=>x.waitFor({state:'visible'});
const shot=async(x,name)=>{if(dir)await x.screenshot({path:new URL(name+'.png', 'file://'+dir.replace(/\/$/,'')+'/').pathname,fullPage:true});};
const button=(locator,label)=>locator.getByRole('button',{name:label,exact:true});
const card=(page,title)=>notice(page).locator('article').filter({hasText:title});
const reload=async x=>{await x.reload();await shown(notice(x).locator('.pool-notices'));};
const composer=()=>notice(a).locator('.hh-notice-compose');
const compose=async(title,message,audience,dt,pin=false)=>{
 await button(notice(a),'＋ Đăng thông báo').click();
 const f=composer();await f.getByLabel('Tiêu đề').fill(title);await f.getByLabel('Nội dung').fill(message);
 if(audience)await f.getByLabel('Đối tượng').selectOption(audience);
 if(audience==='team')await f.locator('select[name=targetEntryId]').selectOption({label:'Team Pine'});
 if(dt)await f.getByLabel('Thời điểm đăng (giờ Việt Nam)').fill(dt);
 if(pin)await f.getByLabel('Ghim thông báo').check();
 await button(f,'Đăng thông báo').click();await shown(card(a,title));
};
const base=Date.now();
const local=t=>new Date(t+7*3600000).toISOString().slice(0,16);
await browserCheck('event and personal inbox empty; guest has no bell (besides hidden placeholder)',async()=>{
 await shown(notice(g).getByText('Chưa có thông báo.',{exact:true}));
 assert.equal(await bell(g).isVisible(),false);
 await bell(t).locator('summary').click(); await shown(bell(t).getByText('Chưa có thông báo.',{exact:true}));
 await t.keyboard.press('Escape'); await bell(t).locator('details').evaluate(d=>{if(d.open)throw Error('Escape did not close bell')});
});
await browserCheck('owner opens composer, changes team selection, and cancels without persistence',async()=>{
 await button(notice(a),'＋ Đăng thông báo').click();
 const form=composer();await form.getByLabel('Tiêu đề').fill('Unsaved');
 await form.getByLabel('Đối tượng').selectOption('team');
 assert.deepEqual((await form.locator('select[name=targetEntryId] option').allTextContents()).sort(),['Chọn đội','Team Moss','Team Pine']);
 await shot(a,'01-owner-composer');
 await button(form,'Hủy').click();
 assert.equal(await card(a,'Unsaved').count(),0);
 assert.equal(await form.count(),0);
});
await browserCheck('title and body required in browser; no blank record',async()=>{
 await button(notice(a),'＋ Đăng thông báo').click();
 await button(composer(),'Đăng thông báo').click();
 assert.equal(await composer().evaluate(x=>x.checkValidity()),false);
 await button(composer(),'Hủy').click();
});
await browserCheck('post public, participants-only and targeted with real form; pin first',async()=>{
 await compose('Public pinned note','Hello browser!\nSecond line.','public',null,true);
 await compose('Registered teams note','For registered teams.','participants');
 await compose('Pine targeted note','Only Pine sees this.','team');
 const articles=await notice(a).locator('article').allTextContents();assert.match(articles[0],/Public pinned note.*Đã ghim/);
 assert.match(articles[1]+' '+articles[2],/Chỉ đội đã chọn · Team Pine/);
 await reload(t);await reload(o);await reload(v);await reload(g);
 assert.deepEqual(await Promise.all([t,o,v,g].map(x=>notice(x).locator('article').count())),[3,2,1,1]);
 assert.equal(await button(notice(v),'＋ Đăng thông báo').count(),0);
 assert.equal(await card(g,'Public pinned note').locator('p.notice-card-copy').textContent(),'Hello browser!\nSecond line.');
});
const scheduleAt=Math.floor((base+24*3600*1000)/60000)*60000;
await browserCheck('datetime accepted at UTC+7, scheduled hidden; editing future audience/time',async()=>{
 await compose('Future posted','Not now','public',local(scheduleAt));
 const lst=(await call(np,200,{session:host.session})).data.announcements;
 const initial=lst.find(x=>x.title==='Future posted');assert.equal(initial.publish_at,scheduleAt);
 await reload(g);assert.equal(await card(g,'Future posted').count(),0);
 await button(card(a,'Future posted'),'Chỉnh sửa').click();
 await composer().getByLabel('Đối tượng').selectOption('participants');
 await composer().getByLabel('Thời điểm đăng (giờ Việt Nam)').fill(local(scheduleAt+3600000));
 await button(composer(),'Lưu thay đổi').click();
 await shown(card(a,'Future posted').getByText(/Tất cả đội đã đăng ký.*Đã hẹn giờ/));
 const updated=(await call(np,200,{session:host.session})).data.announcements.find(x=>x.id===initial.id);
 assert.equal(updated.publish_at,scheduleAt+3600000);
 h.sqlite.prepare('UPDATE announcements SET publish_at=? WHERE id=?').run(Date.now()-1,initial.id);
 await reload(t);await reload(g);
 await shown(card(t,'Future posted'));assert.equal(await card(g,'Future posted').count(),0);
});
await browserCheck('published editor keeps audience/time locked and can edit body/title and toggle pin',async()=>{
 await button(card(a,'Public pinned note'),'Chỉnh sửa').click();
 const f=composer();
 assert.equal(await f.getByLabel('Đối tượng').isDisabled(),true);
 assert.equal(await f.getByLabel('Thời điểm đăng (giờ Việt Nam)').isDisabled(),true);
 await f.getByLabel('Ghim thông báo').uncheck();
 await f.getByLabel('Tiêu đề').fill('Updated public note');
 await f.getByLabel('Nội dung').fill('Edited public text');
 await button(f,'Lưu thay đổi').click();
 await shown(card(a,'Updated public note').getByText('Edited public text'));
 assert.doesNotMatch(await card(a,'Updated public note').innerText(),/Đã ghim/);
});
await browserCheck('organizer delete cancel, then confirm',async()=>{
 a.once('dialog',d=>d.dismiss());await button(card(a,'Updated public note'),'Xóa').click();await shown(card(a,'Updated public note'));
 a.once('dialog',d=>d.accept());await button(card(a,'Updated public note'),'Xóa').click();
 await card(a,'Updated public note').waitFor({state:'detached'});
 await reload(g);assert.equal(await card(g,'Updated public note').count(),0);
});
await browserCheck('notification item Deep-link, badge, one read, article filters, read-all, reload and second-account isolation',async()=>{
 await reload(t); await reload(o);
 await bell(t).locator('summary').click();
 await shown(bell(t).getByRole('link',{name:/Pine targeted note/}));
 const summary=bell(t).locator('summary');
 await t.waitForFunction(()=>document.querySelector('#hh-engagement-bell summary').getAttribute('aria-label')==='Thông báo, 3 chưa đọc');
 assert.ok((await bell(t).getByRole('link',{name:/Pine targeted note/}).getAttribute('href')).endsWith(path+'#ev-updates'));
 await shot(t,'02-entrant-bell-mobile');
 await bell(t).locator('article').filter({hasText:'Pine targeted note'}).getByRole('button',{name:'Đã đọc',exact:true}).click();
 await t.waitForFunction(()=>document.querySelector('#hh-engagement-bell summary').getAttribute('aria-label')==='Thông báo, 2 chưa đọc');
 await bell(t).locator('summary').press('Escape');
 await button(notice(t),'Chưa đọc · 2').click();
 assert.equal(await card(t,'Pine targeted note').count(),0);
 await button(card(t,'Registered teams note'),'Đánh dấu đã đọc').click();
 await shown(button(notice(t),'Chưa đọc · 1'));
 await bell(t).locator('summary').click();
 await button(bell(t),'Đọc tất cả').click();
 await shown(notice(t).getByText('Không có thông báo chưa đọc.',{exact:true}));
 await reload(t);await shown(button(notice(t),'Chưa đọc · 0'));
 assert.equal((await call('/api/notifications',200,{session:other.session})).data.unread,2);
 assert.equal((await call('/api/notifications',200,{session:outsider.session})).data.unread,0);
});
await browserCheck('notification bell supports mobile width + responsive popover within viewport',async()=>{
 if(!(await bell(t).locator('details').evaluate(x=>x.open)))await bell(t).locator('summary').click();
 const bb=await bell(t).locator('.hh-bell-panel').boundingBox(), wt=await t.evaluate(()=>innerWidth);
 assert.ok(bb&&bb.x>=0&&bb.x+bb.width<=wt,JSON.stringify({bb,wt}));
 await shown(bell(t).getByRole('link',{name:/Pine targeted note/}));
 await bell(t).getByRole('link',{name:/Pine targeted note/}).click();
 assert.equal(new URL(t.url()).hash,'#ev-updates');
 await t.getByRole('link',{name:'← Quay lại hackHustly',exact:true}).click();
 await t.waitForURL(h.url+'/');
 await shown(bell(t).locator('summary'));
 assert.equal(await t.locator('#hh-engagement-bell').count(),1);
 await t.goto(h.url+path);
 await shown(bell(t).locator('summary'));
});
await browserCheck('one-question survey: open, valid submission, reload persistence, own answer only and anonymous owner response, question freeze',async()=>{
 const owner=a.locator('#event-feedback'), candidate=t.locator('#event-feedback'), competing=o.locator('#event-feedback');
 assert.equal(await candidate.count(),0);
 await owner.getByLabel('Câu hỏi').fill('Mức hài lòng của đội?');await Promise.all([a.waitForResponse(r=>r.url().endsWith('/survey')&&r.request().method()==='POST'),button(owner,'Lưu câu hỏi phản hồi').click()]);
 await reload(t);
 await candidate.getByLabel('Mức hài lòng của đội?').fill('Phản hồi test bí mật.');
 await button(candidate,'Gửi phản hồi').click();
 await shown(t.getByText('Đã cập nhật dữ liệu.',{exact:true})).catch(()=>{});
 await reload(t);
 assert.equal(await candidate.getByLabel('Mức hài lòng của đội?').inputValue(),'Phản hồi test bí mật.');
 await reload(o);assert.equal(await competing.getByLabel('Mức hài lòng của đội?').inputValue(),'');
 await reload(v);assert.equal(await v.locator('#event-feedback').count(),0);
 await reload(a);await shown(owner.getByText('Phản hồi test bí mật.',{exact:true}));
 await owner.getByLabel('Câu hỏi').fill('Không được đổi khi có trả lời?');
 await button(owner,'Lưu câu hỏi phản hồi').click();
 await shown(a.getByText('Đã có phản hồi; không thể đổi câu hỏi của khảo sát này.',{exact:true}));
});
await browserCheck('certificate can only be issued after review, appears only to that team, print button invokes browser print',async()=>{
 assert.equal(await button(a.locator('#event-certificates'),'Cấp chứng nhận').count(),0);
 await set(p+'/entries/'+entry+'/advance',200,host,{});
 await set(p+'/entries/'+entry+'/submit',200,team,{url:'https://example.com/qa-artifact'});
 await set(p+'/entries/'+entry+'/review',200,host,{review:'Local QA review'});
 await reload(a);
 const form=a.locator('#event-certificates').locator('form').filter({hasText:'Team Pine'});
 await form.getByLabel('Tên chứng nhận').fill('Chứng nhận kiểm thử');
 await button(form,'Cấp chứng nhận').click();
 await shown(a.locator('#event-certificates').getByText('Team Pine · Chứng nhận kiểm thử',{exact:true}));
 assert.equal(await form.count(),0);
 await reload(t);
 const cert=t.locator('#live-cert-print');
 await shown(cert.getByRole('heading',{name:'Chứng nhận kiểm thử',exact:true}));
 await t.evaluate(()=>{window.print=()=>document.body.dataset.printCalled='yes';});
 await button(cert,'In chứng nhận').click();
 assert.equal(await t.locator('body').getAttribute('data-print-called'),'yes');
 await reload(o);assert.equal(await o.locator('#live-cert-print').count(),0);
 await shot(t,'03-entrant-certificate-mobile');
});
console.log('GAPS',JSON.stringify(await a.evaluate(()=>({
 bellSettings:!!document.querySelector('.hh-bell [data-settings],.hh-bell [aria-label*="Cài đặt"]'),
 emailVisible:document.body.innerText.includes('Không gửi email tự động.'),
 multipleSurveyFields:document.querySelectorAll('#event-feedback form textarea').length
}))));
console.log('external origins blocked',JSON.stringify([...new Set(external.map(x=>new URL(x).origin))]));console.log('page errors',JSON.stringify(errors));
if(failures.length||errors.length)process.exitCode=1;
}finally{await Promise.all(browsers.map(b=>b.close()));await h.close();}
