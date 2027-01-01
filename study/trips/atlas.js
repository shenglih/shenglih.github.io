document.querySelectorAll('.atlas').forEach(panel=>{
 const pins=[...panel.querySelectorAll('svg a')], groups=[...panel.querySelectorAll('details')];
 const svg=panel.querySelector("svg"), first=pins[0];
 for(const pin of pins){for(const leader of pin.querySelectorAll("path,circle[r=\"3\"]")){leader.style.pointerEvents="none";svg.insertBefore(leader,first);}}
 groups.forEach((group,i)=>{
  group.addEventListener('toggle',()=>pins[i]?.classList.toggle('here',group.open));
  pins[i]?.addEventListener('click',e=>{
   e.preventDefault();
   groups.forEach(other=>other.open=group===other);
   group.querySelector('summary').focus({preventScroll:true});
   group.scrollIntoView({block:'nearest'});
  });
 });
});
