const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/æ/g,'ae')
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;')
if($('#library')){
 const country=$('#country'),zone=$('#zone'),box=$('#library')
 const options=()=>{let regions=Object.entries(AREAS).filter(([r,c])=>!country.value||country.value===c).sort((a,b)=>a[1].localeCompare(b[1])||a[0].localeCompare(b[0]))
 zone.replaceChildren(new Option('All wine regions',''))
 for(const [r,c] of regions){
 let group=[...zone.children].find(g=>g.label===c)
 if(!group){group=document.createElement('optgroup');group.label=c;zone.append(group)}
 group.append(new Option(r,r))
 }}
 const find=()=>{
 let q=norm(box.value.trim()),z=zone.value,c=country.value
 const ok=r=>z?r===z:!c||AREAS[r]===c
 const matched=([r,t,p,url,tags])=>tags.some(ok)&&(!q||norm([t,p,r,...tags,...tags.map(a=>AREAS[a])].join(" ")).includes(q))
 let field=ROUTE.filter(matched)
 let hits=INDEX.filter(([r,t,p,url,tags])=>tags.some(ok)&&(!q||norm([t,p,r,...tags,...tags.map(a=>AREAS[a])].join(' ')).includes(q)))
 let count=0
 all('.tile').forEach(e=>{let subset=[...field,...hits].filter(a=>a[0]===e.dataset.region&&a[4].some(t=>ok(t)&&(!e.dataset.country||AREAS[t]===e.dataset.country)));e.hidden=!subset.length
 if(subset.length){count++;e.href=q||z?subset[0][3]:e.dataset.url;e.querySelector('.where').innerText=[...new Set(subset.flatMap(a=>a[4]).filter(t=>ok(t)&&(!e.dataset.country||AREAS[t]===e.dataset.country)))].join(' · ')}})
 $('#nt').innerText=count+' journal'+(count===1?'':'s')+' · '+hits.length+' page'+(hits.length===1?'':'s')+' · '+field.length+' stop'+(field.length===1?'':'s')
 const places=field.map(([r,t,p,url,tags])=>{let n=Math.max(0,norm(p).indexOf(q)-46);return '<a href="'+url+'">'+esc(r+' · '+t)+'<small>'+esc(tags.join(' / '))+' · '+(n?'…':'')+esc(p.slice(n,n+154))+'…</small></a>'}).join('')
 $('#results').innerHTML=q?'<div class="tag">'+field.length+(field.length===1?' stop':' stops')+'</div>'+places+'<div class="tag">'+hits.length+(hits.length===1?' notebook match':' notebook matches')+'</div>'+hits.map(([r,t,p,url,tags])=>{let n=Math.max(0,norm(p).indexOf(q)-48);return '<a href="'+url+'">'+esc(r+' · '+t)+'<small>'+esc(tags.join(' / '))+' · '+(n?'…':'')+esc(p.slice(n,n+152))+'…</small></a>'}).join(''):''
 $('#reset').hidden=!(z||c||q)
 }
 country.onchange=()=>{options();find()};zone.onchange=box.oninput=find
 $('#reset').onclick=()=>{country.value='';box.value='';options();find()}
 options();find()
}
if($('#query')){
 const filter=()=>{let q=norm($('#query').value.trim()),count=0;all('.filterable').forEach(el=>{el.hidden=!norm(el.textContent+' '+(el.dataset.search||'')).includes(q)||($('#only')?.checked&&!el.querySelector('.review'));if(!el.hidden)count++});$('#empty').hidden=!!count;all('.daily').forEach(e=>e.hidden=!e.querySelector('.entry:not([hidden])'))}
 $('#query').oninput=filter
 if($('#only'))$('#only').onchange=filter
 const reveal=()=>{let el=document.getElementById(location.hash.slice(1));if(el){if(el.closest('[hidden]')){$('#query').value='';if($('#only'))$('#only').checked=false;filter()}el.scrollIntoView()}}
 window.addEventListener('hashchange',reveal);filter();reveal()
}
const dlg=$('dialog')
if(dlg){
let list=[],pos=0
function show(n){pos=(n+list.length)%list.length;let b=list[pos];$('dialog span').innerText=b.title;$('dialog img').src=b.dataset.src;$('dialog img').alt=b.title;$('dialog section').classList.remove('large');$('dialog section').scrollTo(0,0);if(!dlg.open)dlg.showModal()}
for(let b of all('[data-src]'))b.onclick=()=>{list=all('[data-src]').filter(x=>!x.closest('[hidden]')&&x.className===b.className&&(!x.closest('details:not([open])')));show(list.indexOf(b))}
$('#prev').onclick=()=>show(pos-1);$('#next').onclick=()=>show(pos+1);$('#close').onclick=()=>dlg.close();$('#zoom').onclick=$('dialog img').onclick=()=>$('dialog section').classList.toggle('large')
dlg.onkeydown=e=>{if(e.key==='ArrowRight')show(pos+1);if(e.key==='ArrowLeft')show(pos-1)}
}

if($('#only')&&new URLSearchParams(location.search).has('questions')){$('#only').checked=true;$('#only').onchange()}
if(location.hash.startsWith('#day')||location.hash.startsWith('#stop')){
 const e=document.getElementById(location.hash.slice(1));if(e)e.scrollIntoView()
}
for (let a of all('a[href="#contents"]'))a.addEventListener('click',()=>{const e=$('details#contents');if(e)e.open=true})
