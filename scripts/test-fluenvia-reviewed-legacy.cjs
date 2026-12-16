const assert=require('node:assert/strict'),fs=require('node:fs');
const manifest = JSON.parse(fs.readFileSync('scripts/fluenvia-reviewed-legacy-coverage.json','utf8'));
for (const [path,spec] of Object.entries(manifest)) {
  const doc=fs.readFileSync(path,'utf8'), d=[...doc.matchAll(/<script\b(?=[^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m=>JSON.parse(m[1])).find(x=>Array.isArray(x.steps));
  assert.ok(d, path);
  assert.deepEqual(d.steps.map(s=>[s.id,s.reviewed02.mechanism]),spec.panels,path);
  const actual=d.steps.flatMap(s=>{
    assert.match(s.reviewed02.instruction,/^[A-Z][^А-Яа-яЁё]+[.]$/);
    return [...s.html.matchAll(/<(?:input|select|textarea)\b[^>]+>/gi)].map(m=>[
      m[0].match(/(?:data-exercise-field|id)="([^"]+)"/)[1],
      Number(m[0].match(/data-reviewed-mechanism="(\d+)"/)[1]),
    ]);
  });
  assert.deepEqual(actual,spec.controls,path);
  assert.equal(new Set(actual.map(([id])=>id)).size,spec.count,path);
  for(const [,mechanism] of actual) assert.ok(mechanism>=1 && mechanism<=52,path);
  console.log(path+': '+spec.panels.length+' panels, '+spec.count+' explicitly mapped existing controls');
}
