import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from '../worker.mjs';
import {createProjectTestDb} from './project-test-db.mjs';
const dir=mkdtempSync(join(tmpdir(),'hackhustly-project-test-'));
const {DB,close,reopen}=createProjectTestDb(join(dir,'data.sqlite'));
const origin='https://local.example';
const env={DB,AUTH_PEPPER:'synthetic test pepper 0000000000000',ASSETS:{fetch:async r=>new Response('asset:'+new URL(r.url).pathname)}};
async function req(path,status,body,cookie,from=origin) {
 const r=await worker.fetch(new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{Origin:from,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.44',...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)}),env);
 const data=await r.json();assert.equal(r.status,status,JSON.stringify({path,data})); return [data,r.headers.get('Set-Cookie')?.split(';')[0]];
}
async function signup(handle){
 const [,token]=await req('/api/signup',201,{handle,password:'synthetic-test-password'});
 return token;
}
const root='/api/projects';
const draft={title:'Test Studio',description:'Local role test',type:'Product',duration:'Custom dates',startDate:'2026-12-20',endDate:'2027-01-07',visibility:'public',recruiting:true,roles:[{name:'Designer',seats:1,skills:['Figma']}],questions:['Bạn muốn học gì?'],links:[{title:'Brief',url:'https://example.com/brief'}]};
try{
 await req(root,401,draft);
 const owner=await signup('tester-owner'), one=await signup('tester-one'), two=await signup('tester-two'), outsider=await signup('tester-outsider');
 await req(root,403,draft,owner,'https://wrong.example');
 await req(root,422,{...draft,endDate:'2026-02-30'},owner);
 await req(root,422,{...draft,recruiting:true,visibility:'private'},owner);
 await req(root,422,{...draft,links:[{title:'Unsafe',url:'javascript:alert(1)'}]},owner);
 const [out]=await req(root,201,draft,owner), id=out.id, path=root+'/'+id;
 reopen();
 const [list]=await req(root,200);assert.equal(list.projects.length,1);assert.equal(list.projects[0].open_roles,1);assert.equal(list.projects[0].role_names,'Designer');assert.equal(list.projects[0].viewer_application_status,null);assert.equal(list.projects[0].members,1);assert.ok(!Object.hasOwn(list.projects[0],'owner_id'));
 const [detail]=await req(path,200);assert.equal(detail.project.title,'Test Studio');assert.equal(detail.project.links[0].url,'https://example.com/brief');
 const roleId=detail.roles[0].id, payload={roleId,skills:['Figma'],note:'Practice',answers:['Thiết kế']};
 assert.ok(!Object.hasOwn(detail.project,'owner_id'));assert.deepEqual(detail.teammates,[]);
 await req(path+'/applications',401,payload);
 await req(path+'/applications',403,payload,owner);
 await req(path+'/applications',422,{...payload,answers:[]},one);
 await req(path+'/applications',422,{...payload,roleId:'fb28d836-af46-47d0-bf69-204a5bf00021'},one);
 const [a]=await req(path+'/applications',201,payload,one);
 const [myList]=await req(root,200,undefined,one);assert.equal(myList.projects[0].viewer_application_status,'pending');
 const [otherList]=await req(root,200,undefined,two);assert.equal(otherList.projects[0].viewer_application_status,null);
 const [b]=await req(path+'/applications',201,payload,two);
 await req(path+'/applications',409,payload,one);
 await req(path+'/applications',403,undefined,two);
 await req(path+'/applications/'+a.id+'/decide',403,{status:'accepted'},outsider);
 const [roster]=await req(path+'/applications',200,undefined,owner);assert.equal(roster.applications.length,2);assert.deepEqual(roster.applications[0].answers,['Thiết kế']);
 const [member]=await req(path,200,undefined,one);assert.equal(member.application.status,'pending');assert.equal(member.owner,false);
 await req(path+'/applications/'+a.id+'/decide',200,{status:'accepted'},owner);
 await req(path+'/applications/'+b.id+'/decide',409,{status:'accepted'},owner);
 await req(path+'/applications/'+b.id+'/decide',200,{status:'rejected'},owner);
 const [team]=await req(path,200,undefined,one);
 assert.equal(team.member,true);assert.equal(team.project.members,2);assert.equal(team.roles[0].filled,1);assert.equal(team.teammates[0].handle,'tester-one');
 const [hiddenTeam]=await req(path,200);assert.deepEqual(hiddenTeam.teammates,[]);
 const [leaderOwn]=await req(root+'/mine',200,undefined,owner);assert.equal(leaderOwn.owned[0].id,id);
 await req(path+'/follow',200,{follow:true},one);
 await req(path+'/follow',200,{follow:true},one);
 const [mine]=await req(root+'/mine',200,undefined,one);assert.equal(mine.applications[0].application_status,'accepted');assert.equal(mine.followed[0].followers,1);
 await req(path+'/follow',200,{follow:false},one);
 await req(path+'/comments',201,{body:'<literal> hello'},one);
 const [comments]=await req(path+'/comments',200);assert.equal(comments.comments[0].body,'<literal> hello');
 await req(path+'/settings',403,{recruiting:false},one);
 await req(path+'/settings',200,{recruiting:false,status:'completed'},owner);
 await req(path+'/applications',409,payload,outsider);
 const [second]=await req(root,201,{...draft,title:'Member becomes lead'},one);
 const secondPath=root+'/'+second.id;
 const [otherRole]=await req(secondPath,200);
 const [withdraw]=await req(secondPath+'/applications',201,{...payload,roleId:otherRole.roles[0].id},owner);
 await req(secondPath+'/withdraw',200,{},owner);
 await req(secondPath+'/applications/'+withdraw.id+'/decide',409,{status:'accepted'},one);
 const [privateProject]=await req(root,201,{...draft,title:'Private project',visibility:'private',recruiting:false},owner);
 const privatePath=root+'/'+privateProject.id;
 await req(privatePath,404,undefined,outsider);
 await req(privatePath+'/comments',404,undefined,outsider);
 await req(privatePath,200,undefined,owner);
 const [shown]=await req(root,200);assert.ok(!shown.projects.some(p=>p.id===privateProject.id));
 for(const href of ['/projects','/projects/','/projects/new','/projects/mine','/projects/'+id]){const route=await worker.fetch(new Request(origin+href),env);assert.equal(await route.text(),'asset:/projects/');}
 console.log('PASS: project creation and reload, privacy, role applications, capacity cap, contextual ownership, owner decisions, follow, comments, withdraw, activity, and actual Worker routes.');
}finally{close();rmSync(dir,{recursive:true,force:true});}
