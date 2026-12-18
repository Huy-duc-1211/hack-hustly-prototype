import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';
const h=await startHarness(process.argv[2]);let browser;
try{
 await seedV47(h);const {signup,call}=await makeTester(h),host=await signup('qa-info-owner'),guest=await signup('qa-info-guest');
 const floor=n=>Math.floor(n/60000)*60000,now=floor(Date.now()),hour=3600000;
 const config={title:'Native editable competition',organization:'QA host',description:'Isolated editable fixture',competition_type:'Hackathon',
  registrationOpen:now-hour,registrationClose:now+72*hour,submissionClose:now+96*hour,location:'Trực tuyến',teamMin:1,teamMax:2,
  rounds:[{name:'Read before joining',description:'Round Zero',starts_at:now+hour,ends_at:now+24*hour,submission_kind:'none'},{name:'Submit here',description:'Original submission text',starts_at:now+72*hour,ends_at:now+96*hour,submission_kind:'link'}],
  prizes:[{title:'Local prize',description:'Initial prize'}],contacts:[{name:'Demo Host',role:'Lead',url:'https://example.org/person'}]};
 const draft=(await call('/api/organizer/drafts',201,{session:host.session,body:{configuration:config}})).data;
 const id=(await call('/api/organizer/drafts/'+draft.id+'/publish',201,{session:host.session,body:{revision:draft.revision}})).data.id, api='/api/competitions/'+id,href='/competitions/'+id;
 const read=async()=> (await call(api+'/organizer',200,{session:host.session})).data;
 const {chromium}=createRequire(import.meta.url)('playwright');browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 let p=await browser.newPage();const errors=[];p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.push(e.message));
 const click=sel=>p.locator(sel).first().click();
 async function login(acct){
  await p.goto(h.url+'/login?'+new URLSearchParams({next:href}));await p.locator('[name=handle]').fill(acct.handle);await p.locator('[name=password]').fill(acct.password);
  await click('form[data-form=login] button[type=submit]');await p.waitForURL(h.url+href);await p.locator('.event-title h1').waitFor();
 }
 const organizer=async()=>{await click('[data-a="go:host"]');await p.locator('#host-info-form').waitFor();};
 const pane=x=>click('[data-a="host-info:'+x+'"]');
 const get=id=>p.locator('#'+id);
 const fill=(id,value)=>get(id).fill(value);
 const response=want=>p.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===api+'/organizer'&&r.status()===want);
 const save=async(want=200)=>{await Promise.all([response(want),click('#host-info-save')]);if(want===200)await p.waitForFunction(()=>document.querySelector('#host-info-save')?.disabled===true);};
 await login(host);await organizer();
 assert.equal(await get('hostInfoCover').isDisabled(),true);
 await fill('hostCompTitle','Native revised competition');
 await fill('hostCompDesc','Revised public organizer details.');
 await click('#create-location-trigger');await fill('create-location-find','Da Nang');await p.locator('#create-location-picker button').filter({hasText:'Đà Nẵng'}).click();
 await p.locator('#createCategory').selectOption('Technology & Engineering');
 await p.locator('#createType').selectOption('Case Competition');
 await fill('createBooklet','https://example.org/rules');
 await pane('team');
 assert.equal(await get('settingMax').isEnabled(),true);
 await fill('settingMax','4');
 await p.locator('[name=createHost][value="Student Organization / University"]').check();
 await p.locator('[name=createAudience][value="University Student"]').check();
 await pane('rounds');
 assert.equal(await get('cRoundStart0Text').isEnabled(),true);assert.equal(await get('cRoundStart1Text').isDisabled(),true);
 await fill('cRoundName0','Qualifier');
 await fill('cRoundDesc1','Submission rules updated in native form.');
 await pane('prizes');
 await fill('cPrizeName0','Updated trophy');
 await fill('cContactName0','Example organizer');
 await fill('cContactSocial0','https://example.org/organizer');
 await click('[data-a="host-info-add:contacts"]');
 await fill('cContactName1','Optional link accepted');
 await save();
 const saved=await read(), value=saved.configuration;
 assert.equal(value.location,'Đà Nẵng');assert.equal(value.category,'Công nghệ & Kỹ thuật');assert.equal(value.competition_type,'Thi giải tình huống');assert.equal(value.booklet,'https://example.org/rules');
 assert.deepEqual([value.teamMin,value.teamMax,value.organizer_type,value.audience],[1,4,'Tổ chức sinh viên','Sinh viên đại học']);
 assert.deepEqual(value.prizes.map(r=>r.title),['Updated trophy']);assert.deepEqual(value.contacts.map(r=>r.name),['Example organizer','Optional link accepted']);
 assert.equal(value.rounds[0].name,'Qualifier');assert.equal(value.rounds[1].description,'Submission rules updated in native form.');
 await p.reload();await p.locator('.event-title h1').filter({hasText:'Native revised competition'}).waitFor();
 await organizer();assert.equal(await get('createLocation').inputValue(),'Đà Nẵng');await pane('rounds');assert.equal(await get('cRoundName0').inputValue(),'Qualifier');
 console.log('PASS original four tabs multi-pane edit, save & reload exact revised Worker metadata, round names, prizes and contacts; no email/avatar changes.');
 // Round date and count changes still valid before enrollment. Existing final entry stays last and immutable.
 await click('[data-a="host-info-add:rounds"]');await fill('cRoundName1','Added prep round');
 const d=n=>new Date(n+25200000).toISOString().slice(0,10).split('-').reverse().join('/'), t=n=>new Date(n+25200000).toISOString().slice(11,16);
 await fill('cRoundStart1Text',d(now+26*hour));await fill('cRoundStart1Time',t(now+26*hour));
 await fill('cRoundEnd1Text',d(now+35*hour));await fill('cRoundEnd1Time',t(now+35*hour));
 await pane('basic');assert.equal(await get('createAppEndText').isEnabled(),true);
 await fill('createAppEndText',d(now+73*hour));await fill('createAppEndTime',t(now+73*hour));
 await fill('createDateEndText',d(now+97*hour));await fill('createDateEndTime',t(now+97*hour));
 await pane('rounds');await save();const edited=(await read()).configuration,rounds=edited.rounds;
 assert.equal(edited.registrationClose,now+73*hour);assert.equal(edited.submissionClose,now+97*hour);assert.equal(rounds[2].starts_at,edited.registrationClose);assert.equal(rounds[2].ends_at,edited.submissionClose);assert.deepEqual(rounds.map(r=>r.name),['Qualifier','Added prep round','Submit here']);assert.equal(rounds[1].submission_kind,'none');
 await call(api+'/entries',201,{session:guest.session,body:{team:'Existing entry',note:'QA',slogan:'Local only'}});
 await p.reload();await organizer();await pane('team');
 assert.equal(await get('settingMax').isDisabled(),true);await pane('rounds');
 assert.equal(await get('cRoundStart0Text').isDisabled(),true);assert.equal(await get('cRoundName0').isEnabled(),true);
 await fill('cRoundName0','Descriptive name after entries');await save();
 assert.equal((await read()).configuration.rounds[0].name,'Descriptive name after entries');
 await pane('basic');assert.equal(await get('createAppEndText').isDisabled(),true);
 const ahead=await read();await call(api+'/organizer',200,{session:host.session,body:{revision:ahead.revision,configuration:{...ahead.configuration,title:'Saved by first tab'}}});
 await fill('hostCompTitle','Stale view must not overwrite');await save(409);
 assert.equal((await read()).configuration.title,'Saved by first tab');
 console.log('PASS final submission round preserved, pre-entry round edit+add, locked calendar and team size with entries, descriptive edit succeeds, stale 409 non-overwrite.');
 await p.close();p=await browser.newPage();p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.push(e.message));
 await login(guest);assert.equal(await p.locator('[data-a="go:host"]').count(),0);
 await call(api+'/organizer',403,{session:guest.session});
 await call(api+'/organizer',403,{session:guest.session,body:{revision:(await read()).revision,configuration:(await read()).configuration}});
 assert.deepEqual(errors,[]);console.log('PASS outsider neither sees editor nor can write it; 0 browser errors.');
}finally{await browser?.close();await h.close();}
