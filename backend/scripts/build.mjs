import {cpSync,readFileSync,writeFileSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
const here=new URL('../',import.meta.url), target=new URL('.build/',here);
const prototype=new URL('../../prototype/',import.meta.url);
const v47Mode=process.env.HUSTLY_V47_UI||'root';
if(!['legacy','stage','root'].includes(v47Mode))throw new Error('HUSTLY_V47_UI must be legacy, stage, or root.');
const quickFilm=v47Mode==='root' && process.env.HUSTLY_QUICK_FILM!=='0';
const v47Customizer=new URL('web/v47/build-app.mjs',here);
const v47App=new URL('web/v47/app.js',here);
const hasV47Adapter=existsSync(v47Customizer)||existsSync(v47App);
if(v47Mode==='root'&&!hasV47Adapter)throw new Error('V47 root promotion needs a working app adapter first.');
rmSync(target,{recursive:true,force:true});mkdirSync(target,{recursive:true});
for(const path of ['style.css','fonts','hack-hustly-cover.png']){
 cpSync(new URL(path,prototype),new URL(path,target),{recursive:true});
}
for(const path of ['index.html','live.css','live.js','discovery-view.css','discovery-view.js','event-view.css','event-view.js','engagement.css','engagement.js']){
 cpSync(new URL('web/operations/'+path,here),new URL(path,target));
}
for(const file of ['organizer.css','organizer.js'])cpSync(new URL('web/organizer/'+file,here),new URL(file,target));
cpSync(new URL('web/projects/',here),new URL('projects/',target),{recursive:true});
if(v47Mode!=='legacy'){
 const v47Assets=new URL('v47/',target);
 mkdirSync(v47Assets,{recursive:true});
 cpSync(new URL('web/v47/pdfjs/',here),new URL('pdfjs/',v47Assets),{recursive:true});
 for(const path of ['index.html','app.js','style.css','language.js','fonts','hack-hustly-cover.png','event-page-draft']){
  cpSync(new URL(path,prototype),new URL(path,v47Assets),{recursive:true});
 }
 if(hasV47Adapter){
  const targetApp=new URL('app.js',v47Assets);
  const pristineApp=readFileSync(targetApp,'utf8');
  let source=existsSync(v47Customizer)
   ? await (await import(v47Customizer.href)).default(pristineApp)
   : readFileSync(v47App,'utf8');
  if(typeof source!=='string'||!source.length||source===pristineApp)throw new Error('V47 adapter must add a classic JavaScript build.');
  if(quickFilm){
   const {renderFilm}=await import(new URL('web/v47/quick-film.mjs',here));
   source=renderFilm(source.replaceAll('\r\n','\n'));
  }
  new Script(source,{filename:'v47/app.js'});
  writeFileSync(targetApp,source);
 }
 const fallback=new URL('index.html',target);
 writeFileSync(fallback,readFileSync(fallback,'utf8').replace('<html lang="vi">','<html lang="vi" data-v47-ui="'+v47Mode+'">'));
}
for(const shell of ['index.html','projects/index.html']){
 const path=new URL(shell,target);if(!existsSync(path))continue;
 const source=readFileSync(path,'utf8');
 writeFileSync(path,source.replace(/(?:href|src)="(\/[^"?]+\.(?:css|js))"/g,(attr,asset)=>{
  const file=new URL(asset.slice(1),target);if(!existsSync(file))return attr;
  return attr.replace(asset,asset+'?v='+createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,10));
 }));
}
if(v47Mode!=='legacy'){
 const base=readFileSync(new URL('index.html',target),'utf8');
 for(const [name,title] of [['login','Đăng nhập'],['signup','Tạo tài khoản']]){
  const neutral=base.replace('<body>','<body class="live-auth-mode">')
   .replace('<title>hackHustly · Cuộc thi</title>','<title>'+title+'</title>')
   .replace('hackHustly là ứng dụng cuộc thi độc lập.','Đăng nhập bằng tài khoản thử nghiệm.')
   .replace('<a class="live-logo" href="/" aria-label="hackHustly trang chủ">hack<span>Hustly</span></a>','')
   .replace(/<footer class="live-footer">[\s\S]*?<\/footer>/,'<footer class="live-footer"></footer>');
  writeFileSync(new URL(name+'-v47.html',target),neutral);
 }
}
const database_id=process.env.HUSTLY_D1_DATABASE_ID;
if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(database_id??''))throw new Error('Set HUSTLY_D1_DATABASE_ID in the Cloudflare build environment.');
writeFileSync(new URL('wrangler.generated.json',here),JSON.stringify({
 name:process.env.WRANGLER_CI_OVERRIDE_NAME || 'hackhustly',workers_dev:true,
 main:'worker-cloudflare.mjs',
 ...(process.env.HUSTLY_WORKERS_AI==='1'?{ai:{binding:'AI'}}:{}),
 compatibility_date:'2026-12-01',
 assets:{directory:'.build',binding:'ASSETS',run_worker_first:[
  '/api/*','/login','/signup','/create-competition','/your-activities','/profile','/projects','/projects/*','/competitions/*','/operations','/operations/*',
  ...(v47Mode==='legacy'?[]:['/v47','/v47/*']),
  ...(v47Mode==='root'?['/','/live','/live/*','/app.js','/language.js','/event-page-draft','/event-page-draft/*']:[])
 ]},
 ...(v47Mode==='legacy'?{}:{vars:{HUSTLY_V47_UI:v47Mode,...(quickFilm?{HUSTLY_QUICK_FILM:'1'}:{})}}),
 d1_databases:[{binding:'DB',database_name:'hack-hustly-db',database_id,migrations_dir:'migrations'}]
},null,2)+'\n');
