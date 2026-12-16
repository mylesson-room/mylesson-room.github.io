'use strict';
{
 const link=document.getElementById('hero-trial-cta');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 if(link&&window.HTMLCanvasElement){
  const clamp=(n)=>Math.min(1,Math.max(0,n));
  const random=(i,k)=>{const n=Math.sin(i*97.17+k*18.193+90.21)*30253.72;return n-Math.floor(n)};
  const c=(rgb,a)=>'rgba('+rgb.join(',')+','+clamp(a)+')';
  const ice=[121,198,227],snow=[244,253,255],ember=[255,152,58];
  let canvas=null,g=null,raf=0,started=0,pending=0,pressed=-Infinity,hovering=false,lastFrame=0;
  function prepare(){
   if(!canvas){
    canvas=document.createElement('canvas');canvas.id='trial-cta-frost';canvas.hidden=true;
    canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
    g=canvas.getContext('2d',{alpha:true});
   }
   return !!g;
  }
  function clear(){
   if(raf)cancelAnimationFrame(raf);raf=0;
   if(canvas)canvas.hidden=true;
   link.classList.remove('trial-glowing');
  }
  function line(x,y,x2,y2,color,w){
   g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
  }
  function sprig(x,y,angle,length,progress,opacity){
   const a=length*progress;if(a<1)return;
   const dx=Math.cos(angle),dy=Math.sin(angle);
   line(x,y,x+dx*a,y+dy*a,c(ice,.78*opacity),.85);
   for(let i=1;i<8;i++){
    const d=i*length/9;if(d>a)break;
    const l=Math.min(a-d,length*(.24-.016*i)),sx=x+d*dx,sy=y+d*dy;
    for(const k of [-1,1]){
     const z=angle+k*.98,tx=sx+Math.cos(z)*l,ty=sy+Math.sin(z)*l;
     line(sx,sy,tx,ty,c(snow,.91*opacity),1);
     line(sx,sy,tx,ty,c(ice,.57*opacity),.5);
     if(l>9)for(let j=1;j<3;j++){
      const bx=sx+(tx-sx)*j/3,by=sy+(ty-sy)*j/3;
      line(bx,by,bx+Math.cos(z+k*.75)*l*.24,by+Math.sin(z+k*.75)*l*.24,c(ice,.48*opacity),.48);
     }
    }
   }
  }
  function flame(x,y,h,w,bend,a){
   const q=g.createLinearGradient(x,y-h,x,y+3);
   q.addColorStop(0,c([255,92,25],a*.28));q.addColorStop(.42,c([255,105,19],a*.89));
   q.addColorStop(.76,c([255,174,42],a));q.addColorStop(1,c([255,239,165],a));
   g.fillStyle=q;g.beginPath();g.moveTo(x-w,y+3);
   g.bezierCurveTo(x-w*1.04,y-h*.35,x+bend*.53,y-h*.64,x+bend,y-h);
   g.bezierCurveTo(x+bend+w*.44,y-h*.66,x+w*.14,y-h*.49,x+w*.61,y-h*.37);
   g.quadraticCurveTo(x+w*1.13,y-h*.19,x+w,y+3);g.closePath();g.fill();
   g.fillStyle=c([255,245,170],a*.74);g.beginPath();g.moveTo(x-w*.41,y);
   g.quadraticCurveTo(x-w*.45,y-h*.29,x+bend*.49,y-h*.56);
   g.quadraticCurveTo(x-bend*.13,y-h*.26,x+w*.40,y);g.fill();
  }
  function draw(now){
   raf=0;
   if(reduced.matches||document.hidden||document.querySelector('dialog[open]')){clear();return;}
   const t=Math.max(.002,(now-started)/1000),r=link.getBoundingClientRect();
   if((!hovering&&t>1.05)||r.bottom<0||r.top>innerHeight){clear();return;}
   if(hovering&&lastFrame&&now-lastFrame<28){raf=requestAnimationFrame(draw);return;}
   lastFrame=now;
   const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5);
   const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
   if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   const grow=1-(1-clamp(t/.48))**2,fade=hovering?1:1-clamp((t-.58)/.47),power=grow*fade;
   const rim=Math.min(135,Math.max(72,w*.12));
   for(let side=0;side<4;side++){
    const x=side===1?w:0,y=side===3?h:0;
    const q=g.createLinearGradient(x,y,x+(side===0?rim:side===1?-rim:0),y+(side===2?rim:side===3?-rim:0));
    q.addColorStop(0,c(ice,.46*power));q.addColorStop(.45,c(snow,.22*power));q.addColorStop(1,c(ice,0));g.fillStyle=q;
    if(side<2)g.fillRect(side===0?0:w-rim,0,rim,h);
    else g.fillRect(0,side===2?0:h-rim,w,rim);
   }
   const count=w<650?56:72;
   for(let i=0;i<count;i++){
    const side=i%4,x=side===0?0:side===1?w:random(i,1)*w,y=side===2?0:side===3?h:random(i,2)*h;
    const a=(side===0?0:side===1?Math.PI:side===2?Math.PI/2:-Math.PI/2)+(random(i,3)-.5)*1.41;
    sprig(x,y,a,26+random(i,4)*92,clamp((grow-random(i,5)*.33)*1.49),fade);
   }
   const middle=(r.left+r.right)/2;
   const q=g.createRadialGradient(middle,r.top+6,0,middle,r.top+6,r.width*.69);
   q.addColorStop(0,c(ember,.37*power));q.addColorStop(.63,c(ember,.14*power));q.addColorStop(1,c(ember,0));
   g.fillStyle=q;g.fillRect(r.left-45,r.top-52,r.width+90,r.height+102);
   for(let i=0;i<13;i++){
    const x=r.left+7+i*(r.width-14)/12;
    const height=(.50+random(i,1)*.52)*(.78+.22*Math.sin(t*17+i*1.1))*29*power;
    if(height>1)flame(x,r.top+3,height,4+random(i,2)*3,Math.sin(i*.84+t*10)*5,.94*power);
   }
   canvas.hidden=false;raf=requestAnimationFrame(draw);
  }
  function start(){
   if(reduced.matches||document.hidden||!prepare())return false;
   if(!raf){started=performance.now();lastFrame=0;raf=requestAnimationFrame(draw);}
   link.classList.add('trial-glowing');
   return true;
  }
  link.addEventListener('pointerenter',e=>{
   if(e.pointerType==='mouse'){hovering=true;start();}
  },{passive:true});
  link.addEventListener('pointerleave',e=>{
   if(e.pointerType==='mouse'){hovering=false;clear();}
  },{passive:true});
  link.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'||!e.isPrimary||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   pressed=performance.now();start();
  },{passive:true});
  link.addEventListener('pointercancel',()=>{pressed=-Infinity;if(!pending)clear();},{passive:true});
  link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.detail===0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduced.matches||!document.querySelector('#book'))return;
   if(e.pointerType==='mouse'||hovering){clear();return;}
   if(!start())return;
   e.preventDefault();
   if(pending)return;
   const elapsed=performance.now()-pressed;
   const left=elapsed<600?Math.max(25,520-elapsed):100;
   pending=setTimeout(()=>{
    pending=0;
    if(location.hash==='#book'){document.querySelector('#book')?.scrollIntoView();}
    else location.hash='book';
   },left);
  });
  reduced.addEventListener('change',()=>{if(reduced.matches){clear();if(pending){clearTimeout(pending);pending=0;location.hash='book';}}});
  addEventListener('pagehide',()=>{clear();clearTimeout(pending);pending=0});
 }
}
