import {cpSync,readFileSync,writeFileSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const here=new URL('../',import.meta.url), target=new URL('.build/',here);
rmSync(target,{recursive:true,force:true});mkdirSync(target,{recursive:true});
for(const path of ['style.css','fonts','hack-hustly-cover.png']){
 cpSync(new URL('../../prototype/'+path,import.meta.url),new URL(path,target),{recursive:true});
}
for(const path of ['index.html','live.css','live.js','discovery-view.css','discovery-view.js','event-view.css','event-view.js','engagement.css','engagement.js']){
 cpSync(new URL('web/operations/'+path,here),new URL(path,target));
}
for(const file of ['organizer.css','organizer.js'])cpSync(new URL('web/organizer/'+file,here),new URL(file,target));
cpSync(new URL('web/projects/',here),new URL('projects/',target),{recursive:true});
for(const shell of ['index.html','projects/index.html']){
 const path=new URL(shell,target);if(!existsSync(path))continue;
 const source=readFileSync(path,'utf8');
 writeFileSync(path,source.replace(/(?:href|src)="(\/[^"?]+\.(?:css|js))"/g,(attr,asset)=>{
  const file=new URL(asset.slice(1),target);if(!existsSync(file))return attr;
  return attr.replace(asset,asset+'?v='+createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,10));
 }));
}
const database_id=process.env.HUSTLY_D1_DATABASE_ID;
if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(database_id??''))throw new Error('Set HUSTLY_D1_DATABASE_ID in the Cloudflare build environment.');
writeFileSync(new URL('wrangler.generated.json',here),JSON.stringify({
 name:process.env.WRANGLER_CI_OVERRIDE_NAME || 'hackhustly',workers_dev:true,
 main:'worker.mjs',
 compatibility_date:'2026-12-01',
 assets:{directory:'.build',binding:'ASSETS',run_worker_first:['/api/*','/login','/signup','/create-competition','/your-activities','/profile','/projects','/projects/*','/competitions/*','/operations','/operations/*']},
 d1_databases:[{binding:'DB',database_name:'hack-hustly-db',database_id,migrations_dir:'migrations'}]
},null,2)+'\n');
