import assert from 'node:assert/strict';
import {seedV47} from './seed-v47.mjs';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const root=resolve(process.argv[2]||'.');
const prototypeDir=resolve(root,'prototype');
const {startHarness}=await import(pathToFileURL(join(root,'backend/scripts/qa/harness.mjs')));
const h=await startHarness(root);
await seedV47(h);
const {chromium}=createRequire(import.meta.url)('playwright');
const PASSWORD='Synthetic isolation QA local-only 62';
const label={a:'qa-state-isolation-account-a',b:'qa-state-isolation-account-b'};
const title='Account A personal QA draft project';
const note='Local-only authored dummy project by QA account A';
const oldPrivate='Unattributed pre-fix browser-only project';
let browser;
const outside=[],errors=[],requests=[];
const fw=(p,selector)=>p.locator(selector).first();
const is=(node,time=5000)=>node.waitFor({state:'visible',timeout:time});
const has=async(p,look)=>await p.getByText(look,{exact:true}).count()>0;
const press=async(p,selector)=>{const item=fw(p,selector);await is(item);await item.click({timeout:5000});};
const go=async(p,section)=>press(p,section==='home'?'[data-a="go:home"]:visible':'#header [data-a="go:'+section+'"]');
const shell=p=>p.evaluate(()=>['#header','#demobar','.homebody .search','.homegrid .suggest','.home-sidebar','footer.foot'].map(sel=>{
 const n=document.querySelector(sel)?.cloneNode(true);n?.querySelector('.home-profile')?.remove();if(sel==='.homegrid .suggest')n?.querySelector('p')?.remove();return n?.outerHTML;
}));
const readMenu=async p=>p.locator('#dialog [role="dialog"]').innerText();
const openAccount=async p=>{await press(p,'#header [data-a="workspace-controls"]');await is(p.locator('#dialog [role="dialog"]').getByRole('heading',{name:'Account'}));};
const home=async p=>is(p.locator('.home-grid-cards .home-listcard').first());
const fallback=process.env.V47_QA_USE_API_SIGNOUT==='1';
const addRoute=async p=>{
 await p.route('**/*',r=>{const origin=new URL(r.request().url()).origin;if(origin===h.url)return r.continue();outside.push(origin);return r.abort();});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/'))requests.push([r.method(),u.pathname]);});
};
const position=async(p,path='/')=>p.waitForURL(h.url+path,{timeout:6000});
const href=(p)=>new URL(p.url());
async function login(p,handle,path='/'){
 const form=p.locator('form[data-form="login"]').first();
 await is(form);await form.locator('[name=handle]').fill(handle);await form.locator('[name=password]').fill(PASSWORD);
 await Promise.all([position(p,path),form.locator('button[type=submit]').click()]);
 if(path==='/')await home(p);
 const me=await p.evaluate(async()=>await(await fetch('/api/me')).json()); assert.equal(me.handle,handle);
}
async function logout(p){
 if(fallback){
  const out=await p.evaluate(async()=>{const r=await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return r.status;});
  assert.equal(out,200);await p.goto(h.url+'/');
 }else{
  await openAccount(p);
  const signout=p.locator('#dialog').getByRole('button',{name:/^(Đăng xuất|Sign out|Log out)$/i}).first();
  await is(signout);
  await Promise.all([p.waitForURL(u=>u.pathname==='/login',{timeout:7000}),p.waitForResponse(r=>r.url().endsWith('/api/logout')&&r.request().method()==='POST'&&r.status()===200),signout.click()]);
 }
 assert.equal(await p.locator('.home-grid-cards').count(),0,'logout still shows authenticated UI');
 const m=await p.evaluate(async()=>await(await fetch('/api/me')).json());
 assert.equal(m.handle,null,'logout did not revoke current session');
}
async function projectList(p){
 await go(p,'activities');
 await press(p,'[data-p="activity-tab:Projects"]');
 await is(p.locator('.activity-page'));
}
async function preferences(p){
 await go(p,'home'); await press(p,'#nb-trigger');await press(p,'[data-nb-action="settings"]');await is(p.locator('.nb-settings'));
}
const quietSel='[data-nb-action="quiet"]';
try{
 for(const handle of [label.a,label.b]){
  const res=await fetch(h.url+'/api/signup',{method:'POST',headers:{Origin:h.url,'Content-Type':'application/json'},body:JSON.stringify({handle,password:PASSWORD})});
  assert.equal(res.status,201);
  const a=h.sqlite.prepare('SELECT id FROM accounts WHERE handle=?').get(handle);
  h.sqlite.prepare('DELETE FROM sessions WHERE account_id=?').run(a.id);
 }
 browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const pc=await browser.newContext({viewport:{width:1440,height:900}});
 const base=await pc.newPage(),p=await pc.newPage();await addRoute(base);await addRoute(p);
 await base.goto(h.url+'/__qa_prototype__/');await home(base);
 const originalShell=await shell(base);
 await openAccount(base);const originalMenu=await readMenu(base);
 // Simulate an existing deployed browser with unattributed private local state.
 await base.evaluate(legacy=>{const key='hustly-reference-v1',s=JSON.parse(localStorage.getItem(key));s.localProjects=[{id:'local-old',title:legacy,desc:'Synthetic pre-fix browser data',org:'Project Team',type:'Product',duration:'1-2 weeks',recruit:'Closed',status:'Active',private:true,role:'',members:1,max:1,followers:0,shade:0}];localStorage.setItem(key,JSON.stringify(s));},oldPrivate);
 await p.goto(h.url+'/');assert.equal(href(p).pathname,'/login');
 await login(p,label.a);
 assert.deepEqual(await shell(p),originalShell,'Protected original Home shell differs from pristine v47');
 await openAccount(p);
 const menu=await readMenu(p);
 if(!fallback)await is(p.locator('#dialog').getByRole('button',{name:/^(Đăng xuất|Sign out|Log out)$/i}).first());
 assert.equal(menu.replace(/^\s*(Đăng xuất|Sign out|Log out)\s*$/gmi,'').split('\n').map(x=>x.trim()).filter(Boolean).join('\n'),originalMenu.split('\n').map(x=>x.trim()).filter(Boolean).join('\n'),'Only sign-out should change Account menu labels');
 await press(p,'#dialog [data-a="close-dialog"]');
 const assets=await Promise.all(['style.css','language.js','hack-hustly-cover.png'].map(async name=>{
  const disk=await readFile(join(prototypeDir,name));const response=await fetch(h.url+'/'+name);assert.equal(response.status,200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),disk,name+' modified');
 }));
 await projectList(p);
 assert.equal(await has(p,oldPrivate),false,'The first signed-in account imported someone else’s unattributed pre-fix local data');
 await go(p,'home');await home(p);
 console.log('PASS gate and real sign-in preserve Home UI/assets; Account adds only one logout action; unattributed legacy state is not imported');
 await press(p,'#header [data-a="pnew"]');
 await p.locator('#p-title').fill(title);
 await p.locator('#p-desc').fill(note);
 await press(p,'[data-p="draft-privacy:Private"]');
 await press(p,'[data-p="draft-recruit:Not yet"]');
 await press(p,'[data-p="draft-type:Product"]');
 await press(p,'[data-p="draft-duration:1-2 weeks"]');
 await press(p,'#project-form-one button.btn');
 await p.locator('#project-form-two input[aria-label="Role name"]').fill('Independent QA');
 await press(p,'#project-form-two button.btn');
 await is(p.locator('.activity-page').getByText(title,{exact:true}));
 await preferences(p);
 assert.equal(await p.locator(quietSel).getAttribute('aria-checked'),'false');
 await Promise.all([p.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/api/notification-preferences')&&r.ok()),press(p,quietSel)]);
 await is(p.locator(quietSel+'[aria-checked="true"]'));
 // Put A's protected Activities in history, then use real visible Account button.
 await p.goto(h.url+'/?v47-page=activities');
 await projectList(p);await is(p.locator('.activity-page').getByText(title,{exact:true}));
 const mirror=await pc.newPage();await addRoute(mirror);
 await mirror.goto(h.url+'/?v47-page=activities');await projectList(mirror);await is(mirror.locator('.activity-page').getByText(title,{exact:true}));
 await p.bringToFront();
 await p.goto(h.url+'/');await go(p,'home');await home(p);
 await logout(p);
 if(!fallback){
  await mirror.waitForURL(u=>u.pathname==='/login',{timeout:7000});
  assert.equal(await mirror.getByText(title,{exact:true}).count(),0,'Second signed-in tab still displayed A private project after logout');
 }
 await mirror.close();
 const ca=h.sqlite.prepare('SELECT id FROM accounts WHERE handle=?').get(label.a);
 assert.equal(h.sqlite.prepare('SELECT COUNT(*) AS n FROM sessions WHERE account_id=?').get(ca.id).n,0);
 await p.goBack();
 await p.waitForURL(u=>u.pathname==='/login',{timeout:6000});
 assert.equal(await p.getByText(title,{exact:true}).count(),0,'logged-out Back shows A data');
 console.log('PASS '+(fallback?'API-only intermediate sign-out':'visible Account sign-out and second tab dismissal')+' revokes real session; Back cannot show the protected workspace');
 // Always login through the precise root flow after verifying logged-out Back.
 await p.goto(h.url+'/');
 await login(p,label.b);
 assert.equal(await p.getByText(title,{exact:true}).count(),0,'B initial Home unexpectedly shows A data');
 await projectList(p);assert.equal(await p.getByText(title,{exact:true}).count(),0,'B sees A private Project in Activities');assert.equal(await has(p,oldPrivate),false,'B sees unattributed pre-fix local data');
 await p.goto(h.url+'/?v47-page=activities');await projectList(p);
 assert.equal(await p.getByText(title,{exact:true}).count(),0,'B direct protected Activities shows A project');
 await p.reload();await projectList(p);
 assert.equal(await p.getByText(title,{exact:true}).count(),0,'B reload exposes A private project');
 await preferences(p);assert.equal(await p.locator(quietSel).getAttribute('aria-checked'),'false','B sees A local notification setting');
 await p.goto(h.url+'/');await go(p,'home');await home(p);await p.goBack();
 if(href(p).pathname!=='/login'){await projectList(p);assert.equal(await p.getByText(title,{exact:true}).count(),0,'B browser Back exposes A project');}
 console.log('PASS account B in the same browser sees neither A’s private project nor A’s preferences, including direct navigation, Back and reload');
 if(href(p).pathname==='/login'){await p.goto(h.url+'/');await login(p,label.b);}
 await go(p,'home');await logout(p);
 await p.goto(h.url+'/');await login(p,label.a);
 await projectList(p);await is(p.locator('.activity-page').getByText(title,{exact:true}));
 await p.reload();await projectList(p);await is(p.locator('.activity-page').getByText(title,{exact:true}));
 await preferences(p);assert.equal(await p.locator(quietSel).getAttribute('aria-checked'),'true','A preference no longer present after re-login');
 const writes=requests.filter(([m,p])=>m==='POST'&&!['/api/login','/api/logout'].includes(p)).map(([,p])=>p);
 assert.deepEqual(writes,['/api/projects','/api/notification-preferences']);
 assert.equal(h.sqlite.prepare('SELECT owner_id FROM projects WHERE title=?').get(title).owner_id,ca.id);
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log('PASS account A gets own saved project/preference back after switching and reload; only expected writes into the disposable QA database, zero JS errors');
}finally{if(browser)await browser.close();await h.close();}
