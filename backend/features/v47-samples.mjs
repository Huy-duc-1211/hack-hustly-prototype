/** Read-only exact v47 display records. Access always requires a resolved DB account. */
const sampleRows = Object.freeze({
 competitions:'SELECT s.id,s.v47_sample_key AS key,s.v47_sample_display AS display FROM competitions s JOIN accounts a ON a.id=s.owner_id WHERE s.v47_sample_key IS NOT NULL AND a.handle=? ORDER BY s.v47_sample_order',
 projects:'SELECT s.id,s.v47_sample_key AS key,s.v47_sample_display AS display FROM projects s JOIN accounts a ON a.id=s.owner_id WHERE s.v47_sample_key IS NOT NULL AND a.handle=? ORDER BY s.v47_sample_order'
});
const ownerHandle='hustly-btc3';
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
async function readSamples(db,query,count){
 const {results}=await db.prepare(query).bind(ownerHandle).all();
 if(!Array.isArray(results)||results.length!==count)return null;
 return results.map(({id,key,display})=>{
  const row=JSON.parse(display);
  if(!uuid.test(id)||!row||row.id!==key||typeof (row.t??row.title)!=='string')throw new Error('Invalid v47 sample data');
  return {id,key,display:row};
 });
}
export async function handleV47Samples({db,user,p,verb,json,err}){
 if(p!=='/api/v47-samples')return null;
 if(!user)return err(401,'Hãy đăng nhập để xem các cuộc thi và dự án mẫu.');
 if(verb!=='GET')return err(405,'Danh mục mẫu chỉ cho phép xem.');
 const [competitions,projects]=await Promise.all([
  readSamples(db,sampleRows.competitions,13),
  readSamples(db,sampleRows.projects,6)
 ]);
 if(!competitions||!projects)return err(503,'Danh mục mẫu chưa được nạp đầy đủ.');
 return json({competitions,projects},200,{'Cache-Control':'private, no-store',Vary:'Cookie'});
}
