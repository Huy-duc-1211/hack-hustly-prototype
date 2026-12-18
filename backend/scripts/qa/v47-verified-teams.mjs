import assert from 'node:assert/strict';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';
import {createRequire} from 'node:module';
const h=await startHarness(process.argv[2]);await seedV47(h);
let browser;
try{
 const {call,signup,create}=await makeTester(h);
 const [host,leader,member,outsider,rival]=await Promise.all(['qa-teams-host','qa-team-leader','qa-team-member','qa-team-outsider','qa-rival-leader'].map(signup));
 const contest=await create(host,{title:'Verified Team Acceptance Test'}), other=await create(host,{title:'Separate Competition Test'});
 const get=(path,status,who)=>call(path,status,{session:who?.session});
 const post=(path,status,who,body)=>call(path,status,{session:who?.session,body});
 const invite=c=>c.path+'/team-invites';
 const a=invite(contest),b=invite(other),entries=contest.path+'/entries';
 const settings=h.sqlite.prepare('INSERT INTO competition_organizer(competition_id,configuration,updated_at) VALUES(?,?,?)');
 settings.run(contest.id,JSON.stringify({teamMin:2,teamMax:3}),Date.now());
 await get(a,401);await get(a,403,host);
 await post(a,422,leader,{handle:leader.handle});await post(a,409,leader,{handle:host.handle});await post(a,409,leader,{handle:'missing-local-account'});
 const data={team:'Consent-based team',slogan:'Test',note:'Private captain note'};
 await post(entries,422,leader,{...data,inviteIds:['not-an-id']});
 await post(entries,422,leader,{...data,inviteIds:[],members:['forged member']});
 await post(entries,422,leader,{...data,inviteIds:[]});
 if(process.env.HH_CHROMIUM_PATH){
  const {chromium}=createRequire(import.meta.url)('playwright');
  browser=await chromium.launch({headless:true,executablePath:process.env.HH_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
  const main=await browser.newPage(), ally=await browser.newPage(), errors=[];
  for(const page of [main,ally]){
   await page.route('**/*',r=>new URL(r.request().url()).origin===h.url?r.continue():r.abort());
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9500);
  }
  const path=contest.path.replace('/api','');
  async function login(page,who){
   await page.goto(h.url+'/login?next='+encodeURIComponent(path));
   await page.locator('[name=handle]').fill(who.handle);await page.locator('[name=password]').fill(who.password);
   await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
   await page.locator('.event-page').waitFor();
  }
  await login(main,leader);
  await main.locator('.event-page [data-a="etab:apply"]').first().click();
  await main.locator('#teamName').fill(data.team);
  await main.locator('#teamDraftSlogan').fill(data.slogan);
  await main.locator('#teamCover').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+MzFsAAAAASUVORK5CYII=','base64')});
  await main.locator('#apply-team button:is([type="submit"],:not([type]))').last().click();
  const action=(p,type)=>p.locator('[data-a="'+type+'"]');
  await action(main,'apply-add-member').click();
  await main.locator('#v47-invite-handle').fill(member.handle);
  await action(main,'v47-team-send').click();
  await main.getByText(member.handle,{exact:true}).waitFor();
  const [row]=(await get(a,200,leader)).data.invites;
  assert.equal(row.status,'pending');
  assert.deepEqual((await get(a,200,outsider)).data.invites,[]);
  await post(a+'/'+row.id+'/accept',409,outsider,{});
  await post(entries,409,leader,{...data,inviteIds:[row.id]});
  await login(ally,member);
  await action(ally,'v47-team-accept:'+row.id).click();
  await ally.getByText('Đã chấp nhận',{exact:true}).waitFor();
  assert.equal((await get(contest.path,200,member)).data.entry,null,'acceptance alone must not create a membership');
  await action(main,'v47-team-reload').click();
  await main.getByText('Đã chấp nhận',{exact:true}).waitFor();
  await main.locator('#apply button:is([type="submit"],:not([type]))').last().click();
  const confirm=main.locator('#confirm-team button');
  if(!await confirm.isVisible())await action(main,'confirm-open').first().click();
  await main.locator('#confirm-team #slogan').fill(data.slogan);
  const committed=main.waitForResponse(r=>r.url().endsWith(entries)&&r.request().method()==='POST');
  await confirm.click();
  const response=await committed;assert.equal(response.status(),201,await response.text());
  await main.locator('.pool-page').getByText(data.team,{exact:true}).last().waitFor();
  await ally.reload();await ally.locator('.event-page [data-a="etab:team"]').first().click();
  await ally.getByText(data.team,{exact:true}).last().waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS Chromium native v47: request real teammate, explicit sign-in acceptance, refresh accepted status, confirm team, second account sees same registered team.');
 }else{
  await post(a,201,leader,{handle:member.handle});const [row]=(await get(a,200,leader)).data.invites;
  await post(entries,409,leader,{...data,inviteIds:[row.id]});
  await post(a+'/'+row.id+'/accept',200,member,{});
  await post(entries,201,leader,{...data,inviteIds:[row.id]});
 }
 const {entry}= (await get(contest.path,200,leader)).data;
 assert.ok(entry.id);assert.deepEqual(entry.registration.members,[member.handle]);
 const teammate=(await get(contest.path,200,member)).data;
 assert.equal(teammate.entry.id,entry.id);assert.equal(teammate.entry_role,'member');
 assert.ok(!Object.hasOwn(teammate.entry,'note'));assert.ok(!Object.hasOwn(teammate.entry.registration,'answers'));
 assert.equal((await get(contest.path,200,outsider)).data.entry,null);
 assert.equal((await get('/api/mine',200,member)).data.enrolled[0].entry_id,entry.id);
 await post(entries,409,member,{...data,members:['Old name only']});
 await post(entries+'/'+entry.id+'/submit',409,member,{url:'https://example.test/unauthorized'});
 await post(a,409,rival,{handle:member.handle});
 await post(b,201,rival,{handle:member.handle});
 const [external]=(await get(b,200,rival)).data.invites;
 await post(b+'/'+external.id+'/accept',200,member,{});
 await post(entries,409,outsider,{...data,inviteIds:[external.id]});
 await post(contest.path+'/close',200,host,{});
 assert.equal((await get(contest.path,200,member)).data.entry.id,entry.id);
 await get(contest.path,404,outsider);
 assert.equal(h.sqlite.prepare("SELECT COUNT(*) AS n FROM competition_team_invites WHERE entry_id IS NOT NULL").get().n,1);
 assert.deepEqual(h.sqlite.prepare('PRAGMA foreign_key_check').all(),[]);
 console.log('PASS SQLite: no invented participation, no access before consent and registration, strict competition scope, no double membership, closed-event team view and deliberately redacted private applicant data.');
}finally{await browser?.close();await h.close();}
