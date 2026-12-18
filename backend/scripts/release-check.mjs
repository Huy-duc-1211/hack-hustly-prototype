import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
for(const name of ['test-api.mjs','test-organizer.mjs','test-engagement.mjs','test-projects.mjs']){
 const run=spawnSync(process.execPath,[fileURLToPath(new URL(name,import.meta.url))],{stdio:'inherit'});
 if(run.error)throw run.error;if(run.status!==0)process.exit(run.status??1);
}
