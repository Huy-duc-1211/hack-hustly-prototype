const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');
const {existsSync}=require('node:fs');
const assert=require('node:assert/strict');
const files=join(__dirname,'../.build');
const type={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',woff:'font/woff',ttf:'font/ttf',png:'image/png'};
(async()=>{
 const worker=(await import('../worker.mjs')).default;
 const {createProjectTestDb}=await import('./project-test-db.mjs');
 const {DB,close}=createProjectTestDb();
 const env={DB,AUTH_PEPPER:'synthetic test pepper 0000000000000',ASSETS:{async fetch(req){
  const u=new URL(req.url);let p=u.pathname;
  if(p==='/'||p.endsWith('/projects/'))p+='index.html';
  const full=join(files,p);
  if(!full.startsWith(files+'/')||!existsSync(full))return new Response('Not found',{status:404});
  return new Response(await readFile(full),{headers:{'Content-Type':type[p.split('.').at(-1)]??'application/octet-stream'}});
 }}};
 const server=createServer(async(incoming,outgoing)=>{
  const originalPath=incoming.url,params={method:incoming.method,headers:incoming.headers};
  if(!['GET','HEAD'].includes(incoming.method)){
   const chunks=[];for await(const ch of incoming)chunks.push(ch);params.body=Buffer.concat(chunks);
  }
  try{
   const r=await worker.fetch(new Request('http://'+incoming.headers.host+originalPath,params),env);
   outgoing.writeHead(r.status,Object.fromEntries(r.headers));outgoing.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){outgoing.writeHead(500);outgoing.end(String(e));}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN??'/usr/bin/chromium',args:['--no-sandbox']});}catch(e){server.close();close();throw e;}
 const errors=[];
 const watch=p=>{p.on('pageerror',e=>errors.push(e));return p;};
 async function signup(page,handle,after){
  await page.goto(origin+'/signup?next='+encodeURIComponent(after));
  await page.locator('[name=handle]').fill(handle);
  await page.locator('[name=password]').fill('synthetic-test-password');
  await page.getByRole('button',{name:'Tạo tài khoản',exact:true}).click();
  await page.waitForURL(origin+after);
 }
 try{
  const desktop=await browser.newContext({viewport:{width:1440,height:900}}),p=watch(await desktop.newPage());
  await p.goto(origin+'/projects');
  await p.getByText('Không tìm thấy dự án phù hợp.').waitFor();
  await p.getByRole('link',{name:'Tạo dự án →'}).click();
  await p.waitForURL(origin+'/login?next=%2Fprojects%2Fnew');
  await signup(p,'ui-owner','/projects/new');
  await p.getByRole('dialog').waitFor();
  await p.locator('[name=title]').fill('TEST Visual Lab');
  await p.locator('textarea[name=description]').fill('Dự án kiểm thử cục bộ.');
  await p.locator('[name=type]').selectOption('Product');
  await p.locator('[name=duration]').selectOption('Custom dates');
  await p.getByRole('button',{name:'Tiếp theo: Tuyển thành viên →'}).click();
  const inline=p.getByRole('dialog').getByRole('status');
  await inline.getByText('Chọn cả ngày bắt đầu và kết thúc.',{exact:true}).waitFor();
  assert.ok(await inline.evaluate(el=>{const {x,y,width,height}=el.getBoundingClientRect();return el.contains(document.elementFromPoint(x+width/2,y+height/2));}));
  await p.locator('[name=duration]').selectOption('1-3 months');
  await p.locator('[name=recruiting]').check();
  await p.getByRole('button',{name:'Tiếp theo: Tuyển thành viên →'}).click();
  await p.getByRole('dialog').getByRole('button',{name:'Tạo dự án',exact:true}).click();
  await inline.getByText(/Tuyển thành viên cần dự án công khai/).waitFor();
  await p.getByRole('button',{name:'+ Thêm vai trò',exact:true}).click();
  await p.locator('[name=roleName]').fill('Thiết kế');
  await p.locator('[name=roleSkills]').fill('Figma, React');
  await p.getByRole('button',{name:'+ Thêm câu hỏi',exact:true}).click();
  await p.locator('[name=question]').fill('Bạn muốn học gì?');
  await p.getByRole('dialog').getByRole('button',{name:'Tạo dự án',exact:true}).click();
  await p.getByRole('heading',{name:'TEST Visual Lab'}).waitFor();
  const detail=new URL(p.url()).pathname;
  assert.match(detail,/^\/projects\/[a-f0-9-]{36}$/);

  const outside=await browser.newContext();
  const guest=watch(await outside.newPage());
  await guest.goto(origin+'/projects');
  await guest.getByRole('link',{name:'Ứng tuyển',exact:true}).click();
  const applyDeepLink=detail+'?apply=1';
  await guest.waitForURL(origin+'/login?next='+encodeURIComponent(applyDeepLink));
  await signup(guest,'ui-apply-guest',applyDeepLink);
  await guest.getByRole('dialog',{name:'Ứng tuyển: TEST Visual Lab'}).waitFor();
  await p.goto(origin+'/projects');
  await p.getByRole('link',{name:'TEST Visual Lab',exact:true}).waitFor();
  assert.equal(await p.getByRole('link',{name:'Ứng tuyển',exact:true}).count(),0);
  await p.getByRole('link',{name:'TEST Visual Lab',exact:true}).click();
  await p.getByRole('heading',{name:'TEST Visual Lab'}).waitFor();
  const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true}),q=watch(await phone.newPage());
  await signup(q,'ui-applicant','/projects');
  await q.locator('#project-query').fill('không có tên trùng');
  await q.getByText('Không tìm thấy dự án phù hợp.').waitFor();
  await q.locator('#project-query').fill('thiết kế');
  await q.getByText('Hiển thị 1–1 / 1 dự án').waitFor();
  await q.locator('#project-query').fill('visual');
  await q.getByText('Hiển thị 1–1 / 1 dự án').waitFor();
  await q.getByRole('button',{name:'Lưới',exact:true}).click();
  await q.locator('.project-results.project-grid').waitFor();
  assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await q.getByRole('link',{name:'TEST Visual Lab',exact:true}).click();
  await q.getByRole('heading',{name:'TEST Visual Lab'}).waitFor();
  const apply=q.getByRole('button',{name:'Ứng tuyển ngay',exact:true});
  await apply.first().click();
  await q.getByRole('dialog').locator('[name=roleId]').selectOption({label:'Thiết kế (1 chỗ)'});
  await q.locator('[name=skills]').fill('Figma');
  await q.locator('[name=answer]').fill('Tạo prototype');
  await q.getByRole('button',{name:'Tiếp tục →'}).click();
  await q.getByRole('dialog').getByText('ui-applicant',{exact:true}).waitFor();
  await q.getByRole('button',{name:'Gửi hồ sơ',exact:true}).click();
  await q.locator('.project-detail-main').getByText('Đang chờ duyệt',{exact:true}).waitFor();
  await q.getByRole('button',{name:'Theo dõi',exact:true}).click();
  await q.getByRole('button',{name:'Đang theo dõi',exact:true}).waitFor();
  await q.getByRole('textbox',{name:'Bình luận'}).fill('Đội TEST tham gia.');
  await q.getByRole('button',{name:'Đăng',exact:true}).click();
  await q.getByText('Đội TEST tham gia.').waitFor();
  await q.goto(origin+'/projects');
  await q.getByRole('link',{name:'TEST Visual Lab',exact:true}).waitFor();
  assert.equal(await q.getByRole('link',{name:'Ứng tuyển',exact:true}).count(),0);
  await p.getByRole('button',{name:'Hồ sơ ứng tuyển',exact:true}).click();
  await p.getByRole('heading',{name:'ui-applicant · Thiết kế'}).waitFor();
  await p.getByRole('button',{name:'Chấp nhận',exact:true}).click();
  await p.getByText('Đã chấp nhận',{exact:true}).waitFor();
  await q.goto(origin+'/projects/mine');
  await q.getByText('Đã chấp nhận',{exact:true}).waitFor();
  assert.equal(errors.length,0,errors.map(String).join('\n'));
  console.log('PASS browser (desktop + 390px): canonical sign-up return, project wizard, search/list/view, 2-step application, follow/comment, owner acceptance, own activities; no uncaught errors.');
 }finally{await browser.close();server.close();close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
