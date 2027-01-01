/* The catalog owns every title and link. Only approximate positions live in the map index. */
(() => {
  'use strict'
  const get = id => document.getElementById(id)
  const root = get('world-map')
  if (!root?.catalog || !window.L || !window.wineLand) return
  const {areas, books, visits, recency} = root.catalog
  const places = JSON.parse(get('wm-places').textContent)
  const query = get('wm-query'), list = get('wm-list'), status = get('wm-status')
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[’‘'\.]/g,'').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim()
  const stops = visits.map(([id,,title,,url,tags]) => {
    const [lat,lon,source,place] = places[url]
    const [journal,year] = books[id], country = areas[tags[0]]
    const [day,...parts] = title.split(' · ')
    const name = parts[0] || title
    const detail = parts.slice(1).filter(p => p !== name).join(' · ')
    const search = normalize([title,place,country,journal,year,...tags,
      country==='United States'?(lon < -110?'California USA':(tags.includes('New York City')?'New York NYC USA':'New York USA')):'',
      country==='Canada'?'British Columbia BC':''].join(' '))
    return {url,day,name,detail,place,source,journal,year,country,search,rank:recency.get(id),ll:L.latLng(lat,lon)}
  })
  const count = n => n+' '+(n===1?'stop':'stops')
  const countries = [...new Set(stops.map(s=>s.country))].sort()
  get('wm-total').textContent = count(stops.length)+' · '+countries.length+' countries'
  root.hidden = false

  // Local, preprojected Natural Earth data. Tiles are drawn on demand, including on file://.
  const vectors = window.wineLand
  for (const [,,,,,points] of vectors) {
    for (let i=2; i<points.length; i++) points[i]+=points[i-2]
  }
  const Tile = L.GridLayer.extend({
    createTile({x,y,z}) {
      const tile = document.createElement('canvas')
      const ratio = Math.min(2,window.devicePixelRatio||1)
      const world = 256 * 2**z, scale = world/1e6
      const left=x*256, top=y*256, ctx=tile.getContext('2d')
      tile.width=tile.height=256*ratio
      ctx.scale(ratio,ratio)
      ctx.fillStyle='#cfdfdd'
      ctx.fillRect(0,0,256,256)
      ctx.lineJoin='round'
      for (const [type,x0,y0,x1,y1,points] of vectors) {
        if (type===4 && z<8) continue
        if (x0*scale>left+257 || y0*scale>top+257 || x1*scale<left-1 || y1*scale<top-1) continue
        const span = Math.max(x1-x0,y1-y0)*scale
        if (span<1 || (type===2 && (z<4 || (z<6 && span<26)))) continue
        ctx.beginPath()
        for (let i=0; i<points.length; i+=2) ctx.lineTo(points[i]*scale-left,points[i+1]*scale-top)
        if (type===0 || type===3) {
          ctx.fillStyle=type===0?'#f3efdf':'#cfdfdd'
          ctx.fill()
        } else {
          ctx.strokeStyle=type===4?'#d8c5a6b3':type===1?'#bdb49f':'#a6c5c6'
          ctx.lineWidth=type===4?Math.min(2,(z-6)*.32):type===1?(z>5?1.15:.7):(z>7?1.45:.8)
          ctx.stroke()
        }
      }
      const step=z<4?30:z<6?10:z<8?2:z<10?.5:z<12?.1:.02
      const pixel = L.point(left,top)
      const start = L.CRS.EPSG3857.pointToLatLng(pixel,z)
      const end = L.CRS.EPSG3857.pointToLatLng(pixel.add([256,256]),z)
      ctx.beginPath()
      for(let lon=Math.ceil(start.lng/step)*step;lon<end.lng;lon+=step){
        const dx=(lon+180)/360*world-left
        ctx.moveTo(dx,0); ctx.lineTo(dx,256)
      }
      for(let lat=Math.ceil(end.lat/step)*step;lat<start.lat;lat+=step){
        const dy=L.CRS.EPSG3857.latLngToPoint(L.latLng(lat,0),z).y-top
        ctx.moveTo(0,dy); ctx.lineTo(256,dy)
      }
      ctx.strokeStyle='#657f6b26';ctx.lineWidth=.7;ctx.stroke()
      return tile
    }
  })
  const map = L.map('wm-map',{
    zoomAnimation:false, fadeAnimation:false, markerZoomAnimation:false, zoomSnap:0,
    minZoom:0, maxZoom:14, maxBounds:[[-85,-196],[85,218]], maxBoundsViscosity:1,
    scrollWheelZoom:false, attributionControl:false
  })
  new Tile({attribution:'<a href="https://www.naturalearthdata.com/">Natural Earth</a>'}).addTo(map)
  L.control.attribution({prefix:'<a href="https://leafletjs.com/">Leaflet</a>'}).addTo(map)
  L.control.scale({imperial:false,maxWidth:85,position:'bottomleft'}).addTo(map)
  // Leave normal page scrolling alone until someone chooses to use the map.
  map.on('click focus',()=>map.scrollWheelZoom.enable())
  map.on('mouseout blur',e=>{if(e.type==='blur'||!map.getContainer().contains(e.originalEvent?.relatedTarget))map.scrollWheelZoom.disable()})
  const markers=L.layerGroup().addTo(map), labels=L.layerGroup().addTo(map)
  const markerFor=new Map()
  let active=stops, homeZoom, currentList, atHome=true
  function remember(){
    const {lat,lng}=map.getCenter()
    const atlas=atHome?null:{lat,lng,z:map.getZoom(),query:query.value,scroll:list.scrollTop}
    try{history.replaceState({...history.state,atlas},'')}catch{}
  }
  function openNotes(stop){
    remember()
    location.assign(stop.url)
  }
  const node=(tag,klass,text)=>{
    const el=document.createElement(tag)
    if(klass)el.className=klass
    if(text)el.textContent=text
    return el
  }
  const sourceText={journal:'Regional reference only',area:'Approximate area',photo:'Near the photograph'}
  function link(stop,withLocate){
    const row=node('div','wm-result')
    const a=node('a','',stop.name)
    a.href=stop.url
    a.addEventListener('click',remember)
    if(stop.detail)a.append(node('small','',stop.detail))
    a.append(node('small','',[stop.day+' '+stop.year,stop.place,stop.source==='journal'?'Region only':''].filter(Boolean).join(' · ')))
    a.title=stop.journal+' · '+sourceText[stop.source]
    row.append(a)
    if(withLocate){
      const locate=node('button')
      locate.type='button'
      locate.title='Locate '+stop.name+' on map'
      locate.setAttribute('aria-label',locate.title)
      locate.innerHTML='<svg width="19" height="19" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.3" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6"/><circle cx="10" cy="10" r="1.7" fill="currentColor"/><path d="M10 1v4M10 15v4M1 10h4M15 10h4"/></svg>'
      locate.onclick=()=>{
        map.closePopup()
        map.setView(stop.ll,14,{animate:false})
        const m=markerFor.get(stop)
        if(m)m.openTooltip()
        if(get('wm-map').getBoundingClientRect().top<0)root.scrollIntoView({block:'start'})
      }
      row.append(locate)
      const highlight=on=>{
        const m=markerFor.get(stop)
        if(!m)return
        m.getElement()?.classList.toggle('wm-current',on)
        if(on)m.openTooltip()
        else m.closeTooltip()
      }
      row.onmouseenter=row.onfocusin=()=>highlight(true)
      row.onmouseleave=row.onfocusout=()=>highlight(false)
    }
    return row
  }
  function results(visible,overview){
    const same=overview?'overview':visible.map(s=>s.url).join('|')+'!'+query.value
    if(currentList===same)return
    currentList=same
    list.replaceChildren()
    list.scrollTop=0
    get('wm-reset').hidden=overview
    list.classList.toggle('wm-countries',overview)
    if(overview){
      status.textContent='Explore by country'
      for(const country of countries){
        const b=node('button','wm-country',country)
        b.type='button'
        b.append(node('span','',stops.filter(s=>s.country===country).length.toString()))
        b.onclick=()=>{query.value=country; search()}
        list.append(b)
      }
    }else{
      status.textContent=count(visible.length)+(query.value && active.length===visible.length?' found':' in view')
      if(!visible.length)list.append(node('p','',active.length===0?'No matching stops. Try a town, region or shorter winery name.':'No stops here. Zoom out or select World to see the whole collection.'))
      for(const stop of [...visible].sort((a,b)=>a.rank-b.rank))list.append(link(stop,true))
    }
  }
  function fit(group){
    map.closePopup()
    const pad=map.getSize().x<490?37:58
    map.fitBounds(group.map(s=>s.ll),{paddingTopLeft:[pad,pad+14],paddingBottomRight:[pad,pad],maxZoom:13,animate:false})
  }
  function groupClick(group,center){
    const distinct=group.some(s=>!s.ll.equals(group[0].ll))
    if(distinct && map.getZoom()<13.99){
      const z=map.getZoom()
      fit(group)
      if(map.getZoom()<=z+.01)map.setView(center,Math.min(z+2,14),{animate:false})
      return
    }
    // Keep every stop at a shared address. Pan the group into view before opening the chooser.
    const panel=node('div')
    panel.append(node('div','tag',count(group.length)+' · '+group[0].place))
    for(const s of group)panel.append(link(s,false))
    const y=Math.min(109,map.getSize().y*.28), zoom=Math.max(10,map.getZoom())
    map.setView(map.unproject(map.project(center,zoom).subtract([0,y]),zoom),zoom,{animate:false})
    L.popup({autoPan:false,offset:[0,-12],maxWidth:305}).setLatLng(center).setContent(panel).openOn(map)
    panel.querySelector('a').focus({preventScroll:true})
  }
  // Merge in screen space. Recheck the centroid after each merge, so nearby groups
  // never hide one another and one address is never split by a tile boundary.
  function cluster(visible){
    const groups=[]
    for(const stop of visible){
      let point=map.latLngToContainerPoint(stop.ll), items=[stop]
      for(;;){
        const near=groups.findIndex(g=>g.point.distanceTo(point)<(g.items.length+items.length>60?51:41))
        if(near<0)break
        const [g]=groups.splice(near,1)
        point=g.point.multiplyBy(g.items.length).add(point.multiplyBy(items.length)).divideBy(g.items.length+items.length)
        items=g.items.concat(items)
      }
      groups.push({point,items})
    }
    return groups
  }
  const geography=[
    [0,3.6,57,-103,'North America'],[0,3.6,-12,-59,'South America'],[0,3.6,5,20,'Africa'],
    [0,3.6,46,96,'Asia'],[0,3.6,-25,134,'Australia'],[0,3.6,64,21,'Europe'],
    [0,4,5,-141,'Pacific Ocean',1],[0,4,24,-36,'Atlantic Ocean',1],[0,4,-22,77,'Indian Ocean',1],
    [3.6,6.7,45,-103,'United States'],[3.6,6.7,54,-111,'Canada'],[3.6,6.7,-42,172,'New Zealand'],
    [3.6,6.7,45.8,2,'France'],[3.6,6.7,40,-4,'Spain'],[3.6,6.7,42.7,13,'Italy'],
    [3.6,6.7,51.4,10.8,'Germany'],[3.6,6.7,53,-2,'England'],[3.6,6.7,48.8,19,'Slovakia'],
    [3.6,6.7,47.3,14,'Austria'],[3.6,6.7,60,15,'Sweden'],[3.6,6.7,39,22,'Greece'],
    [3.6,6.7,39.7,-8,'Portugal'],[3.6,6.7,52,20,'Poland'],[3.6,6.7,46,24,'Romania'],
    [3.6,6.7,39,34,'Türkiye'],[3.6,6.7,31,-6,'Morocco'],[3.6,6.7,31,3,'Algeria'],
    [3.6,6.7,35,16,'Mediterranean Sea',1],[3.6,6.7,55,3,'North Sea',1],
    [3.6,6.7,43,-18,'Atlantic Ocean',1],[3.6,6.7,40,-132,'Pacific Ocean',1],
    [3.6,6.7,37,-119,'California'],[3.6,6.7,46,-120,'Washington'],[3.6,6.7,43,-120,'Oregon'],
    [6,11,49.89,-119.49,'Kelowna'],[6,11,49.5,-119.59,'Penticton'],[6,11,49.18,-119.55,'Oliver'],
    [6,11,48.86,2.35,'Paris'],[6,11,45.76,4.84,'Lyon'],[6,11,47.32,5.04,'Dijon'],
    [6,11,45.46,9.19,'Milan'],[6,11,45.44,12.33,'Venice'],[6,11,43.77,11.25,'Florence'],
    [6,11,38.12,13.36,'Palermo'],[6,11,38.72,-9.14,'Lisbon'],[6,11,41.15,-8.61,'Porto'],
    [6,11,43.26,-2.93,'Bilbao'],[6,11,40.42,-3.7,'Madrid'],[6,11,37.77,-122.42,'San Francisco'],
    [6,11,49.61,6.13,'Luxembourg'],[6,11,48.58,7.75,'Strasbourg'],[6,11,48.21,16.37,'Vienna']
  ]
  function drawLabels(groups){
    const size=map.getSize(), z=map.getZoom()
    const occupied=groups.map(({point:p})=>[p.x-26,p.y-24,p.x+26,p.y+24])
    occupied.push([0,0,145,48],[0,0,49,86],[size.x-140,size.y-24,size.x,size.y])
    function label(ll,text,ocean=false,group=null,town=false){
      const pin=!!group
      const p=map.latLngToContainerPoint(ll)
      const x=p.x, y=p.y+(pin?26:0), w=Math.max(18,text.length*(pin?3.65:size.x<550?3.1:4.35))
      if(x-w<4 || y-10<0 || x+w>size.x-4 || y+10>size.y)return
      if(occupied.some(([l,t,r,b])=>x+w>l && x-w<r && y+10>t && y-10<b))return
      occupied.push([x-w-6,y-12,x+w+6,y+12])
      const textNode=node('div',pin?'wm-site':town?'wm-town':'wm-name'+(ocean?' wm-ocean':''),text)
      const caption=L.marker(ll,{keyboard:false,interactive:pin,icon:L.divIcon({
        className:'wm-label',html:textNode,iconSize:[0,0],iconAnchor:[0,pin?-28:0]})})
      if(pin)caption.on('click',()=>markerFor.get(group.items[0])?.fire('click'))
      labels.addLayer(caption)
    }
    if(z>=6 || active.length<15){
      for(const g of groups){
        const same=g.items.every(s=>s.name===g.items[0].name)
        const text=same?g.items[0].name:g.items[0].place
        if(!same && !g.items.every(s=>s.place===text))continue
        // Ignore the marker itself while fitting a caption just below it.
        const own=occupied[groups.indexOf(g)]
        own[3]=own[1]+37
        label(map.containerPointToLatLng(g.point),text,false,g)
      }
    }
    for(const [start,end,lat,lon,text,water] of geography)if(z>=start && z<end)label([lat,lon],text,water)
    if(z>=5.6){
      const bounds=map.getBounds()
      for(const [rank,lat,lon,text] of window.wineTowns){
        if(rank>2*(z-4))break
        if(bounds.contains([lat,lon]))label([lat,lon],text,false,null,true)
      }
    }
  }
  function render(){
    markers.clearLayers()
    labels.clearLayers()
    markerFor.clear()
    const bounds=map.getBounds(),z=map.getZoom()
    const visible=active.filter(s=>bounds.contains(s.ll))
    const groups=cluster(visible)
    for(const {point,items} of groups){
      const first=items[0], n=items.length, multi=n>1
      const samePlace=items.every(s=>s.ll.equals(first.ll))
      const center=multi?map.containerPointToLatLng(point):first.ll
      const description=multi?[...new Set(items.map(s=>s.country))].join(', '):sourceText[first.source]+' · '+first.place
      const title=multi?(samePlace?first.place+' · ':'')+count(n):first.name
      const size=n>=100?46:n>=10?39:34
      const icon=L.divIcon({className:'wm-dot'+(multi?(n>=100?' wm-big':''):' wm-pin wm-'+first.source),
        iconSize:[size,size],html:multi?String(n):''})
      const marker=L.marker(center,{icon,riseOnHover:true,autoPanOnFocus:false}).addTo(markers)
      const content=node('div','',title)
      content.append(node('small','',description))
      marker.bindTooltip(content,{direction:point.y<90?'bottom':'top',offset:[0,point.y<90?17:-17]})
      const el=marker.getElement()
      el.setAttribute('aria-label',title+' · '+(multi?(samePlace||z>=14?'Choose a visit':'Zoom in'):'Open notes')+' · '+description)
      el.dataset.stops=n
      const go=()=>multi?groupClick(items,center):openNotes(first)
      marker.on('click',go)
      el.addEventListener('keydown',e=>{
        if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();go()}
      })
      for(const s of items)markerFor.set(s,marker)
    }
    drawLabels(groups)
    atHome=active===stops && Math.abs(z-homeZoom)<.01 && visible.length===stops.length
    results(visible,atHome)
  }
  function measure(){
    const {x,y}=map.getSize()
    homeZoom=Math.log2(Math.min(x/256,y/132))
    map.setMinZoom(homeZoom)
  }
  function home(){
    query.value=''
    active=stops
    map.closePopup()
    map.setView([17,map.getSize().x<450?22:16],homeZoom,{animate:false})
  }
  function matching(q){
    const country=countries.find(c=>normalize(c)===normalize(q))
    if(country)return stops.filter(s=>s.country===country)
    const terms=normalize(q).split(' ').filter(Boolean)
    return terms.length?stops.filter(s=>terms.every(t=>s.search.includes(t))):stops
  }
  function search(){
    active=matching(query.value)
    if(active===stops){home();return}
    map.closePopup()
    if(active.length)fit(active)
    else render()
  }
  get('wm-home').onclick=get('wm-reset').onclick=home
  query.oninput=search
  query.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();home()}
    if(e.key==='Enter'&&active.length===1)openNotes(active[0])
  })
  map.on('movestart',()=>map.closePopup())
  measure()
  const saved=history.state?.atlas
  if(saved){
    query.value=saved.query
    active=matching(saved.query)
    map.setView([saved.lat,saved.lng],saved.z,{animate:false})
  }else home()
  map.on('moveend',render)
  render()
  if(saved)list.scrollTop=saved.scroll
  const resize=new ResizeObserver(()=>{
    const reset=atHome
    map.invalidateSize({animate:false})
    measure()
    if(reset)home()
  })
  resize.observe(map.getContainer())
})()
