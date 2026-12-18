(() => {
 const header=document.getElementById('header');
 if(!header)return;
 let account=null;
 const labels=()=>document.documentElement.lang.startsWith('en')
  ? {login:'Sign in',live:'Live competitions',account:'hackHustly account'}
  : {login:'Đăng nhập',live:'Cuộc thi dùng chung',account:'Tài khoản hackHustly'};
 function render() {
  const actions=header.querySelector('.head-actions');
  if(!actions)return;
  let group=actions.querySelector('#live-account-controls');
  if(!group){
   group=document.createElement('div');group.id='live-account-controls';group.className='row live-account-controls';
   const live=document.createElement('a');live.className='btn live-competition-nav';live.href='/operations/';live.dataset.kind='live';
   const auth=document.createElement('a');auth.className='btn primary live-auth-nav';auth.dataset.kind='auth';
   group.append(live,auth);actions.append(group);
  }
  const live=group.querySelector('[data-kind=live]'),auth=group.querySelector('[data-kind=auth]'),copy=labels();
  const label=account||copy.login;
  if(live.textContent!==copy.live)live.textContent=copy.live;
  if(auth.textContent!==label)auth.textContent=label;
  auth.href=account?'/operations/?view=mine':'/operations/?view=login';
  auth.setAttribute('aria-label',copy.account+': '+label);
 }
 const observer=new MutationObserver(render);
 observer.observe(header,{childList:true,subtree:true});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const load=()=>fetch('/api/me',{credentials:'same-origin',cache:'no-store'}).then(res=>res.ok?res.json():null).then(res=>{
  account=typeof res?.handle==='string'?res.handle:null;render();
 }).catch(()=>{});
 render();load();
 addEventListener('pageshow',event=>{if(event.persisted)load();});
})();
