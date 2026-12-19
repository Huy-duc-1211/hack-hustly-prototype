import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {request} from 'node:http';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';

const h=await startHarness(process.argv[2],{localAcademicDemo:true});
let browser;
try{
 await seedV47(h);
 const {call,create,signup}=await makeTester(h);
 const [host,other,solo,captain,teammate]=await Promise.all(
  ['btc-lab','other-demo-host','demo-solo','demo-captain','demo-member'].map(signup));
 const title='Academic AI Hackathon 2026';
 const now=Date.now();
 const post=(p,s,u,body)=>call(p,s,{session:u.session,body});
 const get=(p,s,u)=>call(p,s,{session:u.session});
 async function event(owner,{name=title,cv='Hồ sơ và CV',multi=true}={}){
  const c=await create(owner,{title:name});
  h.sqlite.prepare('INSERT INTO competition_organizer(competition_id,registration_opens_at,configuration,updated_at) VALUES(?,?,?,?)').run(c.id,now-60000,JSON.stringify({teamMin:1,teamMax:2}),now);
  if(multi)h.sqlite.prepare('INSERT INTO round_workflow_competitions(competition_id,created_at) VALUES(?,?)').run(c.id,now);
  const define=h.sqlite.prepare("INSERT INTO competition_rounds(id,competition_id,position,name,starts_at,ends_at,submission_kind) VALUES(?,?,?,?,?,?,'link')");
  const [first,second]=[crypto.randomUUID(),crypto.randomUUID()];
  define.run(first,c.id,1,cv,now-60000,now+600000);
  define.run(second,c.id,2,'Nộp proposal',now+660000,now+1800000);
  return {...c,first,second};
 }
 const demo=await event(host);
 const body={team:'Solo from participant browser',slogan:'Synthetic test',inviteIds:[]};
 const entryPath=demo.path+'/entries';
 await post(entryPath,422,solo,{...body,team:''});
 assert.equal((await get(entryPath,200,host)).data.entries.length,0);
 const invites=demo.path+'/team-invites';
 await post(invites,201,captain,{handle:teammate.handle});
 const [pending]=(await get(invites,200,captain)).data.invites;
 await post(entryPath,409,captain,{...body,team:'Consenting team',inviteIds:[pending.id]});
 await post(invites+'/'+pending.id+'/accept',200,teammate,{});
 assert.equal((await get(demo.path,200,teammate)).data.entry,null,'accepting is not a registration');
 const grouped=(await post(entryPath,201,captain,{...body,team:'Consenting team',inviteIds:[pending.id]})).data.id;
 assert.equal((await get(demo.path,200,teammate)).data.entry.id,grouped,'only explicit consent becomes enrollment');

 let id;
 if(process.env.HH_CHROMIUM_PATH){
  const {chromium}=createRequire(import.meta.url)('playwright');
  browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH});
  const p=await browser.newPage(), o=await browser.newPage();
  async function open(page,user){
   page.setDefaultTimeout(8500);
   await page.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():r.abort());
   await page.goto(h.url+'/login?next='+encodeURIComponent(demo.path.replace(/^\/api/,'')));
   await page.locator('[name=handle]').fill(user.handle);
   await page.locator('[name=password]').fill(user.password);
   await page.locator('form[data-form="login"] button[type=submit]').click();
   await page.locator('.event-page').waitFor();
  }
  await Promise.all([open(p,solo),open(o,host)]);
  const a=(page,key)=>page.locator('[data-a="'+key+'"]').first();
  await a(p,'etab:apply').click();
  await p.locator('#teamName').fill(body.team);
  await p.locator('#teamDraftSlogan').fill(body.slogan);
  await p.locator('#apply-team button:is([type="submit"],:not([type]))').last().click();
  await p.locator('#apply button:is([type="submit"],:not([type]))').last().click();
  const confirm=p.locator('#confirm-team button');
  if(!await confirm.isVisible())await a(p,'confirm-open').click();
  await p.locator('#confirm-team #slogan').fill(body.slogan);
  const registered=p.waitForResponse(r=>r.url().endsWith(entryPath)&&r.request().method()==='POST');
  await confirm.click();
  const response=await registered;
  assert.equal(response.status(),201,await response.text());
  id=(await response.json()).id;
  await p.locator('.pool-page').getByText(body.team,{exact:true}).last().waitFor();
  await a(o,'go:host').click();await a(o,'htab:teams').click();await a(o,'hround:build').click();
  const team=o.getByText(body.team,{exact:true}).last();
  await team.waitFor();
  assert.equal(await a(o,'v47-round-advance:'+id).count(),0,'same solo team already admitted');
  await a(p,'etab:rounds').click();await a(p,'part-round:build').click();
  await a(p,'phase-submit-open:build').waitFor();
  console.log('PASS browser: confirmed solo with no cover, same team appears in BTC CV round immediately, entrant can open CV submission.');
 }else{
  id=(await post(entryPath,201,solo,body)).data.id;
 }
 await post(entryPath,409,solo,body);
 const roster=(await get(entryPath,200,host)).data.entries;
 assert.deepEqual(roster.filter(x=>x.id===id).map(x=>[x.team,x.status,x.registration.members]),[[body.team,'advanced',[]]]);
 const flow=demo.path+'/round-workflow';
 assert.deepEqual((await get(flow,200,solo)).data.entries.map(x=>[x.round_id,x.entry_id,x.status]),[[demo.first,id,'advanced']]);
 assert.deepEqual((await get(flow,200,teammate)).data.entries.map(x=>[x.round_id,x.entry_id,x.status]),[[demo.first,grouped,'advanced']]);
 await post(flow+'/'+demo.second+'/entries/'+id+'/advance',409,host,{});
 await post(flow+'/'+demo.first+'/entries/'+id+'/link',422,solo,{url:'https://example.test/local-cv'});
 const pdf=await fetch(h.url+flow+'/'+demo.first+'/entries/'+id+'/pdf',{method:'POST',headers:{Cookie:solo.session,Origin:h.url,'Content-Type':'application/pdf'},body:'%PDF-1.4\n%%EOF'});
 assert.equal(pdf.status,201);
 await post(flow+'/'+demo.first+'/entries/'+id+'/review',409,host,{review:'Bản CV hợp lệ.'});
 assert.equal((await get(flow,200,solo)).data.entries.length,1,'CV review does not auto-admit the proposal round');
 await post(flow+'/'+demo.second+'/entries/'+id+'/advance',409,host,{});
 assert.equal((await get(flow,200,solo)).data.entries.length,1,'proposal remains private until the BTC publishes the list');
 for(const x of [await event(other),await event(host,{name:'Other title'}),await event(host,{cv:'Round one'}),await event(host,{multi:false})]){
  const unrelated=(await post(x.path+'/entries',201,solo,body)).data.id;
  assert.equal((await get(x.path,200,solo)).data.entry.status,'registered');
  assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM round_entry_state WHERE entry_id=?').get(unrelated).n,0);
 }
 // Exercise a non-loopback request URL entirely within the private QA runner.
 // A browser field must not activate a runtime-only switch.
 const alias=await event(host);
 const alternate='preview.hustly.test:'+new URL(h.url).port;
 const elsewhere=await new Promise((resolve,reject)=>{
  const req=request(h.url+alias.path+'/entries',{method:'POST',
   headers:{Host:alternate,Origin:'http://'+alternate,Cookie:solo.session,'Content-Type':'application/json'}},r=>{
   let data='';r.setEncoding('utf8');r.on('data',chunk=>data+=chunk);r.on('end',()=>resolve({status:r.statusCode,data}));
  });
  req.on('error',reject);req.end(JSON.stringify({...body,localAcademicDemo:true}));
 });
 assert.equal(elsewhere.status,201,elsewhere.data);
 const foreign=JSON.parse(elsewhere.data).id;
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM round_entry_state WHERE entry_id=?').get(foreign).n,0,'loopback condition must actually gate admission');
 const legacy=await event(host);
 const unverified=(await post(legacy.path+'/entries',201,solo,{team:'Legacy manual names',members:['Unverified name']})).data.id;
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) n FROM round_entry_state WHERE entry_id=?').get(unverified).n,0,'legacy free-text registrations still require manual approval');
 assert.deepEqual(h.sqlite.prepare('PRAGMA foreign_key_check').all(),[]);
 console.log('PASS opt-in local demo: exact owner/title/rounds, consent, duplicate rejection, no proposal auto-admission, unrelated contests unchanged.');
}finally{await browser?.close();await h.close()}
