/* Native equivalents for the saved v47 Home quick-view and reusable filters. */
(() => {
 'use strict';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const uuid=/^[0-9a-f-]{36}$/;
 function read(search,facets){
  const p=new URLSearchParams(search),selection=new Map();
  for(const [key,group] of Object.entries(facets)){
   const valid=p.getAll(key).filter(x=>group.choices.includes(x));
   if(valid.length)selection.set(key,new Set(valid));
  }
  return {query:(p.get('q')??'').trim().slice(0,160),page:Math.min(100,Math.max(1,Number.parseInt(p.get('page'),10)||1)),selection};
 }
 function url({query,page,selection}){
  const p=new URLSearchParams();if(query)p.set('q',query.trim().slice(0,160));if(page>1)p.set('page',String(page));
  for(const [key,set] of selection)for(const v of set)p.append(key,v);
  const q=p.toString();return '/'+(q?'?'+q:'');
 }
 function share(btn,value,dialog){
  btn.addEventListener('click',async()=>{
   const input=dialog.querySelector('[data-quick-url]'),status=dialog.querySelector('[data-quick-status]');
   try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(value);input.hidden=true;status.textContent='Đã sao chép liên kết.';}
   catch{input.hidden=false;input.value=value;input.focus();input.select();status.textContent='Sao chép đường dẫn trong ô này.';}
  });
 }
 const date=t=>typeof t==='number'&&Number.isFinite(t)?new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'Chưa công bố';
 function preview(c,origin=location.origin,now=Date.now()){
  if(!uuid.test(String(c.id)))return '';
  const state=c.visibility==='closed'||c.submission_close<=now?'Đã kết thúc':Number(c.registration_open)>now?'Sắp diễn ra':c.registration_close>now?'Đang mở':'Đang diễn ra';
  const href='/competitions/'+c.id,swatch=Number.parseInt(c.id.slice(0,2),16)%6||0,initials=String(c.title).trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  const meta=[c.competition_type,c.category,c.audience].filter(Boolean).map(x=>'<span class="badge">'+esc(x)+'</span>').join('');
  return '<div class="modal live-quick-content"><div class="quick-head"><span class="home-deadline '+(state==='Đang mở'?'is-open':'')+'"><i aria-hidden="true"></i>'+state+'</span><span class="quick-toolbar"><button type="button" class="btn icon-only copy-quick" aria-label="Sao chép liên kết" data-copy-quick>↗</button><button type="button" class="btn icon-only close-quick" aria-label="Đóng xem nhanh" data-close-quick autofocus>×</button></span></div><input type="text" readonly hidden data-quick-url aria-label="Đường dẫn cuộc thi"><p class="muted small" role="status" data-quick-status></p><span class="home-art art-'+swatch+' quick-art" aria-hidden="true"><span>'+esc(initials)+'</span></span><h2 class="quick-title" id="quick-live-title"><a class="navlink" href="'+href+'">'+esc(c.title)+' ↗</a></h2><p class="quick-host muted">Tổ chức bởi <b>'+esc(c.organization)+'</b></p><div class="quick-facts">'+(state==='Sắp diễn ra'?'<div><strong>Mở đăng ký</strong><small>'+esc(date(c.registration_open))+'</small></div>':'')+'<div><strong>Hạn đăng ký</strong><small>'+esc(date(c.registration_close))+'</small></div><div><strong>Hạn nộp bài</strong><small>'+esc(date(c.submission_close))+'</small></div></div><div class="home-tags">'+meta+'</div><section class="event-section"><h2>Giới thiệu cuộc thi</h2><p class="live-description">'+esc(c.description)+'</p></section><div class="row quick-cta"><a class="btn '+(state==='Đang mở'?'ghost':'primary')+'" href="'+href+'">Xem cuộc thi</a>'+(state==='Đang mở'?'<a class="btn primary" href="'+href+'#ev-workflow">Đăng ký</a>':'')+'</div></div>';
 }
 function openQuick(c,trigger){
  if(!uuid.test(String(c.id))||typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function')return false;
  const d=document.createElement('dialog');d.className='quick-back live-quick-dialog';d.setAttribute('aria-labelledby','quick-live-title');d.innerHTML=preview(c);
  const close=()=>{if(d.open)d.close();};
  d.querySelector('[data-close-quick]').addEventListener('click',close);
  d.addEventListener('click',e=>{if(e.target===d)close();});
  d.addEventListener('close',()=>{d.remove();trigger?.focus();},{once:true});
  share(d.querySelector('[data-copy-quick]'),new URL('/competitions/'+c.id,location.origin).href,d);
  document.body.append(d);d.showModal();return true;
 }
 globalThis.HustlyDiscoveryView={read,url,preview,openQuick};
})();
