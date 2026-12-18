import assert from 'node:assert/strict';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
const h=await startHarness(process.argv[2]);
try{
 const {signup,call}=await makeTester(h);
 const stale=await signup('qa-viewer-a'),current=await signup('qa-viewer-b');
 const mutation={title:'Should not be created by the tab left open',description:'Local defensive regression only',type:'Product',duration:'1-3 months',visibility:'private',recruiting:false};
 const r=await fetch(h.url+'/api/projects',{method:'POST',headers:{Origin:h.url,Cookie:current.session,'Content-Type':'application/json','X-Hustly-Viewer':stale.handle},body:JSON.stringify(mutation)});
 assert.equal(r.status,409);assert.equal(r.headers.get('X-Hustly-Viewer-Mismatch'),'1');
 assert.equal(h.sqlite.prepare('SELECT count(*) n FROM projects').get().n,0);
 const profile=await fetch(h.url+'/api/profile',{headers:{Cookie:current.session,'X-Hustly-Viewer':stale.handle}});
 assert.equal(profile.status,409);
 const signout=await fetch(h.url+'/api/logout',{method:'POST',headers:{Origin:h.url,Cookie:current.session,'X-Hustly-Viewer':stale.handle}});assert.equal(signout.status,409);
 assert.equal((await call('/api/me',200,{session:current.session})).data.handle,current.handle);
 const intended=await fetch(h.url+'/api/projects',{method:'POST',headers:{Origin:h.url,Cookie:current.session,'Content-Type':'application/json','X-Hustly-Viewer':current.handle},body:JSON.stringify({...mutation,title:'Current account intended valid project'})});
 assert.equal(intended.status,201);assert.equal(h.sqlite.prepare('SELECT a.handle FROM projects p JOIN accounts a ON a.id=p.owner_id').get().handle,current.handle);
 console.log('PASS stale viewer cannot make project mutations, read profile or logout as switched cookie; current viewer still writes successfully.');
}finally{await h.close();}
