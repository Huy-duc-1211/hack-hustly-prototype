/** Sample rows are imported local fixtures, not real competitions/organizations. */
const UUID='[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}';
const ITEM=new RegExp('^/api/(competitions|projects|organizer/drafts)/('+UUID+')(/.*)?$');
const notFound='Không tìm thấy.';
const readOnly='Đây là dữ liệu mẫu chỉ để xem; thao tác thật không áp dụng.';
/**
 * Run before *all* contest/project sub-handlers. Explicit owner-only preview
 * keeps import ownership distinct from the organizer named on a sample card.
 */
export async function handleSampleBoundary({db,user,p,verb,json,err}){
 const hit=ITEM.exec(p);
 if(!hit)return null;
 const [,scope,id,rest]=hit;
 // This is a constant allowlist, not an interpolated URL/raw SQL identifier.
 const table=scope==='projects'?'projects':'competitions';
 const row=await db.prepare('SELECT owner_id, v47_sample_key, v47_sample_display FROM '+table+' WHERE id=? AND v47_sample_key IS NOT NULL').bind(id).first();
 if(!row)return null;
 if(!user||user.id!==row.owner_id)return err(404,notFound);
 if(verb!=='GET')return err(409,readOnly);
 if(rest||scope==='organizer/drafts')return err(404,notFound);
 let display;
 try{display=JSON.parse(row.v47_sample_display);}catch{return err(500,'Dữ liệu mẫu không đọc được.');}
 if(!display||typeof display!=='object'||Array.isArray(display))return err(500,'Dữ liệu mẫu không đọc được.');
 return json({sample:{id,key:row.v47_sample_key,display},read_only:true},200,{'Cache-Control':'private, no-store',Vary:'Cookie'});
}
