'use strict';
{
 const mobile=matchMedia('(max-width:720px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const cards=[...document.querySelectorAll('#words .word-deck .word-panel')];
 const seen=new WeakSet();let watcher;
 function watch(){
  watcher?.disconnect();
  cards.forEach(c=>c.classList.remove('word-arrival'));
  if(!mobile.matches||reduced.matches||!('IntersectionObserver' in window))return;
  watcher=new IntersectionObserver(entries=>{for(const entry of entries){
   const c=entry.target;
   if(!entry.isIntersecting||entry.intersectionRatio<.48||seen.has(c)||c.matches(':focus-within'))continue;
   seen.add(c);watcher.unobserve(c);c.classList.add('word-arrival');
   c.addEventListener('animationend',()=>c.classList.remove('word-arrival'),{once:true});
  }},{threshold:[.48]});
  cards.filter(c=>!seen.has(c)).forEach(c=>watcher.observe(c));
 }
 mobile.addEventListener('change',watch);reduced.addEventListener('change',watch);watch();
}
