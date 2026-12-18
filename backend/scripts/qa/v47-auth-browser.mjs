import assert from 'node:assert/strict';
import {seedV47} from './seed-v47.mjs';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'.');
// In a staged Worker use V47_ENTRY=/v47/; test promoted Worker with V47_ENTRY=/.
const entry=process.env.V47_ENTRY||(process.env.HUSTLY_V47_UI==='stage'?'/v47/':'/');
assert.match(entry,/^\/(v47\/)?$/);
const prefix=entry.slice(0,-1);
const expectedLogin=process.env.V47_LOGIN||'/login';
const baselinePath='/__qa_prototype__/';
const ids=['8f60a53a-24b2-455a-ae02-6346d40142cf','14002697-b0f2-49d3-a7f4-d529bb339753'];
const titles=['TEST Hustly 01 - Product Sprint','TEST Hustly 02 - Idea Challenge'];
const eventPath=i=>prefix+'/competitions/'+ids[i];
const password='synthetic-v47-long-password-42';
const handle='v47-login-browser-qa';
const contentHeaders={'Content-Type':'application/json'};
const {startHarness}=await import(pathToFileURL(join(root,'backend/scripts/qa/harness.mjs')));
const h=await startHarness(root);
await seedV47(h);
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
let browser;
const http=async(p,opts={})=>fetch(h.url+p,{redirect:'manual',...opts});
const navigation=(page,url,action)=>Promise.all([page.waitForURL(url,{timeout:12000}),action()]);
try{
 const now=Date.now(), day=86400000;
 const auth=await http('/api/signup',{method:'POST',headers:{...contentHeaders,Origin:h.url},body:JSON.stringify({handle,password})});
 assert.equal(auth.status,201,'real isolated SQLite signup');
 const owner=h.sqlite.prepare('SELECT id FROM accounts WHERE handle=?').get(handle);
 assert.ok(owner?.id);
 h.sqlite.prepare('DELETE FROM sessions WHERE account_id=?').run(owner.id);
 for(let i=0;i<ids.length;i++){
  h.sqlite.prepare('INSERT INTO competitions (id,owner_id,title,organization,description,registration_close,submission_close,visibility,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
  .run(ids[i],owner.id,titles[i],'TEST hackHustly','Isolated browser login test only.',now+14*day,now+16*day,'published',now+i);
 }
 const mustRedirect=async(dest)=>{
  const r=await http(dest);
  assert.ok([302,303,307,308].includes(r.status),dest+' must not return app HTML to a guest (response '+r.status+')');
  assert.match(r.headers.get('cache-control')||'',/no-store/i,'auth redirect must not be cached');
  const redirect=new URL(r.headers.get('location'),h.url);
  assert.equal(redirect.origin,h.url);
  assert.equal(redirect.pathname,expectedLogin);
  assert.equal(redirect.searchParams.get('next'),dest);
  assert.doesNotMatch(await r.text(),/Product Challenge|hustly.space home|TEST Hustly 01/i);
  return redirect;
 };
 await mustRedirect(entry);
 for(let i=0;i<ids.length;i++)await mustRedirect(eventPath(i));
 console.log('PASS auth gate: no public HTML delivered for root or either real detail, next preserved, no cache');

 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const createContext=()=>browser.newContext({locale:'vi-VN',viewport:{width:1440,height:960}});
 const appCtx=await createContext(), baselineCtx=await createContext();
 const p=await appCtx.newPage(), orig=await baselineCtx.newPage(), external=[], errors=[], navigations=[];
 for(const page of [p,orig]){
   await page.route('**/*',route=>{
    if(new URL(route.request().url()).origin!==h.url){external.push(route.request().url());return route.abort();}
    return route.continue();
   });
   page.on('pageerror',e=>errors.push(e.message));
 }
 p.on('framenavigated',frame=>{if(frame===p.mainFrame())navigations.push(new URL(frame.url()).pathname);});
 const current=()=>new URL(p.url());
 const form=p.locator('form[data-form=login],form:has(input[name=handle]):has(input[type=password])').first();
 const login=async(next,page=p)=>{
   const target=page===p?form:page.locator('form[data-form=login],form:has(input[name=handle]):has(input[type=password])').first();
   await target.waitFor({state:'visible',timeout:8000});
   await target.locator('input[name=handle]').fill(handle);
   await target.locator('input[name=password]').fill(password);
   await navigation(page,h.url+next,()=>target.locator('button[type=submit]').click());
 };
 await p.goto(h.url+entry);
 assert.equal(current().pathname,expectedLogin);
 assert.equal(current().searchParams.get('next'),entry);
 await form.waitFor({state:'visible',timeout:8000});
 assert.equal(await p.locator('.home-listcard').count(),0);
 assert.doesNotMatch(await p.locator('body').innerText(),/\bhackHustly\b/i,'brand may appear only in domain, not in visible login text');
 assert.doesNotMatch(await p.title(),/hackHustly/i,'brand may appear only in domain, not in login title');
 await form.locator('input[name=handle]').fill(handle);
 await form.locator('input[name=password]').fill('invalid-synthetic-password-21');
 await form.locator('button[type=submit]').click();
 await p.getByText(/Tên đăng nhập hoặc mật khẩu không đúng/i).waitFor({state:'visible',timeout:8000});
 assert.equal(current().pathname,expectedLogin,'wrong password must not display v47');
 assert.equal(await p.locator('.home-listcard').count(),0);
 await login(entry);
 await p.locator('header#header .brand').waitFor({state:'visible',timeout:9000});
 await p.locator('.home-listcard').first().waitFor({state:'visible',timeout:9000});
 await p.waitForFunction(()=>document.querySelector('.home-result-count')?.textContent?.includes('15'),null,{timeout:8000});
 assert.equal(current().pathname,entry,'authenticated landing stays on precise v47 URL');
 assert.equal(await p.title(),'Hustlyspace');
 assert.equal(await p.locator('.live-header,.live-auth-page,#live-cards').count(),0,'auth page or legacy Worker page remained after login');
 assert.deepEqual(navigations.filter((path,i)=>i===0||path!==navigations[i-1]),[expectedLogin,entry],'login must present only gate and v47, not old shell or extra page');
 const cookie=(await appCtx.cookies()).find(c=>c.name==='__Host-hustly_session');
 assert.ok(cookie?.httpOnly&&cookie?.secure&&cookie?.sameSite==='Lax','signed-in session cookie flags');
 const authHtml=await http(entry,{headers:{Cookie:cookie.name+'='+cookie.value}});
 assert.equal(authHtml.status,200);assert.match(authHtml.headers.get('cache-control')||'',/no-store/i,'session-specific HTML must not be shared cached');
 assert.match(await authHtml.text(),/<title>Hustlyspace<\/title>/);
 await orig.goto(h.url+baselinePath);
 await orig.locator('.home-listcard').first().waitFor({state:'visible',timeout:8000});
 const normalizeDom=async(q,name)=>q.locator(name).evaluate(n=>{const copy=n.cloneNode(true);copy.querySelector('.home-profile')?.remove();if(copy.classList.contains('suggest'))copy.querySelector('p')?.remove();return copy.outerHTML;});
 for(const selector of ['header#header','.homebody .search','.homegrid .suggest','footer.foot','.home-sidebar']){
  assert.equal(await normalizeDom(p,selector),await normalizeDom(orig,selector),selector+' changed from exact v47 after sign-in');
 }
 const sampleCards=q=>q.locator('.home-listcard[data-a^="quick:"]').evaluateAll(xs=>xs.map(x=>x.outerHTML));
 assert.deepEqual(await sampleCards(p),await sampleCards(orig),'visible fixture cards changed from pristine v47');
 console.log('PASS real browser sign-in: wrong password handled; direct to original Home shell and samples; no intermediate legacy UI or branded login');

 for(let i=0;i<ids.length;i++){
  await navigation(p,h.url+eventPath(i),()=>p.goto(h.url+eventPath(i)));
  await p.getByText(titles[i],{exact:true}).first().waitFor({timeout:9000});
  assert.equal(await p.locator('.live-header,#live-cards').count(),0,'real events should also stay in the v47 UI');
 }
 await p.goto(h.url+entry);
 await p.locator('header#header .brand').waitFor({state:'visible',timeout:8000});
 await p.reload();
 assert.equal(current().pathname,entry);
 await p.locator('.home-listcard').first().waitFor({state:'visible',timeout:8000});
 // No old prototype redesign required for sign-out. Use the existing real
 // endpoint with the browser session; exercising UI logout is explicit opt-in.
 let logoutUi=false;
 if(process.env.V47_EXPECT_LOGOUT_UI==='1'){
  await p.locator('[data-a="workspace-controls"]').click();
  const btn=p.getByRole('button',{name:/^(Đăng xuất|Sign out|Log out)$/i});
  await btn.waitFor({state:'visible',timeout:5000});
  await Promise.all([p.waitForURL(url=>url.pathname===expectedLogin,{timeout:8000}),btn.click()]);
  await form.waitFor({state:'visible',timeout:8000});logoutUi=true;
 }else{
  const result=await p.evaluate(async()=>{const r=await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return {status:r.status,ok:(await r.json()).ok};});
  assert.deepEqual(result,{status:200,ok:true},'real logout route must clear the session');
 }
 // Read API directly: cookie may be absent or expired but server must not
 // retain the session even if an old protected entry is revisited.
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM sessions WHERE account_id=?').get(owner.id).n,0);
 if(!logoutUi){
  await p.goBack();
  await p.waitForURL(url=>url.pathname===expectedLogin&&url.searchParams.get('next')===eventPath(1),{timeout:5000});
  assert.equal(await p.locator('.event-shell,.event-page').count(),0,'Back must not expose cached protected content after logout');
 }
 await p.goto(h.url+eventPath(1));
 assert.equal(current().pathname,expectedLogin);
 assert.equal(current().searchParams.get('next'),eventPath(1));
 await login(eventPath(1));
 await p.getByText(titles[1],{exact:true}).first().waitFor({timeout:9000});
 h.sqlite.prepare('UPDATE sessions SET expires_at=? WHERE account_id=?').run(Date.now()-1,owner.id);
 await p.reload();
 assert.equal(current().pathname,expectedLogin,'expired cookie must not reopen detail');
 assert.equal(current().searchParams.get('next'),eventPath(1));
 await p.goto(h.url+entry);
 assert.equal(current().pathname,expectedLogin,'expired session must not reopen root');
 await form.waitFor({state:'visible',timeout:8000});
 assert.equal(await p.locator('.home-listcard').count(),0);
 const mobileCtx=await browser.newContext({locale:'vi-VN',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const phone=await mobileCtx.newPage();
 await phone.route('**/*',route=>{
  if(new URL(route.request().url()).origin!==h.url){external.push(route.request().url());return route.abort();}
  return route.continue();
 });
 phone.on('pageerror',e=>errors.push(e.message));
 const mobileOverflow=()=>phone.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
 await phone.goto(h.url+entry);assert.equal(new URL(phone.url()).pathname,expectedLogin);
 await phone.locator('input[name=handle]').waitFor({state:'visible',timeout:8000});
 assert.equal(await mobileOverflow(),false,'login horizontally overflows 390px viewport');
 await login(entry,phone);
 await phone.locator('header#header .brand').waitFor({state:'visible',timeout:8000});
 assert.equal(await mobileOverflow(),false,'protected v47 horizontally overflows 390px viewport');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS protected real details, refresh, logout'+(logoutUi?' via existing Account menu':' via existing API')+', Back and exact return URL, actual SQLite session expiry, 390px login to v47; zero page errors / external requests');
}finally{
 if(browser)await browser.close();
 await h.close();
}
