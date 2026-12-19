import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';

// With --local <origin> <competition id> <host> <entrant>, use existing QA
// accounts and prohibit writes other than logging in. Otherwise use a fresh DB.
const local=process.argv[2]==='--local';
const h=local?{url:process.argv[3]}:await startHarness(process.argv[2]);
let browser;
try{
 const {url}=h,{signup,create,call,password}=await makeTester(h);
 let [id,host,entrant]=process.argv.slice(4);
 if(!local){
  await seedV47(h);
  const owner=await signup('qa-nav-host'),guest=await signup('qa-nav-guest');
  const contest=await create(owner,{title:'Activity navigation test'});
  await call(contest.path+'/entries',201,{session:guest.session,body:{team:'Navigation team',note:''}});
  id=contest.id;host=owner.handle;entrant=guest.handle;
 }
 assert.match(id,/^[a-f0-9-]{36}$/);
 const api='/api/competitions/'+id,info=url+'/competitions/'+id,dashboard=info+'?v47-page=host';
 const title=(await call(api,200)).data.competition.title;
 const {chromium}=createRequire(import.meta.url)('playwright');
 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[];
 async function login(handle){
  const page=await browser.newPage({locale:'vi-VN',serviceWorkers:'block'});
  page.setDefaultTimeout(7000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const req=route.request(),target=new URL(req.url());
   if(target.origin!==url)return route.abort();
   if(req.method()==='GET'||(req.method()==='POST'&&target.pathname==='/api/login'))return route.continue();
   errors.push(req.method()+' '+target.pathname);
   return route.abort();
  });
  await page.goto(url+'/login');
  const form=page.locator('form[data-form="login"]');
  await form.locator('[name=handle]').fill(handle);
  await form.locator('[name=password]').fill(password);
  await form.locator('button[type=submit]').click();
  await page.locator('.home-grid-cards .home-listcard').first().waitFor();
  return page;
 }
 async function activity(page,key){
  await page.locator('#header [data-a="go:activities"]').first().click();
  await page.locator('[data-p="activity-tab:Competitions"]').click();
  const card=page.locator('.activity-section:has(#activity-'+key+'-title) .activity-contest[data-a$=":'+id+'"] strong');
  await card.waitFor();
  assert.equal(await card.innerText(),title);
  await card.click();
 }
 async function publicPage(page){
  const heading=page.locator('.event-page h1');
  await heading.waitFor();
  assert.equal(await heading.textContent(),title);
  assert.equal(page.url(),info);
  assert.equal(await page.locator('.admin-work,.adminnav').count(),0);
 }
 async function adminPage(page){
  await page.locator('.admin-work .host-timeline').waitFor();
  assert.equal(await page.locator('.host-top-title b').innerText(),title);
  assert.equal(await page.locator('.adminnav .active').getAttribute('data-a'),'htab:overview');
  assert.equal(page.url(),dashboard);
 }
 const owner=await login(host);
 const reads=[];
 owner.on('response',r=>{if(r.url()===url+api+'/organizer')reads.push(r.status());});
 await activity(owner,'hosted');
 await adminPage(owner);
 await owner.reload();
 await adminPage(owner);
 assert.deepEqual(reads,[200,200]);
 console.log('PASS hosted title + reload',host,title,owner.url(),reads);
 await owner.locator('.host-top [data-a="go:event"]').click();
 await publicPage(owner);
 await owner.reload();
 await publicPage(owner);
 await owner.goto(url+'/');
 await owner.locator('.home-grid-cards .home-listcard').first().waitFor();
 await owner.locator('#query').fill(title);
 await owner.locator('#search button').click();
 const homeTitle=owner.locator('.home-grid-cards [data-a="real-competition:'+id+'"] strong');
 await homeTitle.waitFor();
 assert.equal(await homeTitle.innerText(),title);
 await homeTitle.click();
 await publicPage(owner);
 assert.equal(reads.length,2);
 console.log('PASS owner home search result title',owner.url());
 const guest=await login(entrant);
 const privateReads=[];
 guest.on('request',r=>{if(r.url()===url+api+'/organizer')privateReads.push(r.url());});
 await activity(guest,'joined');
 await publicPage(guest);
 await guest.goto(dashboard);
 await publicPage(guest);
 assert.equal(await guest.locator('[data-a="go:host"]').count(),0);
 assert.deepEqual(privateReads,[]);
 // Use the same browser cookie policy as the UI (Secure session on loopback).
 const denied=await guest.evaluate(async path=>(await fetch(path)).status,api+'/organizer');
 assert.equal(denied,403);
 console.log('PASS joined title and direct admin URL',entrant,guest.url(),'organizer API',denied);
 assert.deepEqual(errors,[]);
}finally{
 await browser?.close();
 if(!local)await h.close();
}
