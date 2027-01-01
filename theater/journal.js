'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’!.,:]/g,'').trim();
const unique=a=>[...new Set(a)];
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function date(r,short=false){
 if(r.date.length!==10)return r.date||'Undated';
 const [y,m,d]=r.date.split('-');
 return months[m-1]+' '+Number(d)+(short?'':', '+y);
}
const statuses=['Attended','Partial','Year only','Screening','Review','Skipped','Cabaret'];
const kinds=['Musical','Play','Special'], routes=['Broadway','Off-Broadway','Regional','West End','Off West End','National tour','Concert staging','Independent','Off-Off-Broadway','International','Other','Cabaret'];
const opts=xs=>xs.map(x=>`<option>${esc(x)}</option>`).join('');
const isSalesman=r=>norm(r.title)==='death of a salesman';
const byTitle=r=>norm(r.title)+(isSalesman(r)?' · '+norm(r.venue):'');
const eligible=r=>['Attended','Partial','Year only','Screening'].includes(r.status);
const offCircuit=r=>['Off-Broadway','Off-Off-Broadway','Concert staging','Cabaret'].includes(r.circuit);
const score=r=>r.score;
function catalogue(list=rows){
 const map=new Map();
 for(const r of list.filter(eligible)){
  const k=byTitle(r);
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(r);
 }
 return [...map.values()].map(g=>g.sort((a,b)=>b.date.localeCompare(a.date)));
}
function thumb(r){
 const fid=r.photos[0];
 if(!fid&&r.artwork)return `<img loading="lazy" decoding="async" class="thumb artwork" src="${picture(r.artwork.id)}" alt="" title="Artwork from ${esc(r.artwork.credit)}">`;
 return fid?`<img loading="lazy" decoding="async" class="thumb" src="${picture(fid)}" alt="">`:`<span class="blank" aria-hidden="true">${esc(r.title[0])}</span>`;
}
function productionArt(r){
 const art=r.artwork;
 if(!art)return '';
 return `<a class="productionArt" href="${esc(art.url)}" target="_blank" rel="noopener noreferrer"><img src="${picture(art.id)}" alt="${esc(r.title)}"><span>Artwork from ${esc(art.credit)} ↗</span></a>`;
}
const rankKinds={musicals:'Musical',plays:'Play',ntl:'Play'};
const categoryUrl=kind=>kind==='Musical'?'musicals':'plays';
function rankLabel(r){
 return r.rank?'#'+r.rank+' in '+categoryUrl(r.kind):'';
}
function productionRow(g){
 const r=g[0],image=g.find(x=>x.photos.length)||g.find(x=>x.artwork)||r;
 const title=esc(r.title)+(isSalesman(r)?' · '+r.date.slice(0,4):'');
 const circuits=unique(g.map(x=>x.circuit)).join(' / ');
 const theaters=unique(g.map(x=>x.venue)).map(esc).join(' / ');
 const years=unique(g.map(x=>x.date.slice(0,4)).filter(Boolean)).sort().join(', ');
 const note=r.status==='Screening'?'Screening':g.every(x=>x.status==='Year only')?'Year only':'';
 const meta=[circuits,years,note].filter(Boolean).join(' · ');
 const number=r.rank?`<span class="position">#${r.rank}</span>`:'<span class="position" aria-hidden="true">⁕</span>';
 const points=r.score?`<span class="resultScore">${r.score}<small>/10</small></span>`:'';
 return `<li><button class="production" data-id="${image.id}">${number}${thumb(image)}<span class="productionText"><small>${esc(meta)}</small><strong>${title}</strong><small>${theaters}</small></span>${points}</button></li>`;
}
function rankedView(list){
 const shows=catalogue(list);
 const sections=[];
 let categories=0;
 const oneKind=rankKinds[view];
 const matched=$('#q').value.trim()||filters.some(k=>$('#'+k).value);
 for(const kind of kinds){
  const items=shows.filter(g=>g[0].kind===kind);
  if(!items.length)continue;
  items.sort((a,b)=>(a[0].rank??Infinity)-(b[0].rank??Infinity));
  const special=kind==='Special';
  if(!special)categories++;
  const url=categoryUrl(kind);
  const name=special?'Special performances':kind+'s';
  const preview=!matched&&!oneKind&&!special&&view==='journal'&&items.length>10;
  const shown=preview?items.slice(0,10):items;
  const title=oneKind?'':`<h3>${special?name:`<a href="#${url}">${name} <span>↗</span></a>`}</h3>`;
  const more=preview?`<a class="under" href="#${url}">All ${items.length} ${url} &nbsp; →</a>`:'';
  sections.push(`<section aria-label="${name}" class="rankSection${special?' special':''}">${title}<ol>${shown.map(productionRow).join('')}</ol>${more}</section>`);
 }
 const split=categories===2;
 const count=shows.length+' production'+(shows.length===1?'':'s');
 return [sections.length?`<div class="rankings${split?' split':''}">${sections.join('')}</div>`:'',count];
}
let rows,visits,groups,view='journal',asc=false,slide=0;
function rebuild(){
 const map=new Map(archive.map(r=>[r.id,r]));
 rows=[...map.values()];
 visits=rows.filter(r=>['Attended','Partial'].includes(r.status));
 groups=new Map();
 for(const r of visits) {
  const k=byTitle(r);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(r);
 }
 const years=unique(visits.map(r=>r.date.slice(0,4))).sort();
 $('#period').textContent=unique([years[0],years.at(-1)]).join('–');
 const shows=catalogue();
 const stats=[[visits.length,'Visits','visits'],[shows.filter(g=>g[0].kind==='Musical').length,'Musicals','musicals'],[shows.filter(g=>g[0].kind==='Play').length,'Plays','plays'],[unique(visits.map(r=>r.city)).length,'Cities','cities'],[[...groups.values()].filter(g=>g.length>1).length,'Revisited','returns']];
 $('#stats').innerHTML=stats.map(([n,label,go])=>`<button data-go="${go}"><b>${n}</b>${label}</button>`).join('');
 for(const [k,label,list] of [['kind','All types',kinds],['circuit','All circuits',routes.filter(v=>rows.some(r=>r.circuit===v))],['city','All cities',unique(rows.map(r=>r.city)).sort()],['year','All years',unique(rows.map(r=>r.date.slice(0,4)).filter(Boolean)).sort().reverse()]]){
  const input=$('#'+k), prev=input.value;
  input.innerHTML=`<option value="">${label}</option>`+opts(list);
  if(list.includes(prev))input.value=prev;
 }
 cover();
}
const slides=['9468','10191','8809','p50809','p45021','9548','p44970','9544','9202','8426'];
function cover(){
 const id=slides[slide],r=rows.find(x=>x.photos.includes(id));
 $('#hero').src=picture(id);
 $('#hero').alt=r.title+' at '+r.venue;
 $('#lead').dataset.id=r.id;$('#lead').dataset.photo=id;
 $('#caption').innerHTML=`<i>${esc(r.title)}</i> · ${esc(r.venue)}, ${r.date.slice(0,4)}<small>${rankLabel(r)}</small>`;
 $('#slide').textContent=(slide+1)+' / '+slides.length;
}
const descriptions={
 off:['New York','Beyond Broadway','Off-Broadway, Off-Off-Broadway and concert stagings. Year-only programs and cabaret sets are listed separately.'],
 musicals:['My rankings','Musicals',''],
 plays:['My rankings','Plays',''],
 ntl:['West End · Screenings','National Theatre Live','Numbers show where each production ranks among all my plays.'],
 ranked:['From my seat','My rankings',''],
 writing:['Theater','My Own Plays',''],
 journal:['My rankings','Top ten musicals & plays',''],
 visits:['The archive','Performances','Each dated visit has its own entry.'],
 returns:['Back for more','Return visits','Repeat visits to the same production, sometimes with a different cast or in a different city. Open a visit to compare it with the others.'],
 photos:['From the audience','Photographs','Playbills, marquees and curtain calls. Open a photograph to see the full frame and the journal entry.'],
 programs:['From the collection','Undated Playbills','These programs have a year but no exact date. They stay outside the performance count until a date is added.'],
};
const filters=['kind','circuit','city','year'];
function reset(){for(const k of [...filters,'q'])$('#'+k).value=''}
function sortDate(a,b){return (asc?1:-1)*a.date.localeCompare(b.date)}
function row(r,full=false){
 const hints=[eligible(r)&&score(r)?score(r)+'/10':'',r.status==='Year only'?'Year only':'',r.status==='Partial'?'Partial visit':'',r.inferred?'◇ Inferred':'',r.status==='Review'?'To check':'',r.status==='Skipped'?'Skipped':'',''].filter(Boolean);
 return `<button class="row" data-id="${r.id}"><time>${date(r,!full)}</time>${thumb(r)}<strong>${esc(r.title)}${hints.length?'<small class="hint">'+hints.join(' · ')+'</small>':''}</strong><span class="place">${esc(r.venue)}<small>${esc(r.city)} · ${r.circuit}</small></span><span class="type">${r.kind}</span><span class="go">↗</span></button>`;
}
function group(label,list,full=false){
 return `<section class="group"><div class="yr"><h3 class="${full?'word':'year'}">${esc(label)}</h3><small>${list.length} ${list.length===1?'entry':'entries'}</small></div><div>${list.map(r=>row(r,full)).join('')}</div></section>`;
}
function render(){
 const category=rankKinds[view];
 const byRank=Boolean(category)||view==='ranked'||view==='journal';
 $('#order').hidden=byRank||view==='writing';
 $('#toRank').hidden=view==='ranked'||view==='journal';
 $('#toDates').hidden=view==='visits';
 $('#toMusicals').hidden=view==='musicals';
 $('#toPlays').hidden=view==='plays';
 $('#toNTL').hidden=!['journal','plays','ranked','visits'].includes(view);
 $('#kind').hidden=Boolean(category);
 $('.bar').classList.toggle('category',Boolean(category));
 $('#shortcuts').hidden=view==='writing';
 $('#mine').hidden=view!=='journal';
 $('.bar').hidden=view==='writing'||view==='ntl';
 $('#shortcuts button[data-go="off"]').hidden=view==='off';
 if(view==='off'&&!personal)$('#description').textContent='Off-Broadway, Off-Off-Broadway and concert stagings in New York. Year-only programs are listed separately.';
 const term=norm($('#q').value);
 let list=(byRank?rows.filter(r=>eligible(r)&&(!category||r.kind===category)):view==='off'?rows.filter(r=>offCircuit(r)&&(eligible(r)||r.status==='Cabaret')):view==='programs'?rows.filter(r=>r.status==='Year only'):view==='returns'?visits.filter(r=>groups.get(byTitle(r)).length>1):visits)
 .filter(r=>view!=='ntl'||(r.status==='Screening'&&r.venue==='National Theatre Live'))
 .filter(r=>filters.every(k=>!$('#'+k).value||$('#'+k).value===(k==='year'?r.date.slice(0,4):r[k])))
 .filter(r=>!term||norm([r.title,r.city,r.country,r.venue,r.notes,r.kind,r.circuit,r.date,r.status].join(' ')).includes(term)).sort(sortDate);
 $('#clear').hidden=!term&&!filters.some(k=>$('#'+k).value);
 $('#order').textContent=asc?'Oldest first ↑':'Newest first ↓';
 const titles=unique(list.map(byTitle)), plural=(n,s)=>n+' '+s+(n===1?'':'s');
 let content='',summary=plural(list.length,'visit')+' · '+plural(titles.length,'production');
 if(view==='writing'){
  content=all('#mine .work').map(work=>`<div class="work">${work.innerHTML}</div>`).join('');
  content+='<a class="under" href="#journal">← Back to the journal</a>';summary='';
 }else if(byRank){
  [content,summary]=rankedView(list);
  if(view==='journal'){
   $('#heading').textContent=$('#clear').hidden?'My top ten':'My rankings';
   if($('#clear').hidden)summary='Top ten in each category · '+summary+' in the journal';
  }
 }else if(view==='off'){
  const dated=list.filter(r=>['Attended','Partial'].includes(r.status));
  summary=plural(dated.length,'visit')+' · '+plural(list.filter(r=>r.status==='Year only').length,'undated program');
  for(const name of ['Off-Broadway','Off-Off-Broadway','Concert staging','Year only','Cabaret']){
   const sub=name==='Year only'||name==='Cabaret'?list.filter(r=>r.status===name):dated.filter(r=>r.circuit===name);
   if(sub.length)content+=group(name,sub,true);
  }
 }else if(view==='photos'){
  const pics=new Map();
  for(const r of list)for(const id of r.photos)if(!pics.has(id))pics.set(id,r);
  summary=plural(pics.size,'photograph');
  content=`<div class="gallery">${[...pics].map(([id,r])=>`<button class="tile" data-id="${r.id}" data-photo="${id}"><div><img loading="lazy" src="${picture(id)}" alt=""></div>${r.programPhoto?'Playbill collection':esc(r.title)}<small>${r.programPhoto?r.date.slice(0,4):date(r)+' · '+esc(r.city)}</small></button>`).join('')}</div>`;
  if(!pics.size)content='';
 }else if(view==='returns'){
  for(const t of titles){
   const matches=list.filter(r=>byTitle(r)===t);
   content+=group(matches[0].title,matches,true);
  }
 }else{
  if(view==='programs')summary=plural(list.length,'program');
  else if(list.some(r=>r.inferred))summary+=' · ◇ '+list.filter(r=>r.inferred).length+' inferred';
  for(const y of unique(list.map(r=>r.date.slice(0,4))))content+=group(y,list.filter(r=>r.date.startsWith(y)));
 }
 $('#count').textContent=summary;
 $('#results').innerHTML=content||'<p class="empty">No matches in this section. Try another year, title or circuit.</p>';
}
function change(next,filter='',scroll=true){
 view=Object.hasOwn(descriptions,next)?next:'journal';
 if(next&&!Object.hasOwn(descriptions,next))history.replaceState(null,'','#journal');
 reset();
 if(filter)$('#kind').value=filter;
 $('#front').hidden=$('#stats').hidden=view!=='journal';
 const [tag,title,desc]=descriptions[view];
 $('#section').textContent=tag;$('#heading').textContent=title;$('#description').textContent=desc;
 for(const a of all('nav a'))a.classList.toggle('active',a.hash==='#'+view);
 render();
 if(scroll)window.scrollTo(0,0);
}
function navigate(next,filter=''){
 if(location.hash!=='#'+next)history.pushState(null,'','#'+next);
 change(next,filter);
}
window.onpopstate=()=>change(location.hash.slice(1));
$('#q').oninput=render;
for(const k of filters)$('#'+k).onchange=render;
$('#order').onclick=()=>{asc=!asc;render()};
$('#clear').onclick=()=>{reset();render()};

