'use strict';
{
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const compact=matchMedia('(max-width:720px)');
 const shape='<svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M9 1v16M2.07 5l13.86 8m0-8L2.07 13M7 3l2 2 2-2m-4 12 2-2 2 2M2.7 7.7l2.8-.7-.8-2.8m8.6 9.6-.8-2.8 2.8-.7M13.3 4.2 12.5 7l2.8.7m-10.6 6.1.8-2.8-2.8-.7" stroke="currentColor" stroke-width="1.12" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const jitter=(a,b)=>a+Math.random()*(b-a);
 let layer;
 function tune(e,initial){
   const t=jitter(18,32), reach=Math.random()<.28?jitter(74,106):jitter(41,73);
   e.style.setProperty('--snow-x',jitter(-8,100)+'vw');
   e.style.setProperty('--snow-dx',jitter(12,27)+'vw');
   e.style.setProperty('--snow-y',reach+'vh');
   e.style.setProperty('--snow-period',t+'s');
   e.style.setProperty('--snow-phase',(initial?-jitter(0,t*.94):0)+'s');
   e.style.setProperty('--snow-alpha',jitter(.30,.58));
 }
 function refresh(){
   layer?.remove();
   if(reduced.matches)return;
   layer=document.createElement('div');layer.className='landing-snow-wind';layer.setAttribute('aria-hidden','true');
   const snowCount=compact.matches?8:18;
   for(let i=0;i<snowCount;i++){
     const e=document.createElement('i');const flake=i%5<3;
     e.className=flake?'snow-crystal':'snow-speck';
     if(flake)e.innerHTML=shape;
     e.style.setProperty('--snow-size',jitter(flake?6:1.2,flake?12:3.6)+'px');
     tune(e,true);
     layer.append(e);
   }
   document.body.append(layer);
 }
 reduced.addEventListener('change',refresh);
 compact.addEventListener('change',refresh);
 refresh();
}
