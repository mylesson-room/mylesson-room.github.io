const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const read = path=>fs.readFileSync(path,'utf8');
const ielts = read('assets/gostudy-ielts-reading.js');
const setup = ielts.slice(ielts.indexOf('let reviewedPanelNumber='), ielts.indexOf('function bindExtraPractice'));
const mock = {esc:String, payload:{questions:['features','claims','completion'].flatMap(kind=>
    Array.from({length:4},(_,i)=>[kind+'-'+i,kind,'Synthetic question']))}};
vm.runInNewContext(setup+
  ';globalThis.core=["features","claims","completion"].map(questionsOf);'+
  'globalThis.extra=makeExtraPages({title:"Text",paragraphs:Array(6).fill("Passage"),headings:[["i","Heading"]],'+
  'sets:[["headings",6],["facts",4],["completion",3]].map(([key,n])=>({key,label:key,instruction:"Read.",questions:Array.from({length:n},(_,i)=>[i+1,"Synthetic question"])}))});',
  mock);
assert.equal([...mock.core[0].matchAll(/data-reviewed-row="ielts-matching-information"/g)].length,4);
[7,10].forEach((id,i)=>assert.equal([...mock.core[i+1].matchAll(new RegExp('data-reviewed-row="'+id+'"','g'))].length,4));
[6,4,3].forEach((n,i)=>assert.equal([...mock.extra[i+1].matchAll(/data-extra-question="/g)].length,n));
assert.match(ielts,/function makePages\(\)\{\s+reviewedPanelNumber=0;/);
const finance = read('business-ai-finance-b2-02.html');
const f = JSON.parse(finance.match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);
assert.equal(f.key,'gostudy-business-ai-finance-b2-02-v1');
assert.equal(f.pages.length,7);
const financeJS = read('assets/gostudy-homework.js');
const financeAlias = read('assets/fluenvia-michael-light-loader.js');
assert.match(financeAlias,/fetch\('business-ai-finance-b2-02.html'/);
assert.match(financeAlias,/GoStudyHomework\.renderLesson\(window\.GoStudyLesson\)/);
assert.match(financeJS,/if\(config\.key!=='gostudy-business-ai-finance-b2-02-v1'\)return;/);
assert.deepEqual([f.warmupQuestions.length,f.vocab.length,f.reading.length,f.gaps.length],[4,8,4,6]);
const placement = read('assets/gostudy-placement.js');
assert.match(placement,/tools\.dataset\.reviewedMechanism = '43';/);
assert.match(placement,/button\.dataset\.reviewedMechanism = '47';/);
assert.match(placement, /if \(step\.speaking && !teacher\) addRecorder/);
assert.match(placement, /if \(step\.id === 'marking'\)/);
assert.match(read('assets/gostudy-v1-exercises.js'),/class="lead reviewed-exercise-instruction"/);
console.log('IELTS 12+13 question fixture; canonical Finance fixture (7 panels, 22 grouped prompts + 4 registered on-page fields); placement timer/recorder/score role guards.');
