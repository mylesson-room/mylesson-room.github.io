'use strict';
{
 document.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{let p=b.closest('.word-panel'),yes=b.dataset.choice==='true';p.querySelectorAll('[data-choice]').forEach(x=>{x.removeAttribute('data-right');x.removeAttribute('data-wrong')});b.setAttribute(yes?'data-right':'data-wrong','');p.querySelector('.feedback').textContent=yes?'Верно!':'Попробуй ещё раз.'}));
 document.querySelector('#write form').addEventListener('submit',e=>{e.preventDefault();let input=e.currentTarget.querySelector('input');let yes=input.value.trim().toLowerCase()==='available';input.toggleAttribute('data-right',yes);input.toggleAttribute('data-wrong',!yes);document.querySelector('#write .feedback').textContent=yes?'Верно!':'Проверь написание и попробуй ещё раз.'});
 const audio=document.querySelector('#word-audio');document.querySelector('#play-word').addEventListener('click',()=>{audio.currentTime=0;audio.play().catch(()=>{document.querySelector('#listen .feedback').textContent='Не удалось воспроизвести. Попробуй ещё раз.'})});
 const variant=new URLSearchParams(location.search).get('cards');if(variant==='2'||variant==='3')document.querySelector('.collage').dataset.layout=variant;
}
{
 const hero=document.querySelector('#winter-hero'),letter=document.querySelector('#winter-t'),less=matchMedia('(prefers-reduced-motion:reduce)'), phone=matchMedia('(max-width:720px), (pointer:coarse)');
 const hat='<path fill="#d63754" d="M8 29Q14 5 34 9q8 2 10 13l-9-2-5 11Z"/><path fill="#fff" stroke="#dde6f6" stroke-width=".85" d="M7 25q14 2 23 0l1 7q-14 3-25 0Z"/><circle cx="43" cy="22" r="5" fill="#fff" stroke="#dde6f6" stroke-width=".8"/>';
 function art(w){return '<svg viewBox="0 0 64 72" aria-hidden="true"><g stroke-linecap="round"><path class="santa-leg" d="m27 54-8 11m19-10 9 9" stroke="#333c55" stroke-width="8"/><path d="m22 42-9 6m28-7 13-8" stroke="#be2944" stroke-width="8"/><circle cx="55" cy="32" r="4" fill="#ffe6d3"/><path d="M26 37h13l7 20H18Z" fill="#c92e48"/><path d="M22 52h20" stroke="#303851" stroke-width="4"/><path d="M31 51h6v3h-6Z" fill="#efb56a"/><g class="santa-head"><circle cx="32" cy="26" r="15" fill="#ffd1ac"/><path d="M18 29q4 24 14 19t14-19q-6 6-14 5t-14-5" fill="#fff"/><ellipse cx="27" cy="25" rx="5" ry="6" fill="#fff"/><ellipse cx="38" cy="24" rx="5" ry="6" fill="#fff"/><circle cx="29" cy="24" r="2.4" fill="#253349"/><circle cx="40" cy="23" r="2.4" fill="#253349"/><circle cx="33" cy="31" r="3" fill="#ec977f"/>'+(w?'<g transform="translate(4 -9) scale(.95)">'+hat+'</g>':'<path d="M24 14q3-6 8-5t8 6" stroke="#eee6df" stroke-width="3" fill="none"/>')+'</g></g></svg>';}
 const h=document.createElement('button'),s=document.createElement('button');
 h.type='button';h.className='winter-hat';h.setAttribute('aria-label','Надеть шапку на Деда Мороза');h.innerHTML='<svg viewBox="0 0 50 40" aria-hidden="true">'+hat+'</svg>';
 const title=letter.closest('h1');title.style.position='relative';hero.append(h);
 s.type='button';s.className='winter-santa';s.tabIndex=-1;s.setAttribute('aria-label','Дед Мороз: включить зимнюю дискотеку');s.setAttribute('aria-hidden','true');s.innerHTML=art(false);hero.append(s);
 let size,x,y,tx,ty,inside=false,won=false,frame=0,ac;
 function positionHat(){if(won||phone.matches)return;const r=letter.getBoundingClientRect(),tr=hero.getBoundingClientRect();h.style.left=(r.left-tr.left+r.width*.10)+'px';h.style.top=(r.top-tr.top-r.height*.17)+'px'}
 function prime(){if(less.matches)return;try{const A=window.AudioContext||window.webkitAudioContext;if(A){if(!ac||ac.state==='closed')ac=new A();ac.resume().catch(()=>{})}}catch{}}
 function fanfare(){if(!ac||ac.state!=='running')return;[523.25,659.25,783.99,1046.5].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.12;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.065,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.29);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.30)});setTimeout(()=>ac.close().catch(()=>{}),950)}
 function bounds(){size=Math.max(30,Math.min(85,parseFloat(getComputedStyle(letter).fontSize)*.87));s.style.width=s.style.height=size+'px';return hero.getBoundingClientRect()}
 const asPos=(a,b)=>'translate('+a+'px,'+b+'px)';
 function land(){const b=bounds(),r=letter.getBoundingClientRect();return[r.left-b.left+(r.width-size)/2,Math.max(0,r.top-b.top-size*(phone.matches?.71:.65))]}
 const deer='<svg viewBox="-67 0 182 61" fill="none" aria-hidden="true"><g stroke-linejoin="round"><path d="M-13 35q11 6 26 0m-28 4L21 31" stroke="#e4bf75" stroke-width="1.6" fill="none"/><path d="M13 27q-1 6 2 11" stroke="#bc794b" stroke-width="2" fill="none"/><rect x="-56" y="23" width="20" height="19" rx="2" fill="#4275a2" stroke="#e1f5ff"/><path d="M-46 23v19m-10-10h20" stroke="#c4eafb" stroke-width="2"/><rect x="-35" y="13" width="21" height="28" rx="2" fill="#b95063" stroke="#ffe8bb"/><path d="M-24 13v28m-11-15h21m-10-12q-12-2-8-7 4-4 8 7 6-12 9-7 4 5-9 7" stroke="#ffe6bd" stroke-width="2" fill="none"/><rect x="-15" y="28" width="14" height="14" rx="2" fill="#4f8b81" stroke="#dcffe9"/><path d="M-8 28v14m-7-7h14" stroke="#c8f1d6" stroke-width="1.6"/><path d="M-63 36q35 13 64-2l-4 10q-4 7-16 7h-32q-8-3-12-15Z" fill="#974859" stroke="#ffe0a6" stroke-width="1.7"/><path d="M-61 53q1 4 7 4h46q15 0 15-11M-49 49l-3 7m32-5 3 6" stroke="#f8d38b" stroke-width="2.2" stroke-linecap="round" fill="none"/></g><path d="M20 39c12-11 21-13 36-11l14-4 7-13 12-3 9 5-3 8-10 2-4 13-17 8-9-2-4 6-12 11h-9l20-19-9 1-18 11h-8l17-14-7-2-13 10H7l13-11-4-5-7-4 9-2 5 4Z" fill="currentColor"/><path d="m79 13-5-7 2-5m6 11 2-6 5-4m-12 6-7-2m14 1 5 1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="88" cy="15" r="1.5" fill="#2a264d"/></svg>';
 function party(){
  if(hero.querySelector('.winter-disco'))return;
  const d=document.createElement('div');d.className='winter-disco';d.setAttribute('aria-hidden','true');
  d.innerHTML='<img class="winter-ball" src="/assets/landing-winter/disco-silver.svg" alt="">'+Array.from({length:5},(_,i)=>'<i class="winter-deer deer-'+(i+1)+'">'+deer+'</i>').join('');
  hero.append(d);setTimeout(()=>d.remove(),less.matches?1800:5050);fanfare();
 }
 function win(){if(won||phone.matches)return;won=true;const focused=document.activeElement===h;h.hidden=true;if(focused)hero.querySelector('.actions a').focus({preventScroll:true});s.style.visibility='visible';s.innerHTML=art(true);const [a,b]=land();if(!less.matches&&x!=null)s.animate([{transform:asPos(x,y)},{transform:asPos((x+a)/2,Math.min(y,b)-16)},{transform:asPos(a,b)}],{duration:440,easing:'ease-out'});s.style.transform=asPos(a,b);s.className='winter-santa dance';party()}
 function adapt(){
  if(phone.matches){h.hidden=true;s.className='winter-santa dance touch-santa';s.tabIndex=0;s.removeAttribute('aria-hidden');s.style.visibility='visible';s.innerHTML=art(true);s.style.transform=asPos(...land());}
  else {s.tabIndex=-1;s.setAttribute('aria-hidden','true');h.hidden=won;s.className='winter-santa'+(won?' dance':'');s.style.visibility=won?'visible':'hidden';s.innerHTML=art(won);inside=false;if(won)s.style.transform=asPos(...land());else positionHat();}
 }
 function tick(){frame=0;if(won||phone.matches||!inside)return;x+=(tx-x)*.185;y+=(ty-y)*.185;s.style.transform=asPos(x,y);const b=hero.getBoundingClientRect(),r=h.getBoundingClientRect();if(Math.hypot(b.left+x+size/2-r.left-r.width/2,b.top+y+size/2-r.top-r.height/2)<size*.45){win();return}frame=requestAnimationFrame(tick)}
 hero.addEventListener('pointermove',e=>{if(won||phone.matches||less.matches||e.pointerType!=='mouse')return;const b=bounds(),r=h.getBoundingClientRect();tx=Math.max(0,Math.min(b.width-size,e.clientX-b.left-size*.5-60));ty=Math.max(0,Math.min(b.height-size,e.clientY-b.top-size*.5+25));if(Math.hypot(e.clientX-r.left-r.width*.5,e.clientY-r.top-r.height*.5)<31){tx=r.left-b.left+(r.width-size)*.5;ty=Math.max(0,r.top-b.top+(r.height-size)*.5)}if(!inside){x=tx;y=ty;inside=true}s.style.visibility='visible';s.className='winter-santa run';if(!frame)frame=requestAnimationFrame(tick)});
 hero.addEventListener('pointerleave',()=>{if(!won&&!phone.matches){inside=false;s.style.visibility='hidden'}});hero.addEventListener('pointerdown',prime,{once:true});h.addEventListener('click',async()=>{prime();if(ac&&ac.state!=='running')await ac.resume().catch(()=>{});win()});s.addEventListener('click',()=>{if(!phone.matches)return;prime();if(ac&&ac.state!=='running'){ac.resume().catch(()=>{});party()}else party()});window.addEventListener('resize',adapt);phone.addEventListener('change',adapt);adapt();document.fonts.ready.then(adapt);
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
