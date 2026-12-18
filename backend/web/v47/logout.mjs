/** One genuine session action added to the existing Account dialog; no changes to snapshot v47. */
export default function addLogout(source){
 function once(needle,replace){
  const first=source.indexOf(needle);
  if(first<0||source.indexOf(needle,first+needle.length)!==-1)throw Error('V47 logout hook changed: '+needle);
  source=source.slice(0,first)+replace+source.slice(first+needle.length);
 }
 once(" if(dialog==='workspace-menu')x='<h2>Account</h2>'+btn('go:activities','Your Activities')+", 
      " if(dialog==='workspace-menu')x='<h2>Account</h2>'+btn('go:activities','Your Activities')+btn('v47-signout','<span data-no-i18n>Đăng xuất</span>','ghost',v47LogoutPending)+");
 const hook=" if(v47EventBridge?.claimClick(e,a,v,b))return;";
 once(hook,` if(a==='v47-signout'&&dialog==='workspace-menu'){e.preventDefault();void v47SignOut(b);return;}
 if(a==='workspace-controls'){dialog='workspace-menu';modal();return;}
`+hook);
 once(" if(a==='workspace-controls'){dialog='workspace-menu';render();return;}\n","");
 once('function renderModal(){',String.raw`let v47LogoutPending=false;
async function v47SignOut(button){
 if(v47LogoutPending)return;
 v47LogoutPending=true;button.disabled=true;
 try{
  const response=await fetch('/api/logout',{method:'POST',credentials:'same-origin',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout?.(8000)});
  const data=await response.json().catch(()=>null);
  if(!response.ok||data?.ok!==true)throw Error('Logout not confirmed.');
 }catch{
  v47LogoutPending=false;
  (document.querySelector('#dialog button[data-a="v47-signout"]')??button).disabled=false;
  toast('Chưa đăng xuất được. Vui lòng thử lại.');
  return;
 }
 // Notify another already-open v47 tab without storing any identity or token.
 try{localStorage.setItem('hustly:v47-session-change',Date.now()+'-'+Math.random());}catch{}
 // Replace the current entry so Back does not immediately reopen this view.
 location.replace('/login');
}
function renderModal(){`);
 return source;
}
