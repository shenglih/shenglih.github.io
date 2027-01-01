'use strict';
const $ = id => document.getElementById(id);
const page=$('page'),light=$('light'),filters=['q','year','place','type','status'];
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘]/g,"'").replace(/ø/g,'o').replace(/ł/g,'l');
const date=(x,full=true)=>new Date(x.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:full?'long':'short',year:full?'numeric':undefined});
const options=(arr,val='')=>arr.map(x=>'<option '+(x===val?'selected':'')+'>'+esc(x)+'</option>').join('');
const unique=a=>[...new Set(a)].sort();
let edits={},saved=true;
const data=()=>archive;
const get=id=>data().find(x=>x.id===id);
const documented=x=>['Documented','Attended'].includes(x.state);
const label=x=>x.state;
const photoURL=p=>'https://shenglihu-journals.dottie-ragamuffin.chatgpt.site/media/concerts/images/'+p;
const photos=x=>x.photos.map(p=>({x,p}));
const views={
 journal:['','All performances',''],
 index:['Performance index','All performances',''],
 encores:['After the applause','Encores','Reports from the listed date come first. The second list collects leads from the same concert series when the exact night is uncertain.'],
 photos:['The album','Photographs','From the audience, from the side of the stage and from behind the orchestra. Select a photograph to open the full album.'],
 notes:['Listening notes','What was the encore?','Questions from the hall, notes from the days before and after, and a few answers that turned up later.'],
 europe:['November 2025','A week in Central Europe','A week after the Esmé Quartet’s Schubert series in San Francisco, Schubert turns up again in Leipzig. The itinerary continues through Prague and Vienna to the Liszt Academy in Budapest. Confirmed visits are shown here.'],
 seats:['San Francisco','From the choir seats','At Davies the view changed when I moved behind the orchestra. The conductor faced me, and beyond the stands I could see the seats I used to sit in.']
};
const catalogViews=['composers','works','performers'];
const inIndex=()=>catalogViews.includes(mode);
const isLive=x=>documented(x)&&x.kind!=='Cinema';
const titleCase=s=>s[0].toUpperCase()+s.slice(1);
for(const key of catalogViews)views[key]=['Listening index',titleCase(key),'Each confirmed concert counts once, even when several works by the same composer were played. Open a row for dates, halls and programs. Screenings, advertised selections and unconfirmed dates are listed separately.'];
const aliases=new Map();
for(const x of archive)for(const [c] of [...x.music,...x.extraMusic])for(const name of c.split(' & ')){
 const last=norm(name.split(' ').at(-1));
 if(!aliases.has(last))aliases.set(last,name);
 else if(aliases.get(last)!==name)aliases.set(last,null);
}
function parseWorks(text){
 return lines(text).flatMap(line=>{
  const match=line.match(/^(.+?)\s+[—–-]\s+(.+)$/);
  if(!match)return [];
  let [,name,title]=match;
  name=aliases.get(norm(name))||name;
  return [[name,title]]
 })
}
function collected(x){
 const base=originalById.get(x.id);
 const revised=!base||x.program!==base.program;
 const music=revised?parseWorks(x.program):x.music;
 const extras=updatedEncore(x)?parseWorks(x.encore):x.extraMusic||[];
 const players=base&&x.credits===base.credits?x.players:lines(x.credits||x.artist).flatMap(s=>s.split(',')[0].split(/ · | and /)).filter(Boolean);
 const composers=revised?[]:x.composers||[];
 const performers=players.map(p=>[p,'',false]);
 if(!updatedEncore(x))for(const p of x.extraPlayers||[])performers.push([p,'',true]);
 const works=[],people=composers.map(c=>[c,'',false]);
 if(!updatedEncore(x))for(const c of x.extraComposers||[])people.push([c,'Selection unidentified',true]);
 for(const [items,extra] of [[music,false],[extras,true]])for(const [c,t] of items){
  works.push([t,c,extra]);
  for(const n of c.split(' & '))people.push([n,t,extra])
 }
 return {composers:people,works,performers}
}
function catalogue(items,key){
 const groups=new Map();
 for(const x of items){
  const preview=key!=='performers'&&x.preview&&x.program===originalById.get(x.id)?.program;
  for(const [name,other,extra] of collected(x)[key]){
   const sub=key==='works'?other:'';
   const id=norm(name+'|'+sub).trim();
   if(!groups.has(id))groups.set(id,{name,sub,dates:new Map()});
   const g=groups.get(id);
   if(!g.dates.has(x.id))g.dates.set(x.id,{x,titles:new Set(),extra:true,preview:preview&&!extra&&(key==='works'||!x.composers?.includes(name))});
   const dateRow=g.dates.get(x.id);
   if(!extra)dateRow.extra=false;
   if(key==='composers'&&other)dateRow.titles.add((extra?'Encore · ':'')+other)
  }
 }
 return [...groups.values()].map(({name,sub,dates})=>{
  const entries=[...dates.values()].sort((a,b)=>a.x.date.localeCompare(b.x.date));
  const live=entries.filter(r=>isLive(r.x)&&!r.preview),screen=entries.filter(r=>documented(r.x)&&!isLive(r.x)).length;
  const preview=entries.filter(r=>isLive(r.x)&&r.preview).length;
  const review=entries.length-live.length-screen-preview;
  const cities=unique(live.map(r=>r.x.city));
  return {name,sub,entries,n:live.length,screen,review,preview,cities}
 })
}
function indexRow(g,opened){
 const extras=[g.screen&&g.screen+' on screen',g.review&&g.review+' to review',g.preview&&g.preview+' advertised'].filter(Boolean).join(' · ');
 return '<details class="roll"'+(opened?' open':'')+'><summary><span><b>'+esc(g.name)+'</b>'+(g.sub?'<small>'+esc(g.sub)+'</small>':'')+'</span><span class="times">'+g.n+' live</span><span class="towns">'+esc(g.cities.join(' · '))+(extras?'<small>'+extras+'</small>':'')+'</span><span class="toggle" aria-hidden="true"></span></summary>'+
 g.entries.map(({x,titles,extra,preview})=>'<button class="appearance" data-entry="'+x.id+'"><span>'+date(x)+'<small>'+(!documented(x)?'To review':preview?'Advertised only':isLive(x)?'Live':'On screen')+(extra?' · Encore':'')+'</small></span><span>'+esc(x.venue)+'<small>'+esc(x.city+', '+x.country)+'</small></span><span>'+esc(x.title)+'<small>'+esc([...titles].join(' · ')||x.artist)+'</small></span><span aria-hidden="true">↗</span></button>').join('')+'</details>';
}
function renderCatalogue(){
 const simplify=s=>norm(s).replace(/(bwv|op|d|k|h)\.?\s*(?=\d)/g,'$1');
 const words=simplify($('q').value).trim().split(/\s+/);
 const groups=catalogue(list,mode).filter(g=>{
  const hay=simplify([g.name,g.sub,...g.entries.map(({x})=>[x.venue,x.city,x.country,x.date].join(' '))].join(' '));
  return ($('status').value!=='Live only'||g.n)&&words.every(w=>hay.includes(w))
 });
 const alphabet=g=>mode==='composers'?g.name.split(' ').at(-1)+' '+g.name:g.name;
 groups.sort((a,b)=>(recent?b.n-a.n:0)||alphabet(a).localeCompare(alphabet(b),'en',{sensitivity:'base'})||a.sub.localeCompare(b.sub));
 const total=new Set(groups.flatMap(g=>g.entries.filter(r=>isLive(r.x)&&!r.preview).map(r=>r.x.id))).size;
 $('counter').textContent=groups.length+' '+(groups.length===1?mode.slice(0,-1):mode)+' · '+groups.filter(g=>g.n).length+' heard live · '+count(total,'concert');
 $('results').innerHTML=groups.length?groups.map(g=>indexRow(g,groups.length===1)).join(''):'<div class="empty"><h3>No matches in this index</h3><button data-action="emptyIndex" class="link">Clear filters</button></div>';
}
function indexLinks(x){
 const data=collected(x),links=[];
 for(const k of ['composers','performers']){
  const lookup=new Map(catalogue(available(),k).map(g=>[g.name,g.n]));
  const uniqueNames=[...new Set(data[k].map(row=>row[0]))];
  for(const name of uniqueNames.slice(0,3)){
   const n=lookup.get(name);
   if(n>1)links.push('<a href="#'+k+'/'+encodeURIComponent(name)+'">'+esc(name)+' · '+n+' live ↗</a>')
  }
 }
 return links.length?'<section class="cross"><h3 class="tag">Elsewhere in the journal</h3>'+links.join('')+'</section>':''
}
function available(){return data().filter(x=>x.state!=='Missed')}

