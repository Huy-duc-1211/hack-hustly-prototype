import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startHarness } from './harness.mjs';
import { makeTester } from './contract.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const h=await startHarness(process.argv[2]);
let browser;
try{
 const {signup,call}=await makeTester(h),owner=await signup('qa-future-organizer');
 const now=Date.now(), day=86400000;
 const definition={title:'QA Future Registration',organization:'Synthetic QA',description:'Local-only prospective fixture.',
 registrationOpen:now+day,registrationClose:now+2*day,submissionClose:now+3*day,rounds:[
 {name:'Đăng ký',starts_at:now+day,ends_at:now+2*day,description:'',submission_kind:'none'},
 {name:'Nộp bài',starts_at:now+2*day,ends_at:now+3*day,description:'',submission_kind:'link'}]};
 const draft=(await call('/api/organizer/drafts',201,{session:owner.session,body:{configuration:definition}})).data;
 const event=(await call('/api/organizer/drafts/'+draft.id+'/publish',201,{session:owner.session,body:{revision:draft.revision}})).data;
 const route='/competitions/'+event.id;
 const imported=process.env.HH_SPARTICUZ_MODULE?await import(process.env.HH_SPARTICUZ_MODULE):null;
 const portable=imported?.default??imported;
 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH||(portable?await portable.executablePath():undefined),args:portable?portable.args.filter(a=>!['--disable-web-security','--allow-running-insecure-content'].includes(a)):[]});
 const ctx=await browser.newContext();
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():r.abort());
 const p=await ctx.newPage();
 await p.goto(h.url+'/');
 const c=p.locator('#live-cards').getByRole('link',{name:/QA Future Registration/});
 await c.waitFor({timeout:7500});
 assert.equal(await c.locator('.home-status').textContent(),'Sắp diễn ra');
 await c.click();
 const q=p.getByRole('dialog');
 await q.waitFor({timeout:7500});
 const quick=await q.locator('.home-deadline').textContent();
 await q.getByRole('link',{name:'Xem cuộc thi',exact:true}).click();
 await p.waitForURL(h.url+route,{timeout:7500});
 await p.getByRole('heading',{name:definition.title,exact:true}).waitFor({timeout:7500});
 assert.equal(await p.locator('.event-title .badge').textContent(),'Sắp diễn ra');
 assert.equal(await p.getByRole('button',{name:'Đăng nhập để đăng ký'}).count(),0);
 assert.equal(quick,'Sắp diễn ra','Status on future registration must match feed & event and not promise open registration.');
 console.log('PASS future-registration badge consistent in feed, quick preview, event detail and unavailable registration CTA.');
}finally{if(browser)await browser.close();await h.close();}
