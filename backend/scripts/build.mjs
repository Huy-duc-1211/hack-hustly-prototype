import {cpSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
const here=new URL('../',import.meta.url), target=new URL('.build/',here);
rmSync(target,{recursive:true,force:true});mkdirSync(target,{recursive:true});
for(const path of ['style.css','fonts','hack-hustly-cover.png']){
 cpSync(new URL('../../prototype/'+path,import.meta.url),new URL(path,target),{recursive:true});
}
for(const path of ['index.html','live.css','live.js']){
 cpSync(new URL('web/operations/'+path,here),new URL(path,target));
}
const database_id=process.env.HUSTLY_D1_DATABASE_ID;
if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(database_id??''))throw new Error('Set HUSTLY_D1_DATABASE_ID in the Cloudflare build environment.');
writeFileSync(new URL('wrangler.generated.json',here),JSON.stringify({
 name:process.env.WRANGLER_CI_OVERRIDE_NAME || 'hackhustly',workers_dev:true,
 main:'worker.mjs',
 compatibility_date:'2026-12-01',
 assets:{directory:'.build',binding:'ASSETS',run_worker_first:['/api/*','/login','/signup','/create-competition','/your-activities','/competitions/*','/operations','/operations/*']},
 d1_databases:[{binding:'DB',database_name:'hack-hustly-db',database_id,migrations_dir:'migrations'}]
},null,2)+'\n');
