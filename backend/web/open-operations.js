(function(){
 const sync=()=>{
  if(document.querySelector('#real-competitions-link'))return;
  const anchor=document.querySelector('#header');
  if(!anchor)return;
  const a=document.createElement('a');a.id='real-competitions-link';a.href='/operations/';a.className='btn';a.textContent='Cuộc thi dùng chung';
  a.style.cssText='position:fixed;right:12px;bottom:12px;z-index:20;background:var(--surface,#fff);box-shadow:0 2px 10px #1113';
  document.body.append(a);
 };
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();
