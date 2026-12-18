/** Bounded same-origin project images and owner-written milestones. */
const uuid='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
export const contentRoute=new RegExp('^/api/projects/('+uuid+')/(media|milestones)(?:/('+uuid+'))?$');
const maxImage=384*1024;
const ownCache={'Cache-Control':'private, no-store',Vary:'Cookie'};
const text=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
const ascii=(a,i,n)=>String.fromCharCode(...a.subarray(i,i+n));
const dims=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=4096&&h<=4096&&w*h<=10_000_000;
function detect(a){
 if(a.length<24)return null;
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&d.getUint32(8)===13&&ascii(a,12,4)==='IHDR'&&dims(d.getUint32(16),d.getUint32(20))&&ascii(a,a.length-8,4)==='IEND')return 'image/png';
 if(d.getUint16(0)===0xffd8&&d.getUint16(a.length-2)===0xffd9){
  let i=2;
  while(i+4<=a.length&&a[i]===0xff){
   const marker=a[i+1];if(marker===0xff){i++;continue;}
   if(marker===0xda||marker===0xd9)break;
   const n=d.getUint16(i+2);if(n<2||n+i+2>a.length)break;
   if([0xc0,0xc1,0xc2].includes(marker)&&n>=8&&dims(d.getUint16(i+7),d.getUint16(i+5)))return 'image/jpeg';
   i+=n+2;
  }
 }
 if(ascii(a,0,4)==='RIFF'&&ascii(a,8,4)==='WEBP'&&d.getUint32(4,true)+8===a.length&&a.length>=30){
  const format=ascii(a,12,4),size=d.getUint32(16,true);
  if(size<5||20+size>a.length)return null;
  const u24=i=>a[i]+(a[i+1]<<8)+(a[i+2]<<16);
  if(format==='VP8X'&&size===10&&dims(1+u24(24),1+u24(27)))return 'image/webp';
  if(format==='VP8L'&&a[20]===0x2f){const flags=d.getUint32(21,true);if(dims(1+(flags&0x3fff),1+((flags>>>14)&0x3fff)))return 'image/webp';}
  if(format==='VP8 '&&size>=10&&a[23]===0x9d&&a[24]===1&&a[25]===0x2a&&dims(d.getUint16(26,true)&0x3fff,d.getUint16(28,true)&0x3fff))return 'image/webp';
 }
 return null;
}
async function bounded(req,limit){
 if(Number(req.headers.get('Content-Length'))>limit)throw [413,'Tổng dung lượng ảnh vượt giới hạn.'];
 const reader=req.body?.getReader();if(!reader)throw [400,'Thiếu dữ liệu.'];
 const parts=[];let len=0;for(;;){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>limit){await reader.cancel();throw [413,'Tổng dung lượng ảnh vượt giới hạn.'];}parts.push(value);}
 const data=new Uint8Array(len);let cursor=0;for(const part of parts){data.set(part,cursor);cursor+=part.length;}return data;
}
export async function readProjectCreate(req,readBody,{galleryLimit=4}={}){
 const type=req.headers.get('Content-Type')??'';
 if(!type.toLowerCase().startsWith('multipart/form-data;'))return {payload:await readBody(req),media:[]};
 const body=await bounded(req,maxImage*(1+galleryLimit)+32768);
 let form;try{form=await new Response(body,{headers:{'Content-Type':type}}).formData();}catch{throw [400,'Dữ liệu tệp đính kèm không hợp lệ.'];}
 const expected=new Set(['configuration','cover','gallery']);
 for(const key of form.keys())if(!expected.has(key))throw [422,'Trường tệp không hợp lệ.'];
 const raw=form.get('configuration');
 if(form.getAll('configuration').length!==1||typeof raw!=='string'||new TextEncoder().encode(raw).length>16384)throw [422,'Thông tin dự án không hợp lệ.'];
 let payload;try{payload=JSON.parse(raw);}catch{throw [422,'Thông tin dự án không hợp lệ.'];}
 if(!payload||typeof payload!=='object'||Array.isArray(payload))throw [422,'Thông tin dự án không hợp lệ.'];
 const covers=form.getAll('cover'),gallery=form.getAll('gallery');
 if(covers.length>1||gallery.length>galleryLimit)throw [422,galleryLimit?'Chỉ nhận một ảnh bìa và tối đa bốn ảnh thư viện.':'Chỉ nhận một ảnh bìa.'];
 const media=[];
 for(const [slot,file] of [...covers.map(x=>[0,x]),...gallery.map((x,i)=>[i+1,x])]){
  if(typeof file?.arrayBuffer!=='function'||file.size===0||file.size>maxImage)throw [413,'Mỗi ảnh tối đa 384 KB và không để trống.'];
  const bytes=new Uint8Array(await file.arrayBuffer()),mime=detect(bytes);
  if(!mime||(file.type&&file.type!=='application/octet-stream'&&file.type!==mime))throw [422,'Chỉ nhận ảnh PNG, JPEG hoặc WebP hợp lệ, tối đa 4096 px mỗi cạnh.'];
  media.push({slot,bytes,mime});
 }
 return {payload,media};
}
export const mediaStatements=(db,id,rows,now)=>rows.map(({slot,bytes,mime})=>db.prepare('INSERT INTO project_media(id,project_id,slot,content_type,bytes,created_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,slot,mime,bytes,now));
export const listProjectMedia=async(db,id)=>(await db.prepare('SELECT id,slot FROM project_media WHERE project_id=? ORDER BY slot').bind(id).all()).results;
export const listMilestones=async(db,id)=>(await db.prepare('SELECT id,title,description,due_date,completed_at,revision,created_at,updated_at FROM project_milestones WHERE project_id=? ORDER BY due_date,created_at,id LIMIT 40').bind(id).all()).results;
const validDate=x=>{
 if(typeof x!=='string'||!/^\d{4}-\d\d-\d\d$/.test(x)||x<'1900-01-01'||x>'2200-01-01')return false;
 const n=Date.parse(x+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===x;
};
export async function projectContent(req,{db,user,readBody,json,err,cap,now,id,area,ref,owner,project}){
 if(!user)return err(401,'Hãy đăng nhập để tiếp tục.');
 if(project.v47_sample_key)return err(404,'Không tìm thấy dự án.');
 if(area==='media'){
  if(req.method!=='GET'||!ref)return err(404,'Không tìm thấy ảnh.');
  const row=await db.prepare('SELECT content_type,bytes FROM project_media WHERE project_id=? AND id=?').bind(id,ref).first();
  if(!row)return err(404,'Không tìm thấy ảnh.');
  return new Response(new Uint8Array(row.bytes),{headers:{...ownCache,'Content-Type':row.content_type,'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"sandbox; default-src 'none'"}});
 }
 if(req.method==='GET'){
  if(ref)return err(404,'Không tìm thấy mốc.');
  return json({milestones:await listMilestones(db,id)},200,ownCache);
 }
 if(!owner)return err(403,'Chỉ người phụ trách mới được chỉnh mốc.');
 if(!await cap(db,'project-milestones:'+user.id,60,now))return err(429,'Bạn thử lại sau ít phút.');
 const b=await readBody(req),op=b.action??(ref?'edit':'create');
 if(op!=='create'&&(!ref||!Number.isSafeInteger(b.revision)||b.revision<0))return err(422,'Mốc hoặc phiên bản không hợp lệ.');
 let r,milestoneId=ref;
 if(op==='create'||op==='edit'){
  const title=text(b.title,100),description=text(b.description??'',500),due=b.dueDate;
  if(!title||description===null||!validDate(due)||op==='create'&&ref)return err(422,'Nhập tiêu đề và ngày dự kiến hợp lệ.');
  if(op==='create'){
   milestoneId=crypto.randomUUID();
   r=await db.prepare(`INSERT INTO project_milestones(id,project_id,title,description,due_date,created_at,updated_at)
    SELECT ?,id,?,?,?,?,? FROM projects WHERE id=? AND owner_id=? AND v47_sample_key IS NULL
    AND (SELECT COUNT(*) FROM project_milestones WHERE project_id=projects.id)<40`).bind(milestoneId,title,description,due,now,now,id,user.id).run();
  }else r=await db.prepare(`UPDATE project_milestones SET title=?,description=?,due_date=?,revision=revision+1,updated_at=?
     WHERE id=? AND project_id=? AND revision=? AND EXISTS(SELECT 1 FROM projects WHERE id=? AND owner_id=? AND v47_sample_key IS NULL)`).bind(title,description,due,now,ref,id,b.revision,id,user.id).run();
 }else if(op==='complete'||op==='reopen')r=await db.prepare(`UPDATE project_milestones SET completed_at=?,revision=revision+1,updated_at=? WHERE id=? AND project_id=? AND revision=? AND EXISTS(SELECT 1 FROM projects WHERE id=? AND owner_id=? AND v47_sample_key IS NULL)`).bind(op==='complete'?now:null,now,ref,id,b.revision,id,user.id).run();
 else if(op==='remove')r=await db.prepare(`DELETE FROM project_milestones WHERE id=? AND project_id=? AND revision=? AND EXISTS(SELECT 1 FROM projects WHERE id=? AND owner_id=? AND v47_sample_key IS NULL)`).bind(ref,id,b.revision,id,user.id).run();
 else return err(422,'Thao tác mốc không hợp lệ.');
 if(!r.meta?.changes)return err(409,op==='create'?'Dự án đã đủ 40 mốc.':'Mốc đã thay đổi. Tải lại trước khi thử tiếp.');
 await db.prepare('UPDATE projects SET updated_at=MAX(updated_at,?) WHERE id=? AND owner_id=?').bind(now,id,user.id).run();
 return json({id:milestoneId,recorded:true},op==='create'?201:200,ownCache);
}
