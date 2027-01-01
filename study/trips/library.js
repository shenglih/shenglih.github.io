(() => {
 const get=id=>document.getElementById(id)
 const [areas,books,rows,info]=JSON.parse(get('data').textContent)
 // The catalog follows trip start dates. Reverse journal groups only, preserving each itinerary.
 const recency=new Map(Object.keys(books).reverse().map((key,i)=>[key,i]))
 const atlas=get('world-map')
 if(atlas)atlas.catalog={areas,books,recency,visits:rows.filter(row=>row[1]==='Visit')}
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘']/g,'').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/[–—-]/g,' ')
 const [q,year,country,zone,kind]=['library','year','country','zone','kind'].map(get)
 const parents={'northern-italy-2024':'Northern Italy','northern-spain-2024':'Northern Spain'}
 const regional=new Map(),aliases={'jerez-2025':'sherry Andalucía','piedmont-2024':'Piemonte Piedmonte','albarino-nyc-2024':'NYC','sweden-2024':'Skåne','ribera-del-duero-2024':'Ribera del Duoro','basque-country-2024':'Basque Euskadi País Vasco Txakoli','alto-adige-2024':'Südtirol South Tyrol','friuli-2024':'Friuli Venezia Giulia'}
 for(const [key,[name,year,link]] of Object.entries(books)){
  const parent=parents[link.split('/')[0]]
  if(!parent)continue
  regional.set(name,key)
  aliases[key]=[parent,aliases[key]||''].join(' ')
  areas[name]=areas[rows.find(r=>r[0]===key)[5][0]]
 }
 const regions=Array.from(new Set([...regional.keys(),...rows.flatMap(r=>r[5])])).sort((a,b)=>areas[a].localeCompare(areas[b])||Number(regional.has(b))-Number(regional.has(a))||a.localeCompare(b))
 const index=rows.map(([key,k,t,body,url,reg])=>{
  const [name,y]=books[key]
  return {key,k,t,body,url,reg,y,head:norm(t),text:norm(body),context:norm([name,y,aliases[key]||'',...reg.map(place=>({Collio:'Friuli Venezia Giulia',Gorizia:'Friuli Venezia Giulia',Udine:'Friuli Venezia Giulia','Friuli Colli Orientali':'Friuli Venezia Giulia',Valpolicella:'Veneto',Verona:'Veneto',Custoza:'Veneto',Padua:'Veneto',Soave:'Veneto',Venice:'Veneto',Bolzano:'Alto Adige'}[place]||'')),...reg,...reg.map(g=>areas[g])].join(' '))}
 })
 const elems=Object.keys(books).map(get)
 const results=get('results'), tiles=document.querySelector('.tiles')
 function options(){
  zone.replaceChildren(new Option('All wine regions',''))
  const available=new Set(index.filter(r=>!year.value||r.y===year.value).flatMap(r=>[...r.reg,books[r.key][0]]))
  let group
  for(const r of regions){
   if(!available.has(r)||country.value&&areas[r]!==country.value)continue
   if(!group||group.label!==areas[r]){group=document.createElement('optgroup');group.label=areas[r];zone.append(group)}
   group.append(new Option(r,r))
  }
 }
 function setParam(sel,value){
  sel.value=value||''
  if(!sel.value)sel.value=''
 }
 function initialize(){
  const params=new URLSearchParams(location.search)
  for(const el of [year,country,q,kind])setParam(el,params.get(el.id))
  options();setParam(zone,params.get('zone'));show()
 }
 function show(){
  const terms=norm(q.value).trim().split(/\s+/).filter(Boolean)
  const showRows=!!(terms.length||kind.value)
  const visible=(g,key)=>(!country.value||areas[g]===country.value)&&(!zone.value||(regional.has(zone.value)?regional.get(zone.value)===key:zone.value===g))
  const selected=new Map(),matches=[],seen=new Set()
  const n=k=>matches.filter(r=>r.k===k).length
  for(let r of index){
   if((year.value&&year.value!==r.y)||(kind.value&&kind.value!==r.k)||!r.reg.some(g=>visible(g,r.key)))continue
   if(!terms.every(t=>r.head.includes(t)||r.text.includes(t)||r.context.includes(t)))continue
   if(!selected.has(r.key))selected.set(r.key,new Set())
   for(const g of r.reg)if(visible(g,r.key))selected.get(r.key).add(g)
   const u=r.url.replace(/\?country=[a-z]+#/,'#').replace(/\/[a-z-]+-notebook\.html#/,'/notebook.html#')
   if(seen.has(u))continue
   seen.add(u)
   r.score=terms.reduce((score,t)=>score+(r.head.includes(t)?6:r.text.includes(t)?2:0),0)
   matches.push(r)
  }
  const count=selected.size
  const plural=(i,s)=>i+' '+s+(i===1?'':'s')
  const filtered=showRows||year.value||country.value||zone.value
  get('reset').hidden=!filtered
  get('nt').textContent=!filtered?info:plural(count,'journal')+' · '+(showRows?plural(matches.length,'result'):plural(n('Visit'),'stop')+' · '+plural(n('Notebook'),'page'))
  results.replaceChildren()
  results.hidden=!showRows&&!!count;tiles.hidden=showRows||!count
  if(!count){results.textContent='No matches. Try a shorter search or clear the filters.';return}
  if(!showRows){
   elems.forEach(card=>{
    const key=card.dataset.key
    card.hidden=!selected.has(key)
    if(!card.hidden){
     card.querySelector('.where').textContent=[...selected.get(key)].join(' · ')
     card.href=zone.value&&!regional.has(zone.value)?(matches.find(r=>r.key===key&&r.k==='Visit')||matches.find(r=>r.key===key)).url:card.dataset.url
    }
   })
   return
  }
  matches.sort((a,b)=>b.score-a.score||recency.get(a.key)-recency.get(b.key))
  let shown=0
  const more=document.createElement('button')
  more.className='linkbtn'
  function next(){
   more.remove()
   for(const r of matches.slice(shown,shown+40)){
    const a=document.createElement('a')
    a.href=r.url
    const label=document.createElement('div');label.className='tag'
    label.textContent=books[r.key][0]+' · '+r.y+' / '+r.k
    const title=document.createElement('strong');title.textContent=r.t
    const body=document.createElement('small')
    let pos=terms.map(t=>r.text.indexOf(t)).find(n=>n>=0)??0
    const start=Math.max(0,pos-55)
    body.textContent=(start?'…':'')+r.body.slice(start,start+225)+(r.body.length>start+225?'…':'')
    a.append(label,title,body);results.append(a);shown++
   }
   if(shown<matches.length){more.textContent='Show more · '+(matches.length-shown)+' remaining';results.append(more)}
  }
  more.onclick=next;next()
 }
 function update(){
  const u=new URL(location.href)
  for(const el of [year,country,zone,kind,q])el.value?u.searchParams.set(el.id,el.value):u.searchParams.delete(el.id)
  u.hash=''
  try{history.replaceState(null,'',u)}catch{}
  show()
 }
 year.onchange=country.onchange=()=>{options();update()}
 zone.onchange=kind.onchange=q.oninput=update
 get('reset').onclick=()=>{year.value=country.value=kind.value=q.value='';options();update();q.focus()}
 initialize()
 addEventListener('pageshow',e=>{if(e.persisted)show()})
})()
