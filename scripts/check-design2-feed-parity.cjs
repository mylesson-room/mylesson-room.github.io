/* Keep Michael's published reference exact. Reverse only approved design imports
 * and flags to verify that Alla's published content, access and routing survive. */
'use strict';
const fs=require('node:fs');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const read=path=>fs.readFileSync(path,'utf8');
const gitSha=source=>{
  const bytes=Buffer.from(source,'utf8');
  return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
};
function stripOnce(source,fragment,label){
  assert.equal(source.split(fragment).length,2,label+': UI fragment must occur exactly once');
  return source.replace(fragment,'');
}
const ref=read('business-ai-finance-b2-02.html');
const alla=read('my-trip-to-vietnam-a2.html');
const homework=read('my-trip-to-vietnam-a2-homework.html');
const boot=read('assets/gostudy-vietnam-a2.js');
const feed=read('assets/gostudy-michael-feed.css');
const chat=read('assets/gostudy-michael-chat.js');
const video=read('assets/gostudy-jaas-video.js');
const linkFeed='<link rel="stylesheet" href="assets/gostudy-michael-feed.css?v=4">';
const linkChat='<link rel="stylesheet" href="assets/gostudy-michael-chat.css?v=1">';
const baseLink='<link rel="stylesheet" href="assets/gostudy-v1-lesson.css';
assert.equal(gitSha(ref),'d0d39a5748c406c5f61151e9f7584adbd43393ad','Published Michael reference must not change');
for(const [name,source] of [['Michael',ref],['Alla lesson',alla],['Alla homework',homework]]){
  assert.equal(source.split(linkFeed).length,2,name+': exactly one shared feed');
  assert.ok(source.includes('data-premium-feed="michael-v1"'),name+': shared feed scope');
  assert.ok(source.includes(baseLink)&&source.indexOf(baseLink)<source.indexOf(linkFeed),name+': base CSS before shared feed');
  assert.ok(source.includes('data-translate-engine="google-web-pilot"'),name+': established translation flag');
}
for(const [name,source] of [['Alla lesson',alla],['Alla homework',homework]]){
  assert.equal(source.split(linkChat).length,2,name+': exactly one existing chat stylesheet');
  assert.ok(source.includes('data-premium-chat-script="assets/gostudy-michael-chat.js?v=1"'),name+': preserve shared boot contract');
  assert.ok(source.includes('id="private-access-config"')&&source.includes('assets/gostudy-private-access.js'),name+': private access gate');
  assert.ok(source.includes('id="vietnam-content"'),name+': original lesson payload');
}
assert.match(alla,/<body [^>]*\bdata-jaas-video-pilot\s+data-jaas-scope="classroom"/,'Alla token scope must be classroom, never Finance');
assert.doesNotMatch(homework,/data-jaas-(?:video-pilot|scope)|data-video-preview-script|gostudy-jaas-video\.(?:js|css)/,'No video/token configuration on homework');
assert.match(feed,/body\[data-premium-feed="michael-v1"\] \.lesson-content/);
assert.ok(chat.includes('finance-event')&&chat.includes('chat.before(dropdown)'),'Reuse chat/message handlers');
assert.ok(video.includes('data-fluenvia-video-panel-pilot'),'Use existing scoped video presentation');
const lessonBefore=stripOnce(
  stripOnce(alla,'<link rel="stylesheet" href="assets/fluenvia-classroom.css?v=shared-lesson-1">\n','Alla classroom CSS'),
  ' data-fluenvia-video-panel-pilot data-fluenvia-classroom="shared" data-jaas-mobile-panel data-classroom-presentation-script="assets/fluenvia-classroom.js?v=shared-lesson-1"',
  'Alla classroom attributes');
assert.equal(gitSha(lessonBefore),'1abb1e4f643213eb558d0435719f9ed55868d07c',
  'Alla lesson must reconstruct the published content, exercise IDs, routing and private access exactly');
// Alla homework already had the shared homework header in the verified published base.
assert.match(homework,/<body data-fluenvia-homework /,'Use the approved shared homework header');
assert.equal(gitSha(homework),'44ad5c8055c406c72c898ff4ce786956ec24c71e',
  'Alla homework must keep the exact published UI, content, answer keys and routing');
assert.equal(gitSha(boot),'9fcd7fdca3e21e46d5d9169a0a890fc70381a3b8',
  'Authorized Vietnam boot, room selection, state and answer logic must not change');
console.log('Design2 guard PASS: published Michael and Alla homework exact; Alla lesson reverses only approved classroom UI.');
