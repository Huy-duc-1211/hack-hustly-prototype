import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';
const h=await startHarness(process.argv[2]);await seedV47(h);
const {chromium}=createRequire(import.meta.url)('playwright');
let browser;
const at=d=>new Date(Date.now()+d*86400000+7*3600000).toISOString().slice(0,10).split('-').reverse().join('/');
const pdf=Buffer.from('%PDF-1.4\nTwo tested phases.\n%%EOF\n');
try{
 const {signup,call}=await makeTester(h);
 const [host,entrant,outsider]=await Promise.all(['qa-realround-owner','qa-realround-player','qa-realround-outsider'].map(signup));
 const errors=[];
 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 async function browserFor(who){
  const context=await browser.newContext({locale:'en-US',viewport:{width:1440,height:900}});
  await context.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():r.abort());
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  await p.goto(h.url+'/login');const f=p.locator('form[data-form=login]');
  await f.locator('[name=handle]').fill(who.handle);await f.locator('[name=password]').fill(who.password);
  await f.locator('button[type=submit]').click();await p.locator('.home-listcard').first().waitFor();
  return p;
 }
 const [owner,player]=await Promise.all([browserFor(host),browserFor(entrant)]);
 const a=(p,k)=>p.locator('[data-a="'+k+'"]').first();
 await owner.locator('header#header [data-a="go:create"]').first().click();
 await owner.locator('#create-basic').waitFor();
 const cover=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+MzFsAAAAASUVORK5CYII=','base64');
 await owner.locator('#newBanner').setInputFiles({name:'round-cover.png',mimeType:'image/png',buffer:cover});
 const fields={newTitle:'Native independent rounds proof',newOrg:'QA Local',newDesc:'Two native submission windows',createDateStartText:at(2),createDateEndText:at(8),createAppStartText:at(0),createAppStartTime:'00:01',createAppEndText:at(1),createSite:'https://example.test'};
 for(const [key,value] of Object.entries(fields))await owner.locator('#'+key).fill(value);
 for(const field of ['#createCategory','#createType']){
  const v=await owner.locator(field+' option').evaluateAll(o=>o.find(x=>x.value&&!x.disabled)?.value);
  await owner.locator(field).selectOption(v);
 }
 const sub=owner.locator('[name=createSubcategories]').first();
 if(await sub.count()){
  const summary=owner.locator('.creator-subcategory summary').first();
  if(await summary.count())await summary.click();
  await sub.check();
 }
 await owner.locator('[name=createHost]').first().check();
 await owner.locator('[name=createAudience]').first().check();
 const loc=owner.locator('#create-location-trigger');if(await loc.count()){await loc.click();await owner.locator('[data-location-option]').first().click();}
 await owner.locator('#newMin').fill('1');await owner.locator('#newMax').fill('3');
 await owner.locator('#v47-round-workflow').check();
 await owner.locator('#cRoundName0').fill('Build One');
 await owner.locator('#cRoundStart0Text').fill(at(2));await owner.locator('#cRoundEnd0Text').fill(at(4));
 await a(owner,'create-add:rounds').click();
 await owner.locator('#cRoundName1').fill('Build Two');
 await owner.locator('#cRoundStart1Text').fill(at(5));await owner.locator('#cRoundEnd1Text').fill(at(8));
 assert.ok(await owner.locator('#v47-round-workflow').isChecked());
 await owner.locator('#create-basic .create-next button').last().click();
 try{await owner.locator('#create-registration').waitFor();}catch(e){console.log('Creator',await owner.locator('#toast').innerText(),await owner.locator('#create-basic :invalid').evaluateAll(xs=>xs.map(x=>x.id)));throw e;}
 await a(owner,'create-template:free').click();
 const picker=owner.locator('.creator-type-picker-add').first();
 await picker.locator('[data-creator-type-open]').click();
 await picker.getByRole('option',{name:/Short answer/}).click();
 await owner.locator('#cQuestion0').fill('Synthetic question');
 await owner.locator('#create-registration .create-next button').last().click();
 await a(owner,'create-review-tab:event').click();
 await a(owner,'create-review-back').click();
 await owner.locator('#create-registration .create-next button').last().click();
 await owner.locator('#createTerms').check();
 await a(owner,'create-publish-confirm').click();
 try{await owner.waitForURL(/\/competitions\/[a-f0-9-]{36}$/, {timeout:9000});}catch(err){console.log('Publish',await owner.locator('#toast').innerText());throw err;}
 const url=owner.url(),path='/api'+new URL(url).pathname;
 assert.equal((await call(path,200,{session:host.session})).data.competition.has_banner,1);
 const raster=await owner.evaluate(async path=>{const r=await fetch(path+'/banner');return {status:r.status,bytes:Array.from(new Uint8Array(await r.arrayBuffer()))};},path);
 assert.equal(raster.status,200);assert.deepEqual(Buffer.from(raster.bytes),cover);
  const meta=(await call(path+'/rounds',200,{session:host.session})).data;
 assert.equal(meta.round_workflow,true);
 assert.deepEqual(meta.rounds.map(r=>[r.name,r.submission_kind]),[['Build One','link'],['Build Two','link']]);
 const signed=(await call(path+'/entries',201,{session:entrant.session,body:{team:'One proper test team',slogan:'QA',answers:['Synthetic answer']}})).data.id;
 const [r1,r2]=meta.rounds;
 // Isolated database only: accelerate two time windows rather than running browser overnight.
 const unlock=h.sqlite.prepare('UPDATE competition_rounds SET starts_at=?,ends_at=? WHERE id=?');
 const clock=Math.floor(Date.now()/60000)*60000;
 const cardPage=await owner.context().newPage();
 const deadline=(await call(path,200,{session:host.session})).data.competition.registration_close;
 await cardPage.clock.setFixedTime(new Date(deadline-90000));
 await cardPage.goto(h.url+'/?v47-page=activities');
 await cardPage.locator('[data-p="activity-tab:Competitions"]').click();
 const card=cardPage.locator('.activity-contest[data-a$=":'+path.split('/').pop()+'"]');
 await card.locator('.activity-art img').waitFor();
 await card.getByText(/00:01:30/).waitFor();
 await cardPage.clock.setFixedTime(new Date(deadline-1000));
 await card.getByText(/00:00:01/).waitFor();
 await cardPage.clock.setFixedTime(new Date(deadline));
 await card.getByText('Registration closed',{exact:true}).waitFor();
 await cardPage.close();
 unlock.run(clock-600000,clock+600000,r1.id);
 async function hostRound(key){
  await a(owner,'go:host').click();await a(owner,'htab:teams').click();
  await a(owner,'hround:'+key).click();
  await owner.getByText('One proper test team',{exact:true}).last().waitFor();
 }
 async function action(p,where,work,status){
  const got=p.waitForResponse(r=>r.url().endsWith(where)&&r.request().method()==='POST');
  await work();const res=await got;assert.equal(res.status(),status,await res.text());
 }
 const routes=[path+'/round-workflow/'+r1.id+'/entries/'+signed,path+'/round-workflow/'+r2.id+'/entries/'+signed];
 async function submission(key,route,filename){
  // Only the test tab starts before the opening time. The API clock stays real.
  await player.clock.setFixedTime(new Date(clock-660000));
  await player.goto(url);
  try{await player.locator('#content .event-page, #content .pool-page').first().waitFor();}catch(e){console.log('COLD ROUND',player.url(),await player.locator('#content').innerText(),errors);throw e;}
  if(!await a(player,'etab:rounds').isVisible())await a(player,'etab:team').click();
  await a(player,'etab:rounds').click();
  await a(player,'part-round:'+key).click();
  const open=a(player,'phase-submit-open:'+key);
  const tile=a(player,'part-round:'+key);
  assert.equal(await tile.getAttribute('data-state'),'upcoming');
  assert.equal(await open.count(),0);
  await player.clock.setFixedTime(new Date(clock-600000));
  await open.waitFor({state:'visible',timeout:3500});
  assert.equal(await tile.getAttribute('data-state'),'live');
  assert.equal(await tile.getAttribute('aria-pressed'),'true');
  await open.click();
  await player.locator('#phase-file').setInputFiles({name:filename,mimeType:'application/pdf',buffer:pdf});
  await action(player,route+'/pdf',()=>player.locator('#phase-submit button:not([type]), #phase-submit button[type=submit]').last().click(),201);
  await a(player,'phase-view-sub:'+key).waitFor();
 }
 async function review(route){
  await a(owner,'v47-rounds-reload').count().then(async n=>{if(n)await a(owner,'v47-rounds-reload').click();});
  await a(owner,'v47-round-review:'+signed).click();
  await owner.locator('#v47-round-review-text').fill('Reviewed by test owner');
  await action(owner,route+'/review',()=>owner.locator('#v47-round-review-form [type=submit]').click(),200);
  await owner.getByText('Reviewed by test owner',{exact:true}).first().waitFor();
 }
 await hostRound('build');
 await action(owner,routes[0]+'/advance',()=>a(owner,'v47-round-advance:'+signed).click(),201);
 await submission('build',routes[0],'round-one.pdf');
 await owner.reload();await hostRound('build');await review(routes[0]);
 unlock.run(clock-1200000,clock-600000,r1.id);unlock.run(clock-600000,clock+600000,r2.id);
 await owner.reload();await hostRound('round-3');
 await action(owner,routes[1]+'/advance',()=>a(owner,'v47-round-advance:'+signed).click(),201);
 await submission('round-3',routes[1],'round-two.pdf');
 await owner.reload();await hostRound('round-3');await review(routes[1]);
 const rows=(await call(path+'/round-workflow',200,{session:entrant.session})).data.entries;
 assert.equal(new Set(rows.map(row=>row.receipt_id)).size,2);
 assert.deepEqual(rows.map(row=>row.submission_filename).sort(),['round-one.pdf','round-two.pdf']);
 assert.ok(rows.every(r=>r.status==='reviewed'));
 await call(path+'/round-workflow',404,{session:outsider.session});
 assert.deepEqual(errors,[]);
 console.log('PASS Chromium original v47: opt-in creator publishes two native rounds, organizer advances/reviews each, real participant uploads separately, unique stored receipts, no outsider access.');
}finally{await browser?.close();await h.close();}
