const assert=require('node:assert/strict'),fs=require('node:fs'), vm=require('node:vm');
for(const file of ['gostudy-sweden02-michael-listening','gostudy-sweden03-listening']){
 const s=fs.readFileSync('assets/'+file+'.js','utf8');
 const isNative=file.includes('02'), start=s.indexOf(isNative?'   const reviewed=':'    const reviewed=');
 const stop=s.indexOf('else panel.prepend(box);',start)+'else panel.prepend(box);'.length;
 assert.ok(start>=0&&stop>start);
 const snippet=s.slice(start,stop);
 for(const [modern,title,expected] of [[true,true,'title'],[true,false,'activity head'],[false,true,'lead'],[false,false,'lead']]){
   const box={dataset:{}}, calls=[];
   const via=x=>({after:y=>{assert.equal(y,box);calls.push(x);}});
   const panel={hasAttribute:()=>modern, querySelector:q=>q.includes('.reviewed-exercise-title')?(title?via('title'):null):
      q.includes('.activity-head')?via('activity head'):q==='.lead'?via('lead'):null,
     prepend:()=>{throw Error('Player must be after instructions or heading in this fixture');}};
   vm.runInNewContext(snippet,{panel,box});
   assert.deepEqual(calls,[expected],file);
   assert.equal(box.dataset.reviewedMedium,modern?'listening':undefined,file);
 }
 assert.match(s,/summary.textContent='Transcript';/);
 assert.match(s,isNative?/player\.controls=true;player\.preload='metadata';player\.src=source;/:/speechSynthesis\.speak\(utterance\)/);
}
console.log('Sweden native MP3 and speech synthesis adapters: title-first ordering, legacy fallback and transcript hooks unchanged.');
