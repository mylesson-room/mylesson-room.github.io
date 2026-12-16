const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const expected = JSON.parse(fs.readFileSync('scripts/fluenvia-reviewed-legacy-coverage.json','utf8'));
const window={};vm.runInNewContext(fs.readFileSync('assets/fluenvia-reviewed-private.js','utf8'),{window});
for (const [path,spec] of Object.entries(expected)) {
  const doc=fs.readFileSync(path,'utf8'), d=[...doc.matchAll(/<script\b(?=[^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m=>JSON.parse(m[1])).find(x=>Array.isArray(x.steps));
  assert.ok(d,path);
  assert.doesNotMatch(doc,/data-reviewed-mechanism|reviewed02/, 'Keep authored source files unchanged');
  const actual=window.FluenviaReviewedPrivate.resolve(path.replace('.html',''),d);
  assert.equal(actual.length,spec.panels.length,path);
  assert.deepEqual(d.steps.map((s,i)=>[s.id,actual[i].mechanism]),spec.panels,path);
  const controls=Array.from(actual).flatMap(s=>Object.entries(s.custom));
  assert.deepEqual(controls,spec.controls,path);
  assert.equal(new Set(controls.map(([id])=>id)).size,spec.count,path);
  const drift=structuredClone(d);drift.steps[0].id+='-changed';
  assert.equal(window.FluenviaReviewedPrivate.resolve(path.replace('.html',''),drift),null,path);
  console.log(path+': '+spec.panels.length+' untouched authored panels, '+spec.count+' explicitly mapped existing controls');
}
