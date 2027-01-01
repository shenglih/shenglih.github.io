'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const main=$('main'),reader=$('#reader')
const encode=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'')
const fmt=(d,long=false)=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:long?'long':'short',year:'numeric'})
const visitDate=(r,long=false)=>(r.postedOnly?'Posted ':'')+fmt(r.date,long)
const uniq=a=>Array.from(new Set(a)).sort()
const postedDate=r=>r.postedOnly?'<p class="datehint">The visit date is unknown. This entry is sorted by the date I shared the photos. The August 2022 dinner has its own photographs.</p>':''
let album=[],changes={},cur,all,visits,results,mode='journal',previous='journal',frame=0,index=0,filter={},scrollPos=0,timer
function update(){
 all=visits=journal.map(r=>r.highlights?{...r,photos:[...r.photos.filter(isStory),...r.photos.filter(k=>!isStory(k))]}:r)
}
const place=r=>encode(r.city)+' · '+encode(r.country)
const pic=(id,lazy=true)=>'<img '+(lazy?'loading="lazy" ':'')+'src="https://shenglihu-journals.dottie-ragamuffin.chatgpt.site/media/dining/images/'+id+'.jpg" alt="'+encode(captions[id])+'">'
const route=r=>'#meal/'+r.id
const backto=()=>({journal:'Journal',index:'All visits',review:'Review',hidden:'Set aside'})[previous]
const isStory=k=>k.startsWith('ig')
const features=['calandre514','uvd0','piazza341','gp56-15','bocuse198','sig336']
function feature(dir=0){
 const opts=features.map(k=>visits.find(r=>r.photos.includes(k))).filter(Boolean)
 if(!opts.length){$('.feature').innerHTML='';return}
 frame=(frame+dir+opts.length)%opts.length
 const r=opts[frame],k=features.find(k=>r.photos.includes(k))
 $('.feature').innerHTML='<a href="'+route(r)+'">'+pic(k,false)+'</a><figcaption><a href="'+route(r)+'"><b>'+encode(r.name)+' ↗</b> &nbsp; '+encode(r.city)+', '+r.date.slice(0,4)+'</a><div class="buttons"><button aria-label="Previous feature" data-step="-1">←</button><span>'+('0'+(frame+1)).slice(-2)+' / '+('0'+opts.length).slice(-2)+'</span><button aria-label="Next feature" data-step="1">→</button></div></figcaption>'
 if(dir)$('[data-step="'+dir+'"]').focus({preventScroll:true})
}
const metric=(n,t,dest='index')=>t==='Photographs'?'<button data-action="photos"><strong>'+n+'</strong><small>'+t+'</small></button>':'<a href="#'+dest+'"><strong>'+n+'</strong><small>'+t+'</small></a>'
function hero(){
 const years=uniq(visits.map(r=>r.date.slice(0,4)))
 return '<section class="hero"><div class="lead"><div class="label">Table notes &nbsp; / &nbsp; '+years[0]+'–'+years.at(-1)+'</div><h1>Fine <i>Dining</i></h1><p>From saffron risotto in Rubano to a single strawberry in Kyoto, these are my notes and photographs from the table.</p><div class="numbers">'+metric(visits.length,'Visits')+metric(uniq(visits.map(r=>r.name)).length,'Restaurants')+metric(uniq(visits.map(r=>r.country)).length,'Countries')+metric(visits.reduce((n,r)=>n+r.photos.length,0),'Photographs','journal')+'</div></div><figure class="feature"></figure></section>'
}
function intro(title,sub){return '<section class="intro"><div class="label">Fine dining &nbsp; / &nbsp; Dining journal</div><h1>'+title+'</h1><p>'+sub+'</p></section>'}
function select(id,title,choices){
 return '<select id="'+id+'" aria-label="'+(id==='sort'?'Sort visits':title)+'"><option value="">'+title+'</option>'+choices.map(t=>'<option '+(filter[id]===t?'selected':'')+'>'+encode(t)+'</option>').join('')+'</select>'
}
function collection(){
 const stories=mode==='journal',indexMode=mode==='index'
 const pool=stories||indexMode?visits:all.filter(r=>r.status===mode)
 const header=stories?hero():intro('All <i>visits</i>','The journal brings together tasting menus, omakase and wine-country lunches. A date marked “Posted” is the date I shared the photos. The meal itself is undated. I reconstructed the entries from photographs, notebooks and correspondence. Some visits have only a receipt or a message sent after the meal.')
 main.innerHTML=header+'<section class="controls" aria-label="Filter entries"><label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/></svg><input aria-label="Search entries" id="q" type="search" value="'+encode(filter.q)+'" placeholder="Search restaurants, cities, dishes or wines…"></label>'+
 (stories?select('kind','All entries',['Recovered visits','New photographs','With captions','With photos','With notebook','With personal notes']):'')+select('country','All countries',uniq(pool.map(r=>r.country)))+select('year','All years',uniq(pool.map(r=>r.date.slice(0,4))).reverse())+select('sort',stories||indexMode?'Stars · newest first':'Newest first',stories||indexMode?['Stars · oldest first','Newest first','Oldest first','Restaurant A–Z',...(stories?['Featured first']:[])]:['Oldest first','Restaurant A–Z'])+'</section><div class="row"><span id="total" role="status"></span>'+(stories||indexMode?'<div id="ny" class="shortcuts"><a href="#recovered">Recovered visits ↗</a><a href="#new">New photographs ↗</a><a href="#highlights">photo Highlights ↗</a><a href="#notes">New York notes ↗</a></div>':'')+'<button id="clear" class="textlink">Clear filters</button></div><div id="results"></div><div class="footnote"></div>'
 if(stories)feature()
 const show=()=>{
  for(const id of ['q','country','year','sort',...(stories?['kind']:[])])filter[id]=$('#'+id).value
  const terms=norm(filter.q).trim().split(/\s+/)
  results=pool.filter(r=>{const hay=norm([r.name,r.city,r.country,r.date,visitDate(r,true),r.title,r.sub,r.service,r.story,r.note,r.background,r.quote?.[1],r.closing,r.searchNotes,...(r.pages||[]).flat(),...r.photos.map(k=>captions[k])].join(' '));return (!filter.kind||(filter.kind==='Recovered visits'?r.recovered:filter.kind==='New photographs'?r.newPhotos?.length:filter.kind==='With captions'?(r.highlights||r.textCaption):filter.kind==='With photos'?r.photos.length:filter.kind==='With notebook'?r.pages?.length:r.note))&&(!filter.country||r.country===filter.country)&&r.date.startsWith(filter.year)&&terms.every(t=>hay.includes(t))})
  if((stories||indexMode)&&(!filter.sort||filter.sort==='Stars · oldest first'))results.sort(byMichelin(!!filter.sort));else if(filter.sort==='Restaurant A–Z')results.sort((a,b)=>a.name.localeCompare(b.name))
  else if(filter.sort!=='Featured first')results.sort((a,b)=>(filter.sort==='Oldest first'?1:-1)*a.date.localeCompare(b.date))
  const total=results.length
  $('#total').textContent=total+' '+(stories?'journal entr'+(total===1?'y':'ies'):indexMode?'visit'+(total===1?'':'s'):'booking'+(total===1?'':'s'))+' · '+uniq(results.map(r=>r.country)).length+' '+(uniq(results.map(r=>r.country)).length===1?'country':'countries')+((stories||indexMode)&&results.some(peakStars)?' · Stars show peak Michelin ratings':'')
  $('#clear').hidden=!Object.values(filter).some(Boolean);if($('#ny'))$('#ny').hidden=!$('#clear').hidden
  const box=$('#results');box.className=stories&&total?'cards':''
  box.innerHTML=results.map(r=>stories?'<a class="card" href="'+route(r)+'"><span class="frame">'+(r.cover?pic(r.cover==='calandre514'?'calandre512':r.cover):'<span class="paper"><span class="tag">'+encode(r.service)+'</span><span class="blurb">'+encode(r.title||r.note||r.story||r.name)+'</span><span>◆</span></span>')+'</span><div class="tag"><span>'+place(r)+'</span><time>'+visitDate(r)+'</time></div><h3>'+encode(r.name)+starMark(r)+' <span>↗</span></h3><p>'+encode(r.cover?r.title:r.source)+(r.newPhotos?.length?'<small class="fresh">+'+r.newPhotos.length+' new photo'+(r.newPhotos.length===1?'':'s')+'</small>':'')+'</p></a>':
   '<a class="entry" href="'+route(r)+'"><small>'+visitDate(r)+'</small><strong>'+encode(r.name)+starMark(r)+'</strong><span class="by">'+place(r)+'</span><span class="by">'+(r.status==='review'?(r.source==='Cancellation email'?'Cancelled':'Review'):r.status==='hidden'?'Restore':r.photos.length?r.photos.length+' photo'+(r.photos.length===1?'':'s'):r.note?'My note':encode(r.service))+' ↗</span></a>').join('')||'<div class="empty"><h2>'+(pool.length?'No matches':'No entries here')+'</h2><p>'+(pool.length?'Try a different dish, place or year.':'<a class="textlink" href="#journal">Back to the journal</a>')+'</p></div>'
  $('.footnote').innerHTML=stories?'<span class="hint">Browse the visit index</span><a class="textlink" href="#index">All '+visits.length+' visits →</a>':'<a class="textlink" href="#journal">← Illustrated journal</a>'
 }
 $('#q').oninput=show;$$('select').forEach(s=>s.onchange=show);$('#clear').onclick=()=>{$$('.controls select,.controls input').forEach(i=>i.value='');show();$('#q').focus()};show()
}
function notebook(r){
 if(!r.pages)return ''
 return '<section class="book"><h2>From the <i>notebook</i></h2><p class="hint">Brackets mark uncertain readings and descriptions of drawings.</p>'+r.pages.map(([key,n,title,body],i)=>'<details><summary><span class="tag">Page '+n+'</span><span>'+encode(title)+'</span></summary><div><div class="transcript">'+encode(body)+'</div></div></details>').join('')+'</section>'
}
function notes(){
 main.innerHTML='<div class="jump"><a class="back" href="#journal">← Journal</a><span>April 2022 · August 2023</span></div><section class="intro"><div class="label">From my correspondence</div><h1>New York <i>notes</i></h1><p>When friends asked where to eat in New York, I wrote them a list. These are the opinions and recommendations I sent at the time. The dates belong to the letters. Only meals I can place appear in the visit count.</p></section><section class="letters">'+nyNotes.map(([name,line])=>{
 const matching=visits.filter(r=>r.name===name).sort((a,b)=>a.date.localeCompare(b.date))
 return '<article><h2>'+encode(name)+'</h2><p>'+encode(line)+'</p><div class="tool">'+matching.map(r=>'<a class="textlink" href="'+route(r)+'">'+visitDate(r)+'</a>').join('')+'</div></article>'
 }).join('')+'</section>'
}
function originalCaption(r){
 if(r.textCaption)return '<blockquote>“'+encode(r.textCaption[0])+'”<small>Original caption · '+fmt(r.textCaption[1])+'</small></blockquote>';if(!r.quote)return ''
 const [k,text]=r.quote, block=r.highlights.find(b=>b.items.includes(k))
 return '<blockquote><button data-photo="'+r.photos.indexOf(k)+'"><span>“'+encode(text)+'”</span><small>Original caption · '+fmt(block.posted)+' ↗</small></button></blockquote>'
}
function photoGroups(r,imageButton){
 const stills=r.photos.filter(k=>!isStory(k))
 const gallery=keys=>keys.map(k=>'<figure>'+imageButton(k,r.photos.indexOf(k))+'<figcaption>'+encode(captions[k])+'</figcaption></figure>').join('')
 const regular=stills.length?'<h2 id="table-pictures" tabindex="-1">At the <i>table</i></h2><div class="gallery">'+gallery(stills)+'</div>':''
 if(!r.highlights)return regular
 const groups={}
 for(const b of r.highlights)(groups[b.posted]??=[]).push(...b.items)
 const title='<h2>My <i>captions</i></h2>'
 const items=Object.entries(groups).map(([d,keys])=>'<section class="reel"><div class="tag">Posted '+fmt(d,true)+' &nbsp; / &nbsp; '+keys.length+(keys.length===1?' frame':' frames')+'</div><div class="gallery vertical">'+gallery(keys)+'</div></section>').join('')
 return '<section class="storyphotos">'+title+items+(r.closing?'<blockquote>“'+encode(r.closing)+'”<small>Closing caption · '+fmt(r.highlights.at(-1).posted)+'</small></blockquote>':'')+'</section>'+regular
}
function photoJump(r){
  if(!r.newPhotos?.length)return ''
  const n=r.newPhotos.length
  return '<button class="textlink photojump" data-action="table">'+n+' new photograph'+(n===1?'':'s')+' ↓</button>'
}
function contextNote(r){
 if(!r.background||!r.reference)return ''
 const host=r.reference.split('/')[2].replace(/^www[.]/,'')
 return '<aside class="restaurant"><div class="label">About the restaurant</div><p>'+encode(r.background)+'</p><a class="textlink" rel="noopener noreferrer" target="_blank" href="'+encode(r.reference)+'">'+encode(host)+' ↗</a></aside>'
}
function detail(r){
 cur=r
 const pending=false
 const title='<div class="label">'+visitDate(r,true)+(r.service?' &nbsp; / &nbsp; '+encode(r.service):'')+'</div><h1>'+encode(r.name)+'</h1><div>'+place(r)+'</div>'+starMark(r,true)+(r.sub?'<p class="sub">'+encode(r.sub)+'</p>':'')
 const imageButton=(k,i)=>'<button class="image" data-photo="'+i+'" aria-label="Enlarge '+encode(captions[k])+'">'+pic(k)+'</button>'
 const notes='<div class="story">'+photoJump(r)+postedDate(r)+(r.title?'<h2>'+encode(r.title)+'</h2>':'')+(r.story? r.story.split('¶').map(p=>'<p>'+encode(p)+'</p>').join(''):'')+(r.note?'<div class="note"><span class="tag">My notes</span>'+encode(r.note)+'</div>':'')+originalCaption(r)+contextNote(r)+'</div>'
 const seq=results?.some(v=>v.id===r.id)?results:pending?all.filter(v=>v.status===r.status):visits.slice().sort(byMichelin())
 const pos=seq.findIndex(v=>v.id===r.id)
 const link=(v,prev)=>v?'<a href="'+route(v)+'">'+(prev?'← ':'')+encode(v.name)+(prev?'':' →')+'</a>':'<span></span>'
 const related=visits.filter(t=>t.name===r.name&&t.id!==r.id).sort((a,b)=>a.date.localeCompare(b.date))
 main.innerHTML='<div class="jump"><a class="back" href="#'+previous+'">← '+backto()+'</a><span>'+(r.photos.length?r.photos.length+' photograph'+(r.photos.length===1?'':'s'):'Visit record')+'</span></div>'+
 (r.cover?'<article class="detail"><div>'+title+'</div>'+imageButton(r.cover,r.photos.indexOf(r.cover))+'</article>'+notes+photoGroups(r,imageButton):'<article class="short">'+title+notes+'</article>')+
 notebook(r)+(r.city==='New York'&&!pending?'<div class="tool"><a class="textlink" href="#notes">From my New York dining notes ↗</a></div>':'')+(related.length?'<div class="tool"><span class="tag">Other visits</span>'+related.map(t=>'<a class="textlink" href="'+route(t)+'">'+fmt(t.date)+'</a>').join('')+'</div>':'')+
 '<div class="pager">'+link(seq[pos-1],true)+link(seq[pos+1],false)+'</div>'
}
function zoom(i){
 const n=album.length;index=(i+n)%n;const k=album[index]
 $('#reader img').classList.remove('large')
 $('#reader img').src='https://shenglihu-journals.dottie-ragamuffin.chatgpt.site/media/dining/images/'+k+'.jpg';$('#reader img').alt=captions[k]
 $('#reader figcaption').textContent=(index+1)+' / '+n+'   ·   '+captions[k]
 $$('.viewer .prev,.viewer .next').forEach(b=>b.hidden=n===1)
 if(!reader.open)reader.showModal();reader.scrollTop=0
}
$('#reader img').onclick=e=>{e.target.classList.toggle('large');$('#reader').scrollTop=0}
$('#reader .x').onclick=()=>reader.close();$('.prev').onclick=()=>zoom(index-1);$('.next').onclick=()=>zoom(index+1)
reader.onkeydown=e=>{if(e.key==='ArrowLeft')zoom(index-1);if(e.key==='ArrowRight')zoom(index+1)}
let startX;reader.ontouchstart=e=>startX=e.touches[0].clientX;reader.ontouchend=e=>{if($('#reader img').classList.contains('large'))return;const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>60)zoom(index-Math.sign(dx))}
main.onclick=e=>{
 const a=e.target.closest('button');if(!a)return
 if(a.dataset.step)feature(Number(a.dataset.step))
 if(a.dataset.photo!==undefined){album=cur.photos;zoom(Number(a.dataset.photo))}
 const what=a.dataset.action
 if(what==='table'){const title=$('#table-pictures');if(title){title.focus({preventScroll:true});title.scrollIntoView()}}
 if(what==='photos'){$('#clear').click();$('#kind').value='With photos';$('#kind').onchange();$('.controls').scrollIntoView()}
}
function render(){
 reader.close();update()
 const [key,id]=location.hash.slice(1).split('/')
 const match=key==='meal'&&all.find(r=>r.id===id)
 let y=0
 if(key==='notes'){cur=null;previous='journal';results=null;notes()}else if(match){
  if(!cur){scrollPos=scrollY;if(!results&&!match.custom)previous=match.status==='review'?'review':match.status==='hidden'?'hidden':match.photos.length?'journal':'index';else if(!match.custom)previous=mode}
  detail(match)
 }else{
  const next=key==='index'?'index':'journal'
  if(cur&&next===previous)y=scrollPos
  if(mode!==next||key==='journal'&&!cur)filter={}
  if(key==='recovered'){filter={kind:'Recovered visits'}}
  if(key==='new'){filter={kind:'New photographs'}}
  if(key==='highlights'){filter={kind:'With captions'};frame=1}
  mode=next;previous=next;cur=null;collection()
 }
 $$('nav a').forEach(a=>{if(a.hash==='#'+(previous==='hidden'?'review':previous))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 document.title=(cur?cur.name+' · ':key==='notes'?'New York notes · ':'')+'Fine Dining · Shengli Hu'
 main.focus({preventScroll:true});window.scrollTo(0,y);if((key==='highlights'||key==='recovered'||key==='new')&&!y)$('.controls').scrollIntoView()
}
if(location.protocol==='file:')$('#wine').hidden=true
main.addEventListener('load',e=>{
 const img=e.target
 if(img.matches('.detail .image img')&&img.naturalWidth<420)img.parentElement.classList.add('small')
},true)
history.scrollRestoration='manual';window.onhashchange=render;render()
