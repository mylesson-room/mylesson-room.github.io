'use strict';
{
const dialog=document.getElementById('placement-dialog'),open=document.getElementById('open-placement'),close=document.getElementById('placement-close'),body=document.getElementById('placement-content');
const bankUrl='/assets/landing-winter/placement-bank.json';
const clipSeconds={'level-01.mp3':12,'level-02.mp3':11,'level-03.mp3':16};
const skippedAudio=-2;
let bank=null,index=0,answers=[],phase='intro',loadPending=false;
const el=(tag,text,attrs={})=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node};
function btn(text,cb,light=false){const b=el('button',text,{type:'button',class:light?'btn light':'btn'});b.addEventListener('click',cb);return b;}
function clear(){body.replaceChildren();}
function focusTitle(n){n.setAttribute('tabindex','-1');n.focus({preventScroll:true});body.scrollIntoView({block:'nearest'});}
function intro(){phase='intro';clear();body.append(el('p','15 заданий, из них 3 коротких аудио. Проходи в своём темпе: ответы можно менять до завершения теста.'),btn('Начать тест',begin));}
async function begin(){
 if(loadPending)return;loadPending=true;clear();body.append(el('p','Загружаем задания…'));
 try{
  if(!bank){const r=await fetch(bankUrl,{cache:'no-cache'});if(!r.ok)throw Error();const b=await r.json();
   if(!Array.isArray(b)||b.length!==15||b.filter(x=>x.type==='listening').length!==3||b.some(x=>!Array.isArray(x.options)||x.options.length!==4||!Number.isInteger(x.answer)||x.answer<0||x.answer>3))throw Error();bank=b;}
  if(!dialog.open){intro();return;}index=0;answers=Array(bank.length).fill(-1);show();
 }catch{clear();body.append(el('p','Не удалось загрузить тест. Проверь интернет и попробуй ещё раз.'),btn('Попробовать ещё раз',begin));}
 finally{loadPending=false;}
}
function show(){
 phase='quiz';clear();const q=bank[index];
 const bar=el('div',null,{class:'placement-progress'});bar.append(el('span',`Задание ${index+1} из ${bank.length}`),el('progress',null,{value:index+1,max:bank.length,'aria-label':'Прогресс теста'}));
 const h=el('h3',q.prompt,{lang:'en'});body.append(bar,h);
 if(q.passage)body.append(el('blockquote',q.passage,{lang:'en',class:'placement-passage'}));

 if(q.type==='listening'){
  const audio=el('audio',null,{controls:'',preload:'metadata',src:'/assets/landing-winter/'+q.audio,'aria-label':'Аудио к заданию','aria-describedby':'placement-clip-duration'});
  const seconds=clipSeconds[q.audio];
  const duration=el('p',seconds?'Длительность: '+seconds+' сек.':'',{id:'placement-clip-duration',class:'placement-clip-duration'});
  audio.addEventListener('loadedmetadata',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)duration.textContent='Длительность: '+Math.round(audio.duration)+' сек.';});
  const error=el('p',null,{role:'status'});
  audio.addEventListener('error',()=>{error.textContent='Аудио не загрузилось. Его можно пропустить без штрафа.'});
  body.append(el('p','Послушай запись и выбери ответ. Можно прослушать ещё раз.'),duration,audio,error);
 }
 const choices=el('fieldset',null,{class:'placement-options','aria-label':'Варианты ответа'});
 const actions=el('div',null,{class:'placement-nav'});
 const back=btn('Назад',()=>{if(index>0){index--;show()}},true);
 back.disabled=index===0;

 let chosen=false;
 const advance=value=>{
  if(chosen)return;chosen=true;
  answers[index]=value;
  if(index+1<bank.length){index++;show()}else result();
 };
 q.options.forEach((answer,j)=>{
  const option=el('button',null,{type:'button',lang:'en',class:'placement-choice','aria-pressed':String(answers[index]===j)});
  option.append(el('span',null,{class:'placement-choice-dot','aria-hidden':'true'}),el('span',answer));
  option.addEventListener('click',()=>advance(j));
  choices.append(option);
 });
 actions.append(back);
 if(q.type==='listening'){
  actions.classList.add('placement-nav-audio');
  const skip=btn('Не могу послушать сейчас',()=>advance(skippedAudio),true);
  skip.classList.add('placement-audio-skip');
  actions.append(skip);
 }
 body.append(choices,actions);focusTitle(h);
}
function result(){
 phase='result';clear();
 const correct=bank.map((q,i)=>answers[i]===skippedAudio?null:answers[i]===q.answer);
 const total=correct.filter(Boolean).length,skipped=correct.filter(value=>value===null).length,counted=bank.length-skipped;
 const bands=['A1','A2','B1','B2','C1'];
 const levels=Object.fromEntries(bands.map(b=>[b,bank.map((q,i)=>q.level===b?correct[i]:null).filter(v=>v!==null)]));
 let best='Начальный ориентир: A1';
 for(let i=0;i<bands.length;i++){
  const b=bands[i],vals=levels[b];if(vals.length<2)continue;
  const lower=bands.slice(0,i).flatMap(k=>levels[k]);const enough=lower.length===0||lower.filter(Boolean).length>=Math.ceil(lower.length*.67);
  if(enough&&vals.filter(Boolean).length>=Math.ceil(vals.length*.66))best=b;
 }
 const h=el('h3','Твой примерный уровень');body.append(h,el('div',best,{class:'placement-result-level'}),el('p',`Правильных ответов: ${total} из ${counted}.`),el('p','Это ориентир по короткому тесту: он не проверяет разговорную речь. На пробном уроке уточним уровень и разберём, что стоит подтянуть.'));
 if(skipped)body.append(el('p',skipped===bank.filter(q=>q.type==='listening').length?'Аудирование не оценивалось: все аудиозадания пропущены.':'Не учтено пропущенных аудиозаданий: '+skipped+'.',{class:'placement-skipped-note'}));
 const wrap=el('div',null,{class:'placement-result-actions'});
 const trial=el('a','Записаться на пробный урок',{class:'btn',href:'#book'});trial.addEventListener('click',()=>{dialog.close();requestAnimationFrame(()=>document.querySelector('#trial-booking-form input')?.focus({preventScroll:true}));});
 wrap.append(trial,btn('Пройти заново',intro,true),btn('Назад',()=>{index=bank.length-1;show()},true));body.append(wrap);focusTitle(h);
}
open?.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();if(phase==='intro')intro();close.focus();}});
close?.addEventListener('click',()=>dialog.close());document.getElementById('placement-start')?.addEventListener('click',begin);
}
