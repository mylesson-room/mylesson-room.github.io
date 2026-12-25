'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const {active,blobs,videoPanelRollout}=require('./fluenvia-rollout-source-lock.json');
const blob=s=>{const b=Buffer.from(s);return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const exact = process.argv.includes('--check-original');
assert.equal(new Set(active).size,18);
for(const [route,sha] of Object.entries(blobs)){
 let html=removeVladReading(route,fs.readFileSync(route,'utf8'));
 // Restore only these reviewed presentation additions for the original rollout contract.
 if(videoPanelRollout.baseline[route]) html=removeVideoPanelOptIn(route,html);
 if(!active.includes(route)||route==='business-ai-finance-b2-02.html'){
   if(exact) assert.equal(blob(html),sha,route+' historical lesson/homework or Michael reference unchanged');
   continue;
 }
 assert.equal(html.split('data-fluenvia-classroom="shared"').length,2,route+' explicitly opts in once');
 assert.equal(html.split('assets/fluenvia-classroom.css?v=shared-lesson-1').length,2,route+' shared styling');
 assert.equal(html.split('assets/fluenvia-classroom.js?v=shared-lesson-1').length,2,route+' shared tool controls');
 assert.ok(!/data-homework-only|data-vietnam-homework/.test(html.match(/<body[^>]*>/)[0]),route+' is not standalone homework');
 const before=html.replace(' data-fluenvia-classroom="shared"','')
   .replace(' data-classroom-presentation-script="assets/fluenvia-classroom.js?v=shared-lesson-1"','')
   .replace('<link rel="stylesheet" href="assets/fluenvia-classroom.css?v=shared-lesson-1">\n','')
   .replace('<script src="assets/fluenvia-classroom.js?v=shared-lesson-1"></script>\n','');
 if(exact) assert.ok(blob(before)===sha || blob(before.replace(' data-jaas-mobile-panel',''))===sha,route+' lesson content, storage keys, auth and script sequence unchanged');
}
// Check the follow-up on every release (pre-asset-build): each touched lesson
// must be byte-identical to its published pre-rollout version after stripping
// only the reviewed flags or canonical shell hooks. No auth/data change passes.
function removeVladReading(route,html) {
 if(route!=='business-ai-b2c1-03.html') return html;
 // Remove exactly the authorised trailing section before validating the untouched baseline bytes.
 const start=html.indexOf(',{"id":"business-ai-b2c1-03-v3-8-ai-safety"');
 const end=html.indexOf('],"version":"revision-3"}</script>',start);
 assert.ok(start>=0 && end>start,route+' has one appended reading section');
 const extra=JSON.parse(html.slice(start+1,end));
 assert.equal(extra.id,'business-ai-b2c1-03-v3-8-ai-safety');
 assert.equal(typeof extra.html,'string');
 return html.slice(0,start)+html.slice(end);
}
function removeVideoPanelOptIn(route,html) {
 const flag=' data-fluenvia-video-panel-pilot';
 assert.equal(html.match(/<body[^>]*>/)[0].split(flag).length,2,route+' opts in to the updated video panel exactly once');
 html=html.replace(flag,'');
 if(videoPanelRollout.legacyCurrent.includes(route)) {
   const shell=' data-fluenvia-classroom="shared" data-jaas-mobile-panel';
   const stylesheet='<link rel="stylesheet" href="assets/fluenvia-classroom.css?v=shared-lesson-1">\n';
   const script=route==='my-trip-to-vietnam-a2.html'
     ? ' data-classroom-presentation-script="assets/fluenvia-classroom.js?v=shared-lesson-1"'
     : '<script src="assets/fluenvia-classroom.js?v=shared-lesson-1"></script>\n';
   for(const addition of [shell,stylesheet,script]) {
     assert.equal(html.split(addition).length,2,route+' only receives the canonical lesson shell');
     html=html.replace(addition,'');
   }
 }
 return html;
}
const sharedVideoActive=new Set([...active,...videoPanelRollout.legacyCurrent]);
assert.equal(sharedVideoActive.size,21);
assert.equal(sharedVideoActive.size,Object.keys(videoPanelRollout.baseline).length+1);
for(const [route,sha] of Object.entries(videoPanelRollout.baseline)){
 assert.ok(sharedVideoActive.has(route),route+' must be an assigned lesson');
 const source=fs.readFileSync(route,'utf8');
 assert.equal(blob(removeVideoPanelOptIn(route,removeVladReading(route,source))),sha,route+' unchanged except reviewed presentation hooks');
}
// New lessons using the canonical Michael shell are not historical rollout files.
const newProtectedMichaelLessons = new Set(['business-ai-finance-b2-04.html','business-ai-finance-b2-05.html']);
for (const route of newProtectedMichaelLessons) {
 const source=fs.readFileSync(route,'utf8');
 const body=source.match(/<body[^>]*>/)[0];
 assert.ok(body.includes('data-fluenvia-classroom="michael"') && !body.includes('data-homework-only'),route+' canonical lesson, not homework');
 assert.ok(source.includes('id="gostudyAccessGate"') && source.includes('gostudy-finance-private-lesson.js'),route+' protected private workbook');
}
const newProtectedSharedLessons = new Set(['travel-a2-the-photo-in-the-book.html','general-english-b1-stories-02.html','travel-a2-everyday-customs.html','finance-b1-business-models.html','finance-b1-when-a-big-company-fails.html','feed-b2-how-trends-take-off.html','feed-b2-new-year-new-me.html','general-english-a1-01.html','art-b1-08.html','irina-hotel-a2-07.html','general-english-b1-stories-03.html','pharma-c1-ai-accountability.html','regina-travel-b1-02.html','travel-a2-culture-shock.html','general-english-b1-notice-nobody-read.html','travel-a2-the-bus-that-never-came.html','tiktok-a2-a-feed-that-fits-you.html']);
for (const route of newProtectedSharedLessons) {
 const source=fs.readFileSync(route,'utf8');
 const body=source.match(/<body[^>]*>/)[0];
 assert.ok(body.includes('data-fluenvia-classroom="shared"') && body.includes('data-room-auth-only') && !body.includes('data-homework-only'),route+' shared protected lesson');
 assert.ok(source.includes('id="gostudyAccessGate"') && source.includes('gostudy-finance-private-lesson.js'),route+' protected private workbook');
}
// Art 7 uses the existing authenticated Art classroom without any auth or room changes.
const nextArtRoute = 'art-b1-07.html';
const nextArt = fs.readFileSync(nextArtRoute,'utf8');
assert.equal(nextArt
  .replace('Up Close, From Far Away','Which Mural Belongs Here?')
  .replaceAll('art-seurat-b1-07','art-public-mural-b1-06')
  .replaceAll('art07-seurat','art06-public-mural')
  .replace('data-page-scope="art7"','data-page-scope="art6"'),
  fs.readFileSync('art-b1-06.html','utf8'),nextArtRoute+' preserves the Art classroom and access gate');
for(const route of fs.readdirSync('.').filter(name=>name.endsWith('.html'))){
 const source=fs.readFileSync(route,'utf8');
 assert.equal(/<body[^>]* data-fluenvia-video-panel-pilot(?:[ >])/.test(source),sharedVideoActive.has(route)||newProtectedMichaelLessons.has(route)||newProtectedSharedLessons.has(route)||route===nextArtRoute,
   route+' panel rollout scope (never activate it in homework or archived lessons)');
}
console.log('All 18 rollout lesson routes accounted for.'+(exact?' Source verified: 17 opt-ins only; homework and Michael unchanged.':''));
