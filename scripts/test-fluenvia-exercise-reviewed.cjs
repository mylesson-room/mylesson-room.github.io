const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const css = fs.readFileSync('assets/fluenvia-exercise-reviewed.css','utf8');
const src = fs.readFileSync('assets/gostudy-v1-exercises.js','utf8');
function render(steps, flags = []) {
  const pageRoot = {innerHTML:'',querySelectorAll:()=>[]};
  const document = {getElementById:()=>pageRoot,addEventListener(){},body:{hasAttribute:x=>x==='data-reviewed-lesson'||flags.includes(x),getAttribute:x=>x==='data-page-scope' && flags.includes('general-a1-1a')?'general-a1-1a':null}};
  const window = {GoStudyOptionPicker:{markup:()=>'<details class="definition-picker"></details>'}};
  vm.runInNewContext(src,{document,window});
  const result = window.GoStudyExercises.render({steps},escape);
  return {html:pageRoot.innerHTML,result};
}
const steps = [
  {id:'read',type:'choice',title:'1 · A Rainy Saturday',instruction:'Read the text, then answer the questions.',
    source:['One <clear> paragraph.'],items:[['When?', ['At noon','At night'],0]]},
  {id:'image',type:'write',title:'At the café',instruction:'Look at the picture and answer the questions.',
    photo:{src:'https://example.test/scene.webp',alt:'People at a station',caption:'At the station',prompt:'Who is waiting?'}},
  {id:'gap',type:'gap',title:'Add one word',instruction:'Complete the sentence.',items:[['It ___ cold.', ['is','are'],0]]},
  {id:'order',type:'order',title:'Order the events',instruction:'Put the events in order.',items:['A','B'],order:[1,0]},
  {id:'legacy',type:'write',title:'Legacy',instruction:'Read carefully.',html:'<p id="legacy-content">Legacy HTML</p>'},
];
const {html,result} = render(steps);
assert.equal((html.match(/data-fluenvia-exercise-presentation="reviewed-02"/g)||[]).length,4);
assert.match(html,/<span class="reviewed-exercise-number" aria-hidden="true">1<\/span><p[^>]*>Read the text, then answer the questions\.<\/p>/);
assert.match(html,/<div class="activity-head"><div class="reviewed-exercise-head">/,
  'Preserve the append target for the workbook reset button');
assert.match(html,/<h2 class="reviewed-exercise-title">A Rainy Saturday<\/h2>/);
assert.match(html,/One &lt;clear> paragraph\./);
assert.match(html,/<img[^>]*alt="People at a station"[^>]*>.*At the station.*Who is waiting\?/);
assert.match(html,/id="page-4" class="page"><div class="panel"><div class="activity-head">/);
assert.deepEqual([...result.fields.keys()],['read:0','image','gap:0','order']);
assert.equal(result.fields.get('read:0').expected,0);
assert.equal(result.fields.get('gap:0').expected,0);
assert.equal(result.valid('read:0','1'),true);
assert.equal(result.valid('read:0','2'),false);
assert.equal(result.valid('order',[1,0]),true);
assert.equal(result.valid('order',[1,1]),false);
const excluded=[['data-homework-only'],['data-homework-single-page'],['data-localized-exercise-labels'],['general-a1-1a']];
for (const flags of excluded) {
  const {html:excludedHtml,result:excludedResult}=render(steps,flags);
  assert.doesNotMatch(excludedHtml,/data-fluenvia-exercise-presentation/);
  assert.deepEqual([...excludedResult.fields.keys()],[...result.fields.keys()]);
}
assert.match(css,/font-family: "Fluenvia Literata"/);
assert.match(css,/\.reviewed-exercise-instruction/);
assert.match(css,/\.gostudy-photo-question[\s\S]*background: transparent/);
console.log('Reviewed exercise presentation: structural, typography, localizations and field compatibility fixtures passed.');