const themes=[['seats','2026-04-19',1],['europe','2025-11-28',0],['notes','2025-10-04',1]];
const slides=[['2025-10-02',0],['2026-04-19',0],['2025-06-13',0],['2025-09-27',0],['2025-08-09',0],['2024-10-11',0],['2025-11-22',0],['2026-12-23',0]];
let mode='journal',recent=true,slide=0,list=[],album=[],photoIndex=0,active='',toastTimer;
function cover(){
 const [id,i]=slides[slide],x=get(id);
 $('hero').src=photoURL(x.photos[i]);$('hero').alt=x.title+' at '+x.venue;
 $('caption').textContent=x.venue+' · '+date(x);
 $('slide').textContent=(slide+1)+' / '+slides.length;
 $('lead').onclick=()=>detail(id);
}
$('chapters').innerHTML=themes.map(([k,id,n])=>'<a class="chapter" href="#'+k+'"><img src="'+photoURL(get(id).photos[n])+'" alt=""><span><span class="tag">'+views[k][0]+'</span><strong>'+views[k][1]+'&nbsp;↗</strong></span></a>').join('');
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{slide=(slide+Number(b.dataset.step)+slides.length)%slides.length;cover()});
cover();
function initialize(){
 const all=data();
 const years=unique(all.map(x=>x.date.slice(0,4)));
 $('period').textContent=years[0]+'–'+years.at(-1);
 for(const [id,title,arr] of [
  ['year','All years',years.reverse()],
  ['place','All places',unique(all.flatMap(x=>[x.city,x.country]))],
  ['type','All types',unique(all.map(x=>x.kind))],
  ['status','All records',inIndex()?['Live only','On screen','With photos','With encores']:['Live only','On screen','Documented','Attended','With notes','With photos','With encores','Encore leads']]
 ]){
  let value=$(id).value;$(id).innerHTML='<option value="">'+title+'</option>'+options(arr,value);
 }
}
function reset(){for(const id of filters)$(id).value='';render()}
function matches(x){
 const status=$('status').value,place=$('place').value;
 if(mode==='encores'&&!x.encore)return false;
 if(mode==='notes'&&!x.note||mode==='photos'&&!x.photos.length)return false;
 if(mode==='europe'&&(!x.date.startsWith('2025-11')||x.country==='United States'))return false;
 if(mode==='seats'&&!(x.venue==='Davies Symphony Hall'&&x.photos.length))return false;
 if(x.state==='Missed'&&status!=='Missed')return false;
 if(status==='Live only'&&!isLive(x)||status==='On screen'&&!(documented(x)&&x.kind==='Cinema'))return false;
 if(status==='With encores'?!x.encore||leadOnly(x):status==='Encore leads'?!leadOnly(x):status==='With notes'?!x.note:status==='With photos'?!x.photos.length:status==='Documented'?!documented(x):status&&!['Live only','On screen'].includes(status)&&status!==label(x))return false;
 if(!x.date.startsWith($('year').value)||place&&![x.city,x.country].includes(place)||$('type').value&&$('type').value!==x.kind)return false;
 if(inIndex())return x.state!=='Missed';
 const hay=norm([x.title,x.context,x.music,x.extraMusic,x.kind,x.artist,x.venue,x.city,x.country,x.body,x.note,x.date,date(x),x.credits,x.program,x.encore,x.encore?'encore':'',x.encoreType].join(' '));
 return norm($('q').value).trim().split(/\s+/).every(w=>hay.includes(w));
}
const originalById=new Map(archive.map(x=>[x.id,x]));
const updatedEncore=x=>x.encore!==originalById.get(x.id)?.encore;
const leadOnly=x=>!!x.encore&&x.encoreType==='Other performance'&&!updatedEncore(x);
const encoreLabel=x=>updatedEncore(x)?'Personal note':x.encoreType;
const lines=s=>(s||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
function programList(s){
 return '<ul class="works">'+lines(s).map(line=>{
  const parts=line.split(' — ');
  return '<li>'+(parts.length>1?'<span>'+esc(parts.shift())+'</span> — ':'')+esc(parts.join(' — '))+'</li>';
 }).join('')+'</ul>';
}
function citations(urls=[]){
 const links=[...new Set(urls)].map(url=>'<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(new URL(url).hostname.replace(/^(?:www|test)\./,''))+'</a>');
 return links.length?'<div class="references">Sources '+links.join(' · ')+'</div>':'';
}
function bill(x){
 const changed=originalById.get(x.id)?.program!==x.program;
 const coverage=changed?'':x.coverage;
 const roster=lines(x.credits||x.artist).map(s=>'<li>'+esc(s)+'</li>').join('');
 return '<div class="bill">'+
 (roster?'<section><h3 class="tag">Performers</h3><ul class="roster">'+roster+'</ul></section>':'')+
 (x.program?'<section><h3 class="tag">Program'+(coverage?' · '+esc(coverage):'')+'</h3>'+programList(x.program)+'</section>':'')+
 citations(x.references)+
 (x.encore?'<section class="after'+(leadOnly(x)?' tentative':'')+'"><h3 class="tag">'+(leadOnly(x)?'Encore lead · Date unconfirmed':'Encore'+(lines(x.encore).length>1?'s':'')+' · '+esc(encoreLabel(x)))+'</h3>'+programList(x.encore)+(updatedEncore(x)?'':citations(x.encoreRefs))+'</section>':'')+'</div>';
}
function encoreGroup(items,title){
 if(!items.length)return '';
 return '<section class="encoreGroup"><h3>'+title+' <small>'+items.length+'</small></h3>'+items.map(x=>
  '<button class="encoreRow" data-entry="'+x.id+'"><span><time>'+date(x)+'</time><small>'+esc(x.city)+' · '+label(x)+'</small></span><span><strong>'+esc(x.title)+'</strong><small>'+esc(x.artist)+'</small></span><span class="extract">'+esc(x.encore)+'</span></button>').join('')+'</section>';
}
function entry(x){
 return '<button class="entry" data-entry="'+x.id+'"><time datetime="'+x.date+'">'+date(x,false)+'</time><span><strong>'+esc(x.title)+'</strong><small>'+esc(x.artist)+'</small></span><span class="location">'+esc(x.venue)+'<small>'+esc(x.city)+'</small></span><span class="flag '+(x.state==='Review'?'pending':'')+'">'+esc(label(x))+'<small>'+esc(x.kind)+(x.photos.length?' · '+count(x.photos.length,'photo'):'')+(x.note?' · Note':'')+(x.encore?(leadOnly(x)?' · Encore lead':' · Encore'):'')+'</small></span><span class="out">↗</span></button>';
}
const count=(n,word)=>n+' '+word+(n===1?'':'s');
function render(){
 const all=data();const outstanding=all.filter(x=>x.state==='Review').length;
 const [kicker,title,description]=views[mode];
 $('front').hidden=mode!=='journal';
 $('heading').textContent=title;$('kicker').textContent=kicker;$('description').textContent=description;
 $('status').hidden=mode==='review';
 $('tabs').hidden=!inIndex();
 $('tabs').innerHTML=inIndex()?catalogViews.map(k=>'<a href="#'+k+'"'+(k===mode?' aria-current="page"':'')+'>'+titleCase(k)+'</a>').join(''):'';
 $('q').placeholder=inIndex()?(mode==='works'?'Work, composer or hall…':mode==='performers'?'Performer, ensemble or hall…':'Composer, city or hall…'):'Search works, performers, encores…';
 $('order').textContent=inIndex()?(recent?'Most heard ↓':'A–Z ↑'):recent?'Newest first ↓':'Oldest first ↑';
 document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+(inIndex()?'composers':mode))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 list=all.filter(matches).sort((a,b)=>(recent?-1:1)*(a.date.localeCompare(b.date)||Number(b.id.endsWith('-choir'))-Number(a.id.endsWith('-choir'))||a.id.localeCompare(b.id)));
 const attended=list.filter(documented),live=attended.filter(x=>x.kind!=='Cinema').length,review=list.filter(x=>x.state==='Review').length;
 album=list.flatMap(photos);
 $('counter').textContent=mode==='photos'?count(album.length,'photograph')+' · '+count(list.length,'performance'):count(list.length,'record')+(attended.length?' · '+live+' live · '+(attended.length-live)+' on screen':'')+(review?' · '+review+' to review':'');
 $('reset').hidden=!filters.some(f=>$(f).value);
 const results=$('results');
 if(inIndex())return renderCatalogue();
 if(!list.length){results.innerHTML='<div class="empty"><h3>'+('No matching performances')+'</h3><button data-action="clear" class="link">Browse all performances</button></div>';return}
 if(mode==='encores'){
  const reported=list.filter(x=>!leadOnly(x)),leads=list.filter(leadOnly);
  list=[...reported,...leads];
  $('counter').textContent=count(reported.length,'date')+' with reports · '+count(leads.length,'lead');
  results.innerHTML=encoreGroup(reported,'On the listed date')+encoreGroup(leads,'Other or unspecified dates');
  return
 }
 if(mode==='photos'){
  results.innerHTML='<div class="cards">'+album.map(({x,p},i)=>'<button data-photo="'+i+'"><img loading="lazy" src="'+photoURL(p)+'" alt="'+esc(x.title+' at '+x.venue)+'"><span class="tag">'+date(x)+' · '+esc(x.city)+'</span><strong>'+esc(x.title)+'</strong><span class="minor">'+esc(x.venue)+'</span></button>').join('')+'</div>';return
 }
 if(mode==='notes'){
  results.innerHTML='<div class="cards">'+list.map(x=>'<button data-entry="'+x.id+'">'+(x.photos.length?'<img loading="lazy" src="'+photoURL(x.photos[0])+'" alt="">':'')+'<span class="tag">'+date(x)+' · '+esc(x.city)+'</span><strong>'+esc(x.title)+' ↗</strong><p>'+esc(x.note)+'</p></button>').join('')+'</div>';return
 }
 results.innerHTML=[...new Set(list.map(x=>x.date.slice(0,4)))].map(y=>'<section class="year"><h3>'+y+'</h3><div>'+list.filter(x=>x.date.startsWith(y)).map(entry).join('')+'</div></section>').join('');
}
function show(content){
 page.innerHTML=content;
 if(!page.open){page.showModal()}
 page.scrollTop=0;page.querySelector('.close')?.focus({preventScroll:true})
}
function bar(text){return '<div class="controls"><span>'+text+'</span><button class="close" data-action="close" aria-label="Close">×</button></div>'}
const connections=[
 ['Broadway at Davies','2022-07-30','2023-11-29','2024-04-14'],
 ['Sondheim in two cities','2023-01-19','2023-11-04'],
 ['Sutton Foster from Napa Valley to Carnegie Hall','2023-08-02','2023-11-17'],
 ['Salonen’s last June as music director','2025-06-08','2025-06-13'],
 ['Two symphonies a week apart','2025-09-27b','2025-10-04'],
 ['Trifonov alone and with Goerne','2025-09-28','2025-11-22'],
 ['Schubert on Saturday mornings','2025-09-27','2025-10-18','2025-11-15','2025-12-13'],
 ['The Cello Quintet on two coasts','2025-12-13','2026-11-19'],
 ['Kavakos at Davies','2025-10-18b','2026-10-25'],
 ['Shostakovich across the bay','2025-10-19','2026-10-25'],
 ['An afternoon in Berkeley, an evening in San Francisco','2025-10-19','2025-10-19b'],
 ['A Sunday from Davies to the Conservatory','2026-10-17b','2026-10-18'],
 ['Two opera houses in Vienna','2025-11-26','2025-11-28'],
 ['Die Fledermaus from stage to piano','2025-11-28','2025-11-30'],
 ['Tristan on screen and in the concert hall','2026-03-21','2026-06-06'],
 ['Two Scheherazades','2026-06-14','2026-11-08'],
 ['An encore to identify','2025-10-19b','2026-02-07','2026-06-14']
];
function linked(id){
 return connections.flatMap(([title,...ids])=>{
  if(!ids.includes(id))return [];
  const other=ids.filter(key=>key!==id).map(get).filter(x=>x&&x.state!=='Missed');
  if(!other.length)return [];
  return '<div class="tag">'+title+'</div>'+other.map(x=>'<button class="related" data-entry="'+x.id+'"><span>'+esc(x.title)+' ↗</span><small>'+esc(x.city)+' · '+date(x)+' · '+label(x)+'</small></button>').join('');
 }).join('');
}
function detail(id){
 const x=get(id);if(!x)return;
 active=id;const pos=list.findIndex(y=>y.id===id);
 let nav=pos<0?'Concert Journal':'<span class="arrows"><button data-entry="'+list[(pos+list.length-1)%list.length].id+'" aria-label="Previous entry">←</button>'+(pos+1)+' / '+list.length+'<button data-entry="'+list[(pos+1)%list.length].id+'" aria-label="Next entry">→</button></span>';
 let state=label(x);
 const imageGrid=x.photos.length?'<div class="spread">'+x.photos.map((p,i)=>'<button data-frame="'+i+'"><img src="'+photoURL(p)+'" alt="'+esc(x.title+' · '+(i+1))+'"></button>').join('')+'</div>':'';
 show(bar(nav)+'<article class="sheet"><div class="tag">'+date(x)+' &nbsp; / &nbsp; '+esc(x.kind)+'</div><h2>'+esc(x.title)+'</h2><div>'+esc([x.venue,x.city,x.country].join(' · '))+'</div><p class="minor">'+esc(state)+'</p>'+bill(x)+imageGrid+(x.body?'<p class="prose">'+esc(x.body)+'</p>':'')+
 (x.note?'<div class="tag">Listening notes</div><blockquote>'+esc(x.note)+'</blockquote>':'')+
 (x.context?'<section class="context"><h3 class="tag">Program note</h3><p class="prose">'+esc(x.context)+'</p>'+citations([x.source])+'</section>':'')+indexLinks(x)+linked(id)+'<div class="actions"><button data-action="same">More from this hall</button></div></article>');
}
let frames=[];
function viewer(items,i){
 frames=items;photoIndex=(i+items.length)%items.length;
 const {x,p}=items[photoIndex];
 light.innerHTML='<div class="controls"><button data-action="openEntry">'+esc(x.title)+' · '+date(x)+' ↗</button><button class="close" data-action="unzoom" aria-label="Close photograph">×</button></div><img src="'+photoURL(p)+'" alt="'+esc(x.venue+' · '+x.city)+'"><div class="arrows"><button data-action="back" aria-label="Previous photograph">←</button>'+(photoIndex+1)+' / '+items.length+'<button data-action="forward" aria-label="Next photograph">→</button></div>';
 if(!light.open)light.showModal();
 light.querySelector('.close').focus()
}
function route(){
 let [key,term]=location.hash.slice(1).split('/');
 mode=Object.hasOwn(views,key)?key:'journal';
 recent=!['europe','seats'].includes(mode);
 if(light.open)light.close();if(page.open)page.close();
 $('status').innerHTML='<option value="">All records</option>'+options(inIndex()?['Live only','On screen','With photos','With encores']:['Live only','On screen','Documented','Attended','With notes','With photos','With encores','Encore leads']);
 reset();if(inIndex()&&term){try{$('q').value=decodeURIComponent(term);render()}catch{}}
 window.scrollTo(0,0)
}
function browse(){if(location.hash==='#index')route();else location.hash='index'}
$('results').addEventListener('click',e=>{const b=e.target.closest('[data-photo]');if(b)viewer(album,+b.dataset.photo)});
document.addEventListener('click',e=>{
 const nav=e.target.closest('a[href^="#"]');
 if(nav&&nav.hash===location.hash){e.preventDefault();route();return}
 const b=e.target.closest('button');if(!b)return;
 const {action,entry:id,frame}=b.dataset;
 if(id)return detail(id);
 if(frame!==undefined)return viewer(photos(get(active)),+frame);
 if(!action)return;
 switch(action){
  case 'close':page.close();break;
  case 'emptyIndex':reset();break;
  case 'clear':browse();break;
  case 'unzoom':light.close();break;
  case 'openEntry':light.close();detail(frames[photoIndex].x.id);break;
  case 'back':case 'forward':viewer(frames,photoIndex+(action==='back'?-1:1));break;
  case 'same':{
   const v=get(active).venue;page.close();mode='index';history.replaceState(null,'','#index');reset();$('q').value=v;render();window.scrollTo(0,0);break}
 }
});
document.addEventListener('keydown',e=>{
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
 const step=e.key==='ArrowRight'?1:-1;
 if(light.open)viewer(frames,photoIndex+step);
 else if(page.open&&page.querySelector('article')){const i=list.findIndex(x=>x.id===active);if(i>=0)detail(list[(i+step+list.length)%list.length].id)}
});
page.onclick=e=>{if(e.target===page&&e.clientX!==0) {
 const r=page.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)page.close()
}};
filters.forEach(k=>$(k).addEventListener(k==='q'?'input':'change',render));
$('reset').onclick=reset;$('order').onclick=()=>{recent=!recent;render()};
window.addEventListener('hashchange',route);initialize();route();
