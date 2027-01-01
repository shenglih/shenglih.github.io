(() => {
 const list=document.querySelector('.trip-menu')
 if(!list)return
 const path=new URLSearchParams(location.search).get('country')
 if(path){
  const a=[...list.querySelectorAll('a')].find(a=>a.pathname===location.pathname.replace(/[^/]*$/,path+'.html'))
  if(a){list.querySelector('[aria-current]')?.removeAttribute('aria-current');a.setAttribute('aria-current','location')}
 }
 document.addEventListener('click',e=>{if(!list.contains(e.target))list.open=false})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&list.open){list.open=false;list.querySelector('summary').focus()}})
 window.addEventListener('pageshow',()=>{list.open=false})
})()
