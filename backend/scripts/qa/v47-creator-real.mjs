import assert from 'node:assert/strict';
import {seedV47} from './seed-v47.mjs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=resolve(process.argv[2]);
const {startHarness}=await import(pathToFileURL(root+'/backend/scripts/qa/harness.mjs'));
const {makeTester}=await import(pathToFileURL(root+'/backend/scripts/qa/contract.mjs'));
const {chromium}=createRequire(import.meta.url)('playwright');
const h=await startHarness(root);
await seedV47(h);
let browser;
const withBanner=process.env.V47_QA_BANNER==='1';
const cover=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR+QAAAAASUVORK5CYII=','base64');
const ids=['8f60a53a-24b2-455a-ae02-6346d40142cf','14002697-b0f2-49d3-a7f4-d529bb339753'];
const paths=ids.map(id=>'/competitions/'+id);
const organizerPath=i=>'/api'+paths[i]+'/organizer';
const toTimestamp=d=>Date.now()+d*864e5;
const clock=(d)=>new Date(toTimestamp(d)+7*36e5).toISOString().slice(0,10).split('-').reverse().join('/');
try{
 const {call,signup}=await makeTester(h);
 const [hostA,hostB,entrant]=await Promise.all(['local-owner-v47-a','local-owner-v47-b','local-entrant-v47'].map(signup));
 const hosts=[hostA,hostB];
 const owners=hosts.map(host=>h.sqlite.prepare('SELECT id FROM accounts WHERE handle=?').get(host.handle).id);
 const beforeRevision=[];
 for(let i=0;i<ids.length;i++){
  const id=ids[i],title='Local TEST '+(i+1), now=Date.now(), regClose=toTimestamp(5), submission=toTimestamp(7);
  h.sqlite.prepare('INSERT INTO competitions(id,owner_id,title,organization,description,registration_close,submission_close,visibility,created_at,competition_type) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,owners[i],title,'Working organizer '+i,'Isolated original v47 test only',regClose,submission,'published',now,'Hackathon');
  if(i===0) {
   const metadata={teamMin:1,teamMax:4,questions:['Synthetic question'],location:'Hà Nội',booklet:'https://example.test/booklet',prizes:[{title:'Existing prize',description:'Never overwrite'}],contacts:[{name:'Contact',role:'BTC',url:'https://example.test/contact'}]};
   h.sqlite.prepare('INSERT INTO competition_organizer(competition_id,registration_opens_at,configuration,revision,updated_at) VALUES(?,?,?,?,?)').run(id,toTimestamp(-2),JSON.stringify(metadata),2,now);
   h.sqlite.prepare('INSERT INTO competition_rounds(id,competition_id,position,name,description,starts_at,ends_at,submission_kind) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),id,1,'Existing real round','Never overwrite',regClose,submission,'link');
  }
  await call('/api'+paths[i]+'/entries',201,{session:entrant.session,body:{team:'Local team '+i,slogan:'slogan',members:['Example teammate'],answers:i===0?['answer']:[]}});
  await call(organizerPath(i),401);
  await call(organizerPath(i),403,{session:hosts[1-i].session});
  await call(organizerPath(i),403,{session:entrant.session});
  beforeRevision.push((await call(organizerPath(i),200,{session:hosts[i].session})).data);
 }
 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[],external=[],requests=[];
 async function open(account,width=1440){
  const context=await browser.newContext({locale:'en-US',viewport:{width,height:900}});
  await context.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():(external.push(r.request().url()),r.abort()));
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).pathname.startsWith('/api/'))requests.push(new URL(r.url()).pathname);});
  p.setDefaultTimeout(6500);
  await p.goto(h.url+'/login');
  const f=p.locator('form[data-form="login"]'), done=p.waitForURL(h.url+'/');
  await f.locator('[name=handle]').fill(account.handle);
  await f.locator('[name=password]').fill(account.password);
  await f.locator('button[type=submit]').click();await done;
  await p.locator('.home-listcard').first().waitFor();
  return p;
 }
 const [A,B,T]=await Promise.all([open(hostA),open(hostB,390),open(entrant)]);
 const pages=[A,B];
 const P=A;
 await P.goto(h.url+'/');await P.locator('.home-listcard').first().waitFor();
 await P.locator('header#header [data-a="go:create"]').first().click();
 await P.locator('#create-basic').waitFor();
 const initialCreates=h.sqlite.prepare('SELECT count(*) as n FROM competitions').get().n;
 const initialDrafts=h.sqlite.prepare('SELECT count(*) as n FROM organizer_drafts').get().n;
 const startWrites=requests.length;
 await P.locator('#create-basic button[type=submit],#create-basic .create-next button').last().click();
 assert.equal(await P.locator('#newTitle').evaluate(e=>e.validity.valueMissing),true);
 const popup=P.locator('#dialog [data-a=close-dialog]').first();
 if(await popup.isVisible())await popup.click();
 const title='QA native v47 creator';
 await P.locator('#newTitle').fill(title);
 await P.locator('#newOrg').fill('TEST Local');
 await P.locator('#newDesc').fill('TEST real synthetic v47 description');
 if(withBanner){
  await P.locator('#newBanner').setInputFiles({name:'test-cover.png',mimeType:'image/png',buffer:cover});
  await P.waitForFunction(()=>document.querySelector('#preview-banner-image')?.naturalWidth===1);
 }
 async function selectFirst(sel){
  const v=await P.locator(sel+' option').evaluateAll(xs=>xs.find(o=>o.value&&!o.disabled)?.value||'');
  assert.ok(v,sel);
  await P.locator(sel).selectOption(v);
 }
 await selectFirst('#createCategory');
 const sub=P.locator('[name=createSubcategories]').first();
 if(await sub.count()){
  const summary=P.locator('.creator-subcategory summary').first();
  if(await summary.count())await summary.click();
  await sub.check();
 }
 await selectFirst('#createType');
 await P.locator('#createDateStartText').fill(clock(2));
 await P.locator('#createDateEndText').fill(clock(10));
 await P.locator('#createAppStartText').fill(clock(withBanner?-1:0));
 await P.locator('#createAppEndText').fill(clock(1));
 await P.locator('#createSite').fill('https://example.test');
 await P.locator('#newMin').fill('1');
 await P.locator('#newMax').fill('3');
 await P.locator('[name=createHost]').first().check();
 await P.locator('[name=createAudience]').first().check();
 const loc=P.locator('#create-location-trigger');
 if(await loc.count()){
  await loc.click();
  await P.locator('[data-location-option]').first().click();
 }
 await P.locator('#create-basic .create-next button').last().click();
 try{await P.locator('#create-registration').waitFor({timeout:4000});}catch(e){
  console.log('WIZARD validation diagnostics',await P.locator('[aria-invalid=true]').evaluateAll(xs=>xs.map(x=>x.id)),await P.locator('#create-basic :invalid').evaluateAll(xs=>xs.map(x=>x.id)),await P.locator('#toast').innerText());throw e;
 }
 await P.locator('[data-a="create-template:free"]').click();
 const picker=P.locator('.creator-type-picker-add').first();
 await picker.locator('[data-creator-type-open]').click();
 await picker.getByRole('option',{name:/Short answer/}).click();
 await P.locator('#cQuestion0').fill('Synthetic question');
 await P.locator('#create-registration button[type=submit],#create-registration .create-next button').last().click();
 await P.locator('[data-a="create-review-tab:event"]').first().click();
 await P.locator('[data-a="create-review-back"]').first().click();
 await P.locator('#create-registration button[type=submit],#create-registration .create-next button').last().click();
 await P.locator('#createTerms').check();
 await P.locator('[data-a="create-publish-confirm"]').click();
 await P.waitForURL(/\/competitions\/[a-f0-9-]{36}$/, {timeout:12000});
 await P.locator('.event-page h1').waitFor();
 assert.equal(await P.locator('.event-page h1').textContent(),title);
 const id=new URL(P.url()).pathname.split('/').at(-1), row=h.sqlite.prepare('SELECT owner_id,title FROM competitions WHERE id=?').get(id);
 assert.equal(row.owner_id,owners[0]); assert.equal(row.title,title);
 assert.equal(h.sqlite.prepare('SELECT count(*) as n FROM competitions').get().n,initialCreates+1);
 assert.equal(h.sqlite.prepare('SELECT count(*) as n FROM organizer_drafts').get().n,initialDrafts+1);
 assert.deepEqual(requests.slice(startWrites),['/api/organizer/drafts','/api/organizer/drafts/'+id+'/publish']);
 assert.equal((await call('/api/mine',200,{session:hostA.session})).data.organized.some(c=>c.id===id),true);
 assert.equal((await call('/api/mine',200,{session:hostB.session})).data.organized.some(c=>c.id===id),false);
 console.log('PASS original v47 Back/preview/consent wizard creates real D1 draft and publishes into canonical detail and owner Activity.');
 if(withBanner){
  const picture='/api/competitions/'+id+'/banner';
  await P.waitForFunction(url=>[...document.images].some(i=>i.getAttribute('src')===url&&i.complete&&i.naturalWidth===1),picture);
  await T.goto(h.url+'/competitions/'+id);
  await T.waitForFunction(url=>[...document.images].some(i=>i.getAttribute('src')===url&&i.complete&&i.naturalWidth===1),picture);
  await T.reload();await T.waitForFunction(url=>[...document.images].some(i=>i.getAttribute('src')===url&&i.naturalWidth===1),picture);
  await T.goto(h.url+'/');await T.locator('.home-listcard').first().waitFor();
  await T.locator('#query').fill(title);await T.locator('#search button[type=submit],#search button.primary').first().click();
  await T.locator('[data-a="real-competition:'+id+'"] img').first().waitFor();
  const req=async (ref,session)=>fetch(h.url+ref,{headers:session?{Cookie:session}:{}});
  const delivered=await req(picture,entrant.session);
  assert.equal(delivered.status,200);assert.equal(delivered.headers.get('content-type'),'image/png');assert.equal(delivered.headers.get('cache-control'),'private, no-store');
  assert.equal(delivered.headers.get('x-content-type-options'),'nosniff');assert.deepEqual(Buffer.from(await delivered.arrayBuffer()),cover);
  assert.equal((await req(picture)).status,401);
  for(const old of ids)assert.equal((await req('/api/competitions/'+old+'/banner',hostA.session)).status,404);
  const originalRows=await call('/api/v47-samples',200,{session:hostA.session});
  assert.equal((await req('/api/competitions/'+originalRows.data.competitions[0].id+'/banner',hostA.session)).status,404);
  await call(picture,405,{session:hostA.session,body:{}});
  await call('/api/competitions/'+id+'/entries',201,{session:entrant.session,body:{team:'Cover fixture entry',note:'Synthetic',slogan:'No production access.',answers:['Local response']}});
  await call('/api/competitions/'+id+'/close',200,{session:hostA.session,body:{}});
  assert.equal((await req(picture,hostA.session)).status,200);assert.equal((await req(picture,entrant.session)).status,200);assert.equal((await req(picture,hostB.session)).status,404);
  console.log('PASS preview, native protected detail including reload, Home card, byte-identical authenticated cover; archived owner/entrant authorized but unrelated account denied, prior fixtures unchanged.');
  const now=Date.now(),payload={title:'Atomic Banner QA',organization:'Synthetic',description:'Synthetic',registrationOpen:now-86400000,registrationClose:now+86400000,submissionClose:now+2*86400000,rounds:[{name:'Final',starts_at:now+86400000,ends_at:now+2*86400000,submission_kind:'link'}]};
  const draft=(await call('/api/organizer/drafts',201,{session:hostA.session,body:{configuration:payload}})).data;
  const post=(bytes,session=hostA.session,revision=draft.revision)=>{
   const body=new FormData;body.set('configuration',JSON.stringify({revision}));body.set('cover',new Blob([bytes],{type:'image/png'}),'cover.png');
   return fetch(h.url+'/api/organizer/drafts/'+draft.id+'/publish',{method:'POST',headers:{Origin:h.url,Cookie:session},body});
  };
  assert.equal((await post(cover,hostB.session)).status,404);assert.equal((await post(cover,hostA.session,draft.revision+1)).status,409);
  assert.equal((await post(cover.subarray(0,24))).status,422);assert.equal((await post(Buffer.alloc(384*1024+1))).status,413);
  assert.equal(h.sqlite.prepare('SELECT count(*) AS n FROM competitions WHERE id=?').get(draft.id).n,0);assert.equal(h.sqlite.prepare('SELECT count(*) AS n FROM competition_banners WHERE competition_id=?').get(draft.id).n,0);
  assert.equal((await req('/api/competitions/'+draft.id+'/banner',hostA.session)).status,404);
  const duplicate=await Promise.all([post(cover),post(cover)]);assert.deepEqual(duplicate.map(a=>a.status).sort(),[201,409]);
  assert.equal(h.sqlite.prepare('SELECT count(*) AS n FROM competition_banners WHERE competition_id=?').get(draft.id).n,1);
  console.log('PASS atomic publish with cover (wrong owner, stale revision, invalid/oversize binary, no prepublication exposure or partial state, racing publish made one cover).');
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(external,[]);
}finally{if(browser)await browser.close();await h.close();}
