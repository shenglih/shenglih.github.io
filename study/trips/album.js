function filterAlbum(){
 const k=$('#kind').value,q=norm($('#findpic').value.trim()),day=$('#pickdate').value
 let n=0
 for(const group of all('.albumday')){
  let count=0
  for(const e of group.querySelectorAll('figure')){
   e.hidden=!!((day&&group.dataset.day!==day)||(k!=='all'&&!e.dataset.kind.includes(k))||!norm(e.textContent).includes(q))
   if(!e.hidden)count++
  }
  n+=count;group.hidden=!count
 }
 $('#qty').textContent=n+' shown'
 $('#nothing').hidden=n>0
}
$('#kind').onchange=$('#pickdate').onchange=$('#findpic').oninput=filterAlbum
filterAlbum()
