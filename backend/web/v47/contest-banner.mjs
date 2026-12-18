/** Preserve the original upload/preview, sending the image only on real publication. */
export default function addV47ContestBanner(source){
 const once=(a,b)=>{if(source.split(a).length!==2)throw Error('v47 banner anchor: '+a.slice(0,100));source=source.replace(a,()=>b);};
 once("async function v47ContestPublishRequest(path,body){",String.raw`const v47ContestBannerSrc=id=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id??'')?'/api/competitions/'+id+'/banner':'';
const v47MaxBanner=384*1024;
function v47BannerPublication(revision,source){
 if(!source)return {revision};
 const match=String(source).match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!match||match[2].length>Math.ceil(v47MaxBanner*4/3))throw Error('Ảnh bìa phải là PNG, JPEG hoặc WebP, tối đa 384 KB.');
 let bytes;try{bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));}catch{throw Error('Ảnh bìa không hợp lệ.');}
 if(!bytes.length||bytes.length>v47MaxBanner)throw Error('Ảnh bìa tối đa 384 KB.');
 const payload=new FormData;payload.set('configuration',JSON.stringify({revision}));
 payload.set('cover',new Blob([bytes],{type:match[1]}),'banner');return payload;
}
async function v47ContestPublishRequest(path,body){`);
 once("if(body!==undefined){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}", "if(body!==undefined){options.method='POST';if(body instanceof FormData)options.body=body;else{options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}}");
 once("+'/publish',{revision:record.revision})).id;", "+'/publish',v47BannerPublication(record.revision,value.banner))).id;");
 once(" if(id==='newBanner'||id.startsWith('cContactPic')){",String.raw` if(id==='newBanner'){
   const file=el.files?.[0];
   if(file&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size<1||file.size>v47MaxBanner)){
    el.value='';toast('Ảnh bìa phải là PNG, JPEG hoặc WebP, tối đa 384 KB.');return;
   }
 }
 if(id==='newBanner'||id.startsWith('cContactPic')){`);
 once('id="newBanner" accept="image/*"', 'id="newBanner" accept="image/png,image/jpeg,image/webp"');
 once("const editedCover=/^data:image", "const editedCover=c.actualId&&c.banner===v47ContestBannerSrc(c.actualId)?c.banner:/^data:image");
 once("const contest={actualId:id,title:", "const contest={actualId:id,banner:raw.has_banner===1?v47ContestBannerSrc(id):'',title:");
 once("o:row.organization,real:true,main:false,swatch:", "o:row.organization,real:true,banner:row.has_banner===1?v47ContestBannerSrc(row.id):'',main:false,swatch:");
 once("const homeArtwork=(e,cls='')=>",String.raw`function v47CoverThumb(e){
 const url=e.real&&e.banner===v47ContestBannerSrc(e.id)?e.banner:'';
 return url?'<img alt="" loading="lazy" decoding="async" src="'+esc(url)+'" style="width:100%;height:100%;object-fit:cover">':'';
}
const homeArtwork=(e,cls='')=>`);
 once("aria-hidden=\"true\"><span>'+esc(e.main?'H':e.t.split(' ').slice(0,2).map(x=>x[0]).join(''))+'</span></span>';", "aria-hidden=\"true\">'+(v47CoverThumb(e)||'<span>'+esc(e.main?'H':e.t.split(' ').slice(0,2).map(x=>x[0]).join(''))+'</span>')+'</span>';");
 once("c:{actualId:row.id,title:row.title,org:row.organization}", "c:{actualId:row.id,banner:row.has_banner===1?v47ContestBannerSrc(row.id):'',title:row.title,org:row.organization}");
 return source;
}
