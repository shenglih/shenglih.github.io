'use strict';
const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘']/g,'').replace(/ß/g,'ss')
const rows=all('.item').map(el=>[el,norm(el.textContent+' '+el.dataset.terms)])
const query=one('#find'),place=one('#estate'),cat=one('#cat')
function refresh(){
 const words=norm(query.value).trim().split(/\s+/)
 let n=0
 for(const [el,s] of rows){
  el.hidden=!!((place.value&&!el.dataset.place.split(' ').includes(place.value))||(cat?.value&&!el.dataset.cat.includes(cat.value))||!words.every(w=>s.includes(w)))
  if(!el.hidden)n++
 }
 for(const a of all('.album'))a.hidden=!a.querySelector('.item:not([hidden])')
 if(one('#records'))one('#records').hidden=n!==rows.length
 one('#count').textContent=n+' of '+rows.length
 one('#noHits').hidden=n>0
}
function reset(){
 query.value=place.value=''
 if(cat)cat.value=''
 refresh()
}
if(query){
 one('.filter').hidden=false
 query.oninput=refresh
 place.onchange=refresh
 if(cat)cat.onchange=refresh
 one('#clear').onclick=()=>{reset();query.focus()}
 refresh()
}
function reveal(){
 const el=document.getElementById(location.hash.slice(1))
 if(!el)return
 if(query&&el.closest('[hidden]'))reset()
 el.scrollIntoView()
}
addEventListener('hashchange',reveal)
if(location.hash)requestAnimationFrame(reveal)
const dialog=one('dialog'),viewport=one('dialog section'),pic=one('dialog img')
let shots=[],idx=0
function show(n){
 idx=(n+shots.length)%shots.length
 const which=shots[idx]
 pic.src=which.href
 pic.alt=which.dataset.label
 one('dialog p').textContent=(idx+1)+' / '+shots.length+'  ·  '+which.dataset.label
 viewport.classList.remove('big')
 one('#scale').textContent='Zoom'
 viewport.scrollTo(0,0)
 if(!dialog.open)dialog.showModal()
}
for(const a of all('[data-view]'))a.onclick=ev=>{
 if(!dialog.showModal||ev.metaKey||ev.ctrlKey||ev.shiftKey)return
 ev.preventDefault()
 shots=all('[data-view]').filter(b=>a.dataset.view===b.dataset.view&&!b.closest('[hidden]'))
 show(shots.indexOf(a))
}
one('#close').onclick=()=>dialog.close()
one('#next').onclick=()=>show(idx+1)
one('#back').onclick=()=>show(idx-1)
one('#scale').onclick=pic.onclick=ev=>{
 const r=pic.getBoundingClientRect(),x=ev.target===pic?(ev.clientX-r.x)/r.width:0.5,y=ev.target===pic?(ev.clientY-r.y)/r.height:0.5
 const big=viewport.classList.toggle('big')
 one('#scale').textContent=big?'Fit':'Zoom'
 if(big)viewport.scrollTo(x*pic.clientWidth-viewport.clientWidth/2,y*pic.clientHeight-viewport.clientHeight/2)
}
dialog.onkeydown=e=>{if(e.key==='ArrowRight')show(idx+1);if(e.key==='ArrowLeft')show(idx-1)}
