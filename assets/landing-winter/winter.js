'use strict';
{
 document.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{let p=b.closest('.word-panel'),yes=b.dataset.choice==='true';p.querySelectorAll('[data-choice]').forEach(x=>{x.removeAttribute('data-right');x.removeAttribute('data-wrong')});b.setAttribute(yes?'data-right':'data-wrong','');p.querySelector('.feedback').textContent=yes?'Верно!':'Попробуй ещё раз.'}));
 document.querySelector('#write form').addEventListener('submit',e=>{e.preventDefault();let input=e.currentTarget.querySelector('input');let yes=input.value.trim().toLowerCase()==='available';input.toggleAttribute('data-right',yes);input.toggleAttribute('data-wrong',!yes);document.querySelector('#write .feedback').textContent=yes?'Верно!':'Проверь написание и попробуй ещё раз.'});
 const audio=document.querySelector('#word-audio');document.querySelector('#play-word').addEventListener('click',()=>{audio.currentTime=0;audio.play().catch(()=>{document.querySelector('#listen .feedback').textContent='Не удалось воспроизвести. Попробуй ещё раз.'})});
 const variant=new URLSearchParams(location.search).get('cards');if(variant==='2'||variant==='3')document.querySelector('.collage').dataset.layout=variant;
}
{
 const letter=document.querySelector('#winter-t');
 const hat='<path fill="#d63754" d="M8 29Q14 5 34 9q8 2 10 13l-9-2-5 11Z"/><path fill="#fff" stroke="#dde6f6" stroke-width=".85" d="M7 25q14 2 23 0l1 7q-14 3-25 0Z"/><circle cx="43" cy="22" r="5" fill="#fff" stroke="#dde6f6" stroke-width=".8"/>';
 function art(w){return '<svg viewBox="0 0 64 72" aria-hidden="true"><g stroke-linecap="round"><path class="santa-leg" d="m27 54-8 11m19-10 9 9" stroke="#333c55" stroke-width="8"/><path d="m22 42-9 6m28-7 13-8" stroke="#be2944" stroke-width="8"/><circle cx="55" cy="32" r="4" fill="#ffe6d3"/><path d="M26 37h13l7 20H18Z" fill="#c92e48"/><path d="M22 52h20" stroke="#303851" stroke-width="4"/><path d="M31 51h6v3h-6Z" fill="#efb56a"/><g class="santa-head"><circle cx="32" cy="26" r="15" fill="#ffd1ac"/><path d="M18 29q4 24 14 19t14-19q-6 6-14 5t-14-5" fill="#fff"/><ellipse cx="27" cy="25" rx="5" ry="6" fill="#fff"/><ellipse cx="38" cy="24" rx="5" ry="6" fill="#fff"/><circle cx="29" cy="24" r="2.4" fill="#253349"/><circle cx="40" cy="23" r="2.4" fill="#253349"/><circle cx="33" cy="31" r="3" fill="#ec977f"/>'+(w?'<g transform="translate(4 -9) scale(.95)">'+hat+'</g>':'<path d="M24 14q3-6 8-5t8 6" stroke="#eee6df" stroke-width="3" fill="none"/>')+'</g></g></svg>';}
 if(letter){
   const santa=document.createElement('span');
   santa.className='winter-santa dance stationary-santa';
   santa.setAttribute('aria-hidden','true');
   santa.innerHTML=art(true);
   letter.append(santa);
 }
}

{
 const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
 const cards=[...document.querySelectorAll('.editorial-stage .mainshot, .editorial-stage .float, .sections .scene .surface')];
 for(const card of cards){
  card.dataset.hoverTilt='';
  let frame=0, latest=null;
  const reset=()=>{if(frame)cancelAnimationFrame(frame);frame=0;latest=null;card.classList.remove('is-tilting');card.style.removeProperty('--hover-axis-x');card.style.removeProperty('--hover-axis-y');card.style.removeProperty('--hover-angle')};
  card.addEventListener('pointermove',e=>{
   if(!fine.matches||e.pointerType!=='mouse'||e.buttons!==0)return;
   latest=[e.clientX,e.clientY];
   if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;if(!latest)return;
    const r=card.getBoundingClientRect(),unit=(n)=>Math.min(1,Math.max(-1,n));
    const x=unit(2*(latest[0]-r.left)/r.width-1),y=unit(2*(latest[1]-r.top)/r.height-1),m=Math.hypot(x,y);
    card.style.setProperty('--hover-axis-x',(-y||0).toFixed(3));
    card.style.setProperty('--hover-axis-y',(x||(!y?1:0)).toFixed(3));
    card.style.setProperty('--hover-angle',(Math.min(7,m*7)).toFixed(2)+'deg');
    card.classList.add('is-tilting');
   });
  },{passive:true});
  for(const event of ['pointerleave','pointercancel','pointerdown'])card.addEventListener(event,reset,{passive:true});
  fine.addEventListener('change',reset);
 }
}