const detail=$('#detail'),viewer=$('#viewer');
let selectedId='',photoIndex=0,editId='';
const lookup=id=>rows.find(r=>r.id===id);
function openVisit(id,pic){
 const r=lookup(id);
 if(!r)return;
 selectedId=id;
 photoIndex=Math.max(0,r.photos.indexOf(pic));
 const peers=rows.filter(x=>eligible(x)&&byTitle(x)===byTitle(r)&&x.id!==id).sort((a,b)=>a.date.localeCompare(b.date));
 const editions=visits.filter(x=>x.id!==id&&isSalesman(r)&&isSalesman(x)&&byTitle(x)!==byTitle(r));
 const related=rows.filter(x=>x.id!==r.id&&r.photos.length&&x.photos.includes(r.photos[photoIndex])&&x.status!=='Skipped');
 const links=(label,records)=>records.length?`<div class="links"><div class="label">${label}</div>${records.map(x=>`<button class="related" data-id="${x.id}"><time>${date(x)}</time>${esc(label==='Same program photo'?x.title:x.venue+' · '+x.city)}</button>`).join('')}</div>`:'';
 const inferred=r.inferred?'◇ Date or attendance inferred. ':'';
 const note=r.notes?`<p class="note">${esc(r.notes)}</p>`:'';
 const media=r.photos.length?`<button class="folio" aria-label="Enlarge photograph"><img src="${picture(r.photos[photoIndex])}" alt="${esc(r.title)} · journal photograph"></button>`:productionArt(r);
 const controls=r.photos.length>1?`<span class="arrows"><button data-turn="-1" aria-label="Previous photo">←</button>${photoIndex+1} / ${r.photos.length}<button data-turn="1" aria-label="Next photo">→</button></span>`:'';
 detail.innerHTML=`<div class="pad"><div class="line"><div class="meta">${date(r)} · ${r.kind} · ${r.circuit}${r.rank?' · '+rankLabel(r):''}${score(r)?' · '+score(r)+'/10':''}</div><button class="close" aria-label="Close entry">×</button></div><h2 id="name">${esc(r.title)}</h2><p class="venue">${esc(r.venue)} · ${esc(r.city)}, ${esc(r.country)}</p></div>${media}<div class="pad"><div class="line"><span class="label">${r.inferred?'◇ Inferred visit':r.status}</span>${controls}</div>${note}${links('Other visits and programs',peers)}${links('Another production',editions)}${links('Same program photo',related)}<div class="evidence">${inferred}${r.link?`<br><a class="more" target="_blank" rel="noopener noreferrer" href="${esc(r.link)}">Production details ↗</a>`:''}</div></div>`;
 if(!detail.open)detail.showModal();
 detail.scrollTop=0;
 if(r.photos.length)detail.querySelector('.folio').onclick=()=>{
  const im=viewer.querySelector('img');
  im.src=picture(r.photos[photoIndex]);im.alt=r.title;viewer.showModal();
 };
}
function turn(step){
 const r=lookup(selectedId);
 if(!r?.photos.length)return;
 const next=(photoIndex+step+r.photos.length)%r.photos.length;
 const top=detail.scrollTop;
 openVisit(r.id,r.photos[next]);detail.scrollTop=top;
 if(viewer.open)viewer.querySelector('img').src=picture(r.photos[next]);
}
document.addEventListener('keydown',e=>{
 if(!detail.open)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');
 if(!el)return;
 const data=el.dataset;
 if(el.matches('a[href^="#"]')){
  e.preventDefault();navigate(el.hash==='#top'?'journal':el.hash.slice(1));
 }else if(el.matches('.close'))el.closest('dialog').close();
 else if(data.go){
  if(data.go==='cities'){navigate('visits');$('#city').focus()}
  else navigate(data.go);
 }else if(data.step){slide=(slide+Number(data.step)+slides.length)%slides.length;cover()}
 else if(data.turn)turn(Number(data.turn));
 else if(data.id)openVisit(data.id,data.photo);
});
for(const modal of all('dialog'))modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
viewer.querySelector('img').onclick=()=>viewer.close();
rebuild();change(location.hash.slice(1),'',false);
