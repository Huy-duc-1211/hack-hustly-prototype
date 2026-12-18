// Ephemeral preview for the hackathon team, bound to loopback by startHarness.
import {fileURLToPath} from 'node:url';
import {startHarness} from './harness.mjs';
import {makeTester} from './contract.mjs';
import {seedV47} from './seed-v47.mjs';

const h=await startHarness(fileURLToPath(new URL('../../../',import.meta.url)));
try{
 await seedV47(h);
 const {signup,call,password}=await makeTester(h);
 const [host,player]=await Promise.all(['demo-btc','demo-ts','demo-ts2'].map(signup));
 const now=Date.now(),day=86400000;
 const configuration={
  title:'Ngày hội ý tưởng sinh viên',organization:'CLB Sáng tạo',
  description:'Đề xuất giải pháp giúp sinh viên tìm bạn cùng làm dự án. Miễn phí tham gia.',
  location:'Hà Nội',teamMin:1,teamMax:3,registrationOpen:now-day,registrationClose:now+day,
  submissionClose:now+7*day,roundWorkflow:true,rounds:[
   {name:'Hồ sơ',description:'Nộp CV tối đa 2 trang.\nKinh nghiệm dự án: 40 điểm\nĐóng góp cá nhân: 30 điểm\nKết quả có số liệu: 30 điểm',starts_at:now+day,ends_at:now+3*day,submission_kind:'link'},
   {name:'Đề xuất',description:'Nộp proposal tối đa 5 trang.\nVấn đề người dùng: 30 điểm\nGiải pháp: 40 điểm\nKế hoạch kiểm chứng: 30 điểm',starts_at:now+4*day,ends_at:now+7*day,submission_kind:'link'}
  ]
 };
 const post=async(user,path,body,status=200)=>(await call(path,status,{session:user.session,body})).data;
 const draft=await post(host,'/api/organizer/drafts',{configuration},201);
 const {id}=await post(host,'/api/organizer/drafts/'+draft.id+'/publish',{revision:draft.revision},201);
 const api='/api/competitions/'+id;
 await post(host,api+'/ai/rules',{source:'Tên cuộc thi: '+configuration.title+'\nĐội có 1–3 thành viên.\nMiễn phí tham gia.'});
 await post(player,api+'/entries',{team:'Nhóm Mầm xanh'},201);
 await post(player,api+'/ai/ask',{question:'Có xe buýt đưa đón không?'});
 console.log(h.url+'/competitions/'+id);
 console.log('Local QA only | demo-btc, demo-ts, demo-ts2 | '+password);
 for(const event of ['SIGINT','SIGTERM'])process.once(event,async()=>{await h.close();process.exit(0)});
}catch(error){await h.close();throw error}
