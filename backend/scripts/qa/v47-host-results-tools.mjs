import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';
const h=await startHarness(process.argv[2]);await seedV47(h);
let browser;
try{
 const {signup,create,call}=await makeTester(h);
 const [host,team,otherTeam,rival]=await Promise.all(['qa-tools-owner','qa-tools-reviewed','qa-tools-participant','qa-tools-rival'].map(signup));
 const a=await create(host,{title:'Real results test A'}), b=await create(rival,{title:'Real results test B'});
 const entry=async(c,viewer,title)=>(await call(c.path+'/entries',201,{session:viewer.session,body:{team:title,slogan:'Local only'}})).data.id;
 const first=await entry(a,team,'Reviewed participant team'), pending=await entry(a,otherTeam,'Registered participant team'), external=await entry(b,team,'Rival competition team');
 const base=a.path+'/entries/'+first;
 await call(base+'/advance',200,{session:host.session,body:{}});
 await call(base+'/submit',200,{session:team.session,body:{url:'https://example.test/file'}});
 await call(base+'/review',200,{session:host.session,body:{review:'Synthetic reviewed'}});
 const certs=a.path+'/certificates', survey=a.path+'/survey', feedback=a.path+'/feedback';
 await call(certs+'/'+pending,409,{session:host.session,body:{label:'Early issuance must fail'}});
 await call(certs+'/'+external,409,{session:host.session,body:{label:'Foreign roster must fail'}});
 await call(certs+'/'+first,403,{session:team.session,body:{label:'Cannot issue own certificate'}});
 await call(feedback,409,{session:team.session,body:{answer:'No question yet'}});
 await call(survey,403,{session:rival.session,body:{question:'Not allowed'}});
 await call(feedback,403,{session:rival.session});
 if(process.env.HH_CHROMIUM_PATH){
  const {chromium}=createRequire(import.meta.url)('playwright');
  browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  const owner=await browser.newPage(), entrant=await browser.newPage();
  const errors=[];
  for(const p of [owner,entrant]){
   await p.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():r.abort());
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
   await p.addInitScript(()=>{window.print=()=>{};}); // No real print dialog in isolated browser.
  }
  async function login(p,viewer){
   await p.goto(h.url+'/login?next='+encodeURIComponent(a.path.replace('/api','')));
   await p.locator('[name=handle]').fill(viewer.handle);await p.locator('[name=password]').fill(viewer.password);
   await p.getByRole('button',{name:'Đăng nhập',exact:true}).click();await p.locator('.event-page').waitFor();
  }
  await login(owner,host);await owner.locator('.event-page [data-a="go:host"]').click();
  const tab=name=>owner.locator('[data-a="htab:'+name+'"]');
  const question='Điều gì dễ nhất trong cuộc thi?';
  await tab('survey').click();await owner.getByLabel('Câu hỏi khảo sát').fill(question);
  const wrote=owner.waitForResponse(r=>r.url().endsWith('/survey')&&r.request().method()==='POST');
  await owner.getByRole('button',{name:'Mở khảo sát',exact:true}).click();assert.equal((await wrote).status(),200);
  assert.equal((await call(survey,200,{session:team.session})).data.question,question);
  await login(entrant,team);
  await entrant.locator('.event-page [data-a="etab:results"]').click();
  const answer='Đọc thể lệ trên máy tính rất rõ.';
  await entrant.locator('#v47-real-answer').fill(answer);
  const answered=entrant.waitForResponse(r=>r.url().endsWith('/feedback')&&r.request().method()==='POST');
  await entrant.getByRole('button',{name:'Gửi phản hồi',exact:true}).click();assert.equal((await answered).status(),200);
  assert.equal((await call(feedback,200,{session:team.session})).data.answer,answer);
  assert.equal((await call(feedback,200,{session:otherTeam.session})).data.answer,null);
  await tab('certificate').click();
  assert.deepEqual(await owner.locator('#v47-cert-team option').evaluateAll(opts=>opts.map(x=>x.value)),['',first]);
  await owner.getByLabel('Đội nhận chứng nhận').selectOption(first);
  await owner.getByLabel('Tên chứng nhận').fill('Chứng nhận TEST thật');
  const issued=owner.waitForResponse(r=>r.url().endsWith(certs+'/'+first)&&r.request().method()==='POST');
  await owner.getByRole('button',{name:'Cấp chứng nhận',exact:true}).click();assert.equal((await issued).status(),201);
  await owner.getByText('Reviewed participant team · Chứng nhận TEST thật',{exact:true}).waitFor();
  await tab('survey').click();await owner.getByText(answer,{exact:true}).waitFor();
  assert.ok(await owner.getByLabel('Câu hỏi khảo sát').getAttribute('readonly')!==null);
  await entrant.reload();
  const resultTab=entrant.locator('[data-a="etab:results"]').first();
  await resultTab.waitFor();
  if(!await entrant.locator('[data-certificate]').isVisible())await resultTab.click();
  await entrant.getByText('Chứng nhận TEST thật',{exact:true}).waitFor();
  await entrant.getByRole('button',{name:'In chứng nhận',exact:true}).click();
  const cert=entrant.frameLocator('iframe[title="Chứng nhận"]');
  await cert.getByText('Chứng nhận TEST thật',{exact:true}).waitFor({state:'attached'});
  await cert.getByText('Reviewed participant team',{exact:true}).waitFor({state:'attached'});
  assert.equal((await call(certs,200,{session:otherTeam.session})).data.certificate,null);
  assert.equal((await call(certs,200,{session:team.session})).data.certificate.team,'Reviewed participant team');
  await call(certs+'/'+first,409,{session:host.session,body:{label:'Duplicate issuance rejected'}});
  await call(survey,409,{session:host.session,body:{question:'Cannot replace an answered question'}});
  assert.deepEqual(errors,[]);console.log('PASS Chromium v47: owner opens a D1 survey; signed-in team submits; owner sees anonymous response; only reviewed team selected/issued; own team sees and can print certificate; isolation and no JS errors.');
 }
 console.log('PASS SQLite: outsider cannot administer or read private responses; no survey bypass, award cannot be issued early, across competitions or by participant.');
}finally{await browser?.close();await h.close();}
