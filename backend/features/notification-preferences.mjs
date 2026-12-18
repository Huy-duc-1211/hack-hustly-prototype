/** Store v47's existing delivery preferences. Saving an email preference never sends mail. */
const kinds=['new','deadline','invite','pool','application'];
const columns=[...kinds.flatMap(k=>[k+'_in_app',k+'_email']),'days','digest','quiet'];
const defaults=()=>({channels:Object.fromEntries(kinds.map(k=>[k,{inApp:true,email:['new','deadline','application'].includes(k)}])),days:3,digest:true,quiet:false});
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const valid=p=>exact(p,['channels','days','digest','quiet'])&&exact(p.channels,kinds)
 &&kinds.every(k=>exact(p.channels[k],['inApp','email'])&&typeof p.channels[k].inApp==='boolean'&&typeof p.channels[k].email==='boolean')
 &&[1,3,7].includes(p.days)&&typeof p.digest==='boolean'&&typeof p.quiet==='boolean';
const privateHeaders={'Cache-Control':'private, no-store',Vary:'Cookie'};
function from(row){
 if(!row)return defaults();
 return {channels:Object.fromEntries(kinds.map(k=>[k,{inApp:!!row[k+'_in_app'],email:!!row[k+'_email']}])),days:row.days,digest:!!row.digest,quiet:!!row.quiet};
}
export async function handleNotificationPreferences({db,user,p,verb,req,readBody,json,err}){
 if(p!=='/api/notification-preferences')return null;
 if(!user)return err(401,'Hãy đăng nhập để xem cài đặt thông báo.');
 const response=(revision,preferences)=>json({viewer:user.handle,revision,preferences},200,privateHeaders);
 if(verb==='GET'){
  const row=await db.prepare('SELECT revision,'+columns.join(',')+' FROM notification_preferences WHERE account_id=?').bind(user.id).first();
  return response(row?.revision??0,from(row));
 }
 if(verb!=='POST')return err(405,'Phương thức không hỗ trợ.');
 const body=await readBody(req);
 if(!exact(body,['viewer','revision','preferences'])||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=Number.MAX_SAFE_INTEGER||!valid(body.preferences))return err(422,'Cài đặt thông báo không hợp lệ.');
 if(body.viewer!==user.handle)return err(409,'Tài khoản đang đăng nhập đã thay đổi. Vui lòng tải lại.');
 const prefs=body.preferences,bind=[...kinds.flatMap(k=>[+prefs.channels[k].inApp,+prefs.channels[k].email]),prefs.days,+prefs.digest,+prefs.quiet];
 const result=body.revision===0
  ?await db.prepare('INSERT INTO notification_preferences(account_id,revision,'+columns.join(',')+') VALUES(?,1,'+bind.map(()=>'?').join(',')+') ON CONFLICT(account_id) DO NOTHING').bind(user.id,...bind).run()
  :await db.prepare('UPDATE notification_preferences SET revision=revision+1,'+columns.map(k=>k+'=?').join(',')+' WHERE account_id=? AND revision=?').bind(...bind,user.id,body.revision).run();
 if(result.meta?.changes!==1)return err(409,'Cài đặt đã thay đổi ở cửa sổ khác. Vui lòng tải lại.');
 return response(body.revision+1,prefs);
}
