/* Resolve the authenticated account before touching any local prototype data. */
export function scopeV47App(source){
 const anchor='const fixtureStorageKey=';
 if(source.split(anchor).length!==2)throw Error('Expected exactly one v47 storage anchor.');
 const scoped=source.replace(/const fixtureStorageKey=([^;]+);/,(line,key)=>`const fixtureStorageKey='hustly:v47:account:'+encodeURIComponent(v47AccountHandle)+':' + (${key});`);
 const viewerBound=scoped.replace(/\bfetch\(/g,'v47AccountFetch(').replace(/\bfetcher=fetch\b/g,'fetcher=v47AccountFetch');
 return `;(async () => {
 const checkSession = async () => {
  const response=await fetch('/api/me',{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('Session check failed');
  const data=await response.json();
  return typeof data.handle==='string'&&/^[a-z0-9][a-z0-9_-]{2,31}$/.test(data.handle)?data.handle:null;
 };
 const mask = on => {if(document.body){document.body.style.visibility=on?'hidden':'';}};
 const login = () => location.replace('/login?'+new URLSearchParams({next:location.pathname}));
 const fail = () => {
  const box=document.createElement('main'),text=document.createElement('p'),retry=document.createElement('a');
  text.textContent='Tạm thời không thể kiểm tra phiên đăng nhập.';
  retry.textContent='Tải lại trang';retry.href=location.pathname;
  box.append(text,retry);document.body.replaceChildren(box);mask(false);
 };
 let v47AccountHandle;
 try{v47AccountHandle=await checkSession();}catch{fail();return;}
 if(!v47AccountHandle){login();return;}
 const v47AccountFetch=async(input,options={})=>{
  const target=new URL(input,location.origin);
  if(target.origin!==location.origin||!target.pathname.startsWith('/api/'))throw Error('Không hỗ trợ yêu cầu ngoài trang.');
  const headers=new Headers(options.headers);
  headers.set('X-Hustly-Viewer',v47AccountHandle);
  const response=await fetch(input,{...options,headers});
  if(response.headers.get('X-Hustly-Viewer-Mismatch')==='1'){
   mask(true);location.reload();throw Error('Tài khoản đã thay đổi.');
  }
  return response;
 };

 let generation=0;
 let failed=false;
 const recheck = async () => {
  if(failed)return;
  const run=++generation;mask(true);
  try{
   const current=await checkSession();
   if(run!==generation)return;
   if(!current){login();return;}
   if(current!==v47AccountHandle){location.reload();return;}
   mask(document.visibilityState==='hidden');
  }catch{if(run===generation){failed=true;fail();}}
 };
 window.addEventListener('pagehide',()=>{generation++;mask(true);});
 window.addEventListener('pageshow',event=>{if(event.persisted)void recheck();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){generation++;mask(true);}else void recheck();});
 window.addEventListener('storage',event=>{if(event.key==='hustly:v47-session-change')void recheck();});
 ${viewerBound}
 })().catch(()=>{ /* Underlying prototype faults still surface in console for QA. */ throw Error('Could not start the v47 workspace.'); });
 `;
}
