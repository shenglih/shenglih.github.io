(() => {
 const which = new URLSearchParams(location.search).get('country')
 const select = document.querySelector('#leafpick')
 const target = document.getElementById(location.hash.slice(1))
 if (['france','germany','austria'].includes(which) && (!target?.dataset.country || target.dataset.country.includes(which))) {
   const match = document.querySelector('.crossing a[href="'+which+'.html"]')
   if (match) {
     match.setAttribute('aria-current','page')
     const nation=match.textContent.split(' · ')[0]
     const intro=document.querySelector('.intro>.tag,.fn-intro>.tag')
     if(intro) intro.textContent=match.textContent
     const brand=document.querySelector('.brand i')
     if(brand) brand.textContent=' / '+nation
     document.querySelectorAll('header a[href="index.html"]').forEach(a=>a.href=which+'.html')
     document.querySelectorAll('a[href="transcript.html"],a[href="field-notes.html"],a[href^="transcript.html#leaf"]').forEach(a=>{
       const dest=new URL(a.href)
       dest.searchParams.set('country',which)
       a.href=dest
     })
     const link=document.createElement('a')
     link.href = location.pathname.split('/').pop()
     link.textContent = 'Show both countries'
     document.querySelector('.crossing').appendChild(link)
     document.querySelectorAll('article[data-country]').forEach(a=>{
       if(!a.dataset.country.split(' ').includes(which)) {
         if(select) select.querySelector('option[value="'+a.id.slice(4)+'"]')?.remove()
         a.remove()
       }
     })
   }
 }
 if (select) select.onchange=()=>{
   if (!select.value) return
   const q = document.querySelector('#query')
   q.value=''; if(document.querySelector('#only')) document.querySelector('#only').checked=false
   q.dispatchEvent(new Event('input'))
   location.hash='leaf'+select.value
   document.getElementById('leaf'+select.value)?.scrollIntoView()
   select.value=''
 }
})()
