import {cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
const here=new URL('../',import.meta.url);
const target=new URL('.build/',here);
rmSync(target,{recursive:true,force:true});
cpSync(new URL('../../prototype/',import.meta.url),target,{recursive:true});
cpSync(new URL('web/',here),target,{recursive:true});
const html=new URL('index.html',target);
const raw=readFileSync(html,'utf8');
if(!raw.includes('</head>'))throw new Error('Prototype entry not found');
writeFileSync(html,raw.replace('</head>','<link rel="stylesheet" href="/live-entry.css"><script defer src="/open-operations.js"></script></head>'));
const database_id=process.env.HUSTLY_D1_DATABASE_ID;
if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(database_id??''))throw new Error('Set HUSTLY_D1_DATABASE_ID in the Cloudflare build environment.');
writeFileSync(new URL('wrangler.generated.json',here),JSON.stringify({
 name:process.env.WRANGLER_CI_OVERRIDE_NAME || 'hackhustly', workers_dev:true,
 main:'worker.mjs',
 compatibility_date:'2026-12-01',
 assets:{directory:'.build',binding:'ASSETS',run_worker_first:['/api/*']},
 d1_databases:[{binding:'DB',database_name:'hack-hustly-db',database_id,migrations_dir:'migrations'}]
},null,2)+'\n');
