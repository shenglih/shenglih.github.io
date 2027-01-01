(() => {
 const one = sel => document.querySelector(sel)
 const all = sel => Array.from(document.querySelectorAll(sel))
 const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/æ/g,'ae').replace(/ß/g,'ss')
 const rows = all('.fieldentry').map(el => [el, clean(el.textContent)])
 const buttons = all('[data-pick]')
 const input = one('#fn-search'), trip = one('#fn-trip'), reset = one('#fn-clear')
 let category = ''
 function update() {
  const q = clean(input.value).trim().split(/\s+/)
  let n = 0
  for (const [el, text] of rows) {
   el.hidden = Boolean((trip?.value && trip.value !== el.dataset.trip) ||
     !el.dataset.category.includes(category) || !q.every(word => text.includes(word)))
   if (!el.hidden) n++
  }
  for (const btn of buttons) btn.setAttribute('aria-pressed', String(category === btn.dataset.pick))
  one('#fn-count').textContent = n + (n===1 ? ' note' : ' notes')
  one('#fn-empty').hidden = n > 0
  reset.hidden = !(input.value || category || trip?.value)
 }
 function clear() {
  input.value = category = ''
  if (trip) trip.value = ''
  update()
 }
 function refresh() {
  update()
  const bar = one('.fn-controls')
  if (bar.getBoundingClientRect().top <= 1 && getComputedStyle(bar).position === 'sticky') {
   window.scrollTo(0, window.scrollY + one('.fn-intro').getBoundingClientRect().bottom)
  }
 }
 for (const btn of buttons) btn.onclick = () => {category = btn.dataset.pick;refresh()}
 input.oninput = refresh
 if (trip) trip.onchange = refresh
 reset.onclick = () => {clear();input.focus()}
 one('.fn-controls').hidden = false
 update()
 function reveal(){
  const el = document.getElementById(location.hash.slice(1))
  if (el?.matches('.fieldentry')) {
   if (el.hidden) clear()
   el.scrollIntoView()
  }
 }
 window.addEventListener('hashchange', reveal)
 reveal()
})()
