/* GoStudy architecture contract: run with node scripts/check-architecture.cjs
   Every active student page must consume the canonical shared UI.
   New student cabinets must be added to this contract rather than copy-pasting HTML. */
'use strict';
const fs=require('node:fs');
const cp=require('node:child_process');
const assert=require('node:assert/strict');
const read=path=>fs.readFileSync(path,'utf8');
const must=(src,needle,reason)=>assert.ok(src.includes(needle),reason+' — missing '+needle);
const pages=[
 {cabinet:'student-business-ai-finance.html',lesson:'business-ai-finance-b2-02.html'},
 {cabinet:'student-finance-b1.html',lesson:'finance-b1-ai-20261118.html'},
 {cabinet:'student-feed-b2.html',lesson:'feed-b2-holiday-destination.html'},
 {cabinet:'student-pharma.html',lesson:'pharma-ai-evidence-c1-20261118.html'},
 {cabinet:'student-first-sales.html',lesson:'first-sales-c1-03.html'},
 {cabinet:'student-english-placement.html',lesson:'english-placement.html',private:true,client:'assets/gostudy-placement.js',workbook:true},
 {cabinet:'student-ielts-reading.html',lesson:'ielts-reading-04.html',private:true,client:'assets/gostudy-ielts-reading.js'},
 {cabinet:'student-engineering-c1.html',lesson:'engineering-c1-01.html',private:true,client:'assets/gostudy-finance-private-lesson.js',privateWorkbook:true},
 {cabinet:'student-general-english-a1.html',lesson:'general-english-a1-01.html',private:true,client:'assets/gostudy-finance-private-lesson.js',privateWorkbook:true}
];
for(const p of pages){
 const cabinet=read(p.cabinet),lesson=read(p.lesson);
 must(cabinet,'assets/gostudy-v1-cabinet.css',p.cabinet);
 must(cabinet,'assets/gostudy-v1-cabinet.js',p.cabinet);
 must(cabinet,'id="cabinet-settings"',p.cabinet);
 must(lesson,'assets/gostudy-v1-lesson.css',p.lesson);
 if(p.client){
  const client=read(p.client);
  must(lesson,p.client,p.lesson);
  must(lesson,'data-lesson-script="assets/gostudy-v1-lesson.js',p.lesson);
  must(lesson,'data-live-script="assets/gostudy-finance-live.js',p.lesson);
  if(p.workbook){
   must(lesson,'data-workbook-script="assets/gostudy-v1-workbook.js',p.lesson);
   must(lesson,'data-exercises-script="assets/gostudy-v1-exercises.js',p.lesson);
   must(client,'await loadScript(body.dataset.lessonScript)',p.client);
   must(client,'await loadScript(body.dataset.workbookScript)',p.client);
  }else if(p.privateWorkbook){
   must(lesson,'data-workbook-script="assets/gostudy-v1-workbook.js',p.lesson);
   must(lesson,'data-exercises-script="assets/gostudy-v1-exercises.js',p.lesson);
   must(client,'await loadScript(document.body.dataset.lessonScript)',p.client);
   must(client,'await loadScript(document.body.dataset.workbookScript)',p.client);
  }else{
   must(client,'loadScript(document.body.dataset.lessonScript)',p.client);
   must(client,'loadScript(document.body.dataset.liveScript)',p.client);
  }
 }else{
  must(lesson,'assets/gostudy-v1-lesson.js',p.lesson);
 }
 if(p.private){
  must(cabinet,'assets/gostudy-private-access.js',p.cabinet);
  must(lesson,'assets/gostudy-private-access.js',p.lesson);
  must(read(p.client),'gostudy_private_lessons',p.client);
  assert.ok(!lesson.includes('For generations, city lighting'), 'IELTS passage leaked into public HTML.');
  assert.ok(!lesson.includes('const qs='), 'IELTS answer keys leaked into public HTML.');
 }
}
// The student's existing English Placement cabinet now publishes a new A2 lesson and its homework
// through the same private, role-gated canonical shell. The diagnostic page stays intact.
const vietnamCabinet=read('student-english-placement.html');
must(vietnamCabinet,'my-trip-to-vietnam-a2.html','Vietnam A2 current lesson');
must(vietnamCabinet,'my-trip-to-vietnam-a2-homework.html','Vietnam A2 assigned homework');
must(vietnamCabinet,'gostudy-v1-cabinet.css','Vietnam A2 shared cabinet');
for(const path of ['my-trip-to-vietnam-a2.html','my-trip-to-vietnam-a2-homework.html']){
 const html=read(path);
 for(const dependency of ['assets/gostudy-v1-lesson.css','assets/gostudy-private-access.js','assets/gostudy-vietnam-a2.js','data-lesson-script="assets/gostudy-v1-lesson.js','data-exercises-script="assets/gostudy-v1-exercises.js','data-workbook-script="assets/gostudy-v1-workbook.js'])
  must(html,dependency,path);
}
cp.execFileSync(process.execPath,['--check','assets/gostudy-vietnam-a2.js'],{stdio:'pipe'});
const vietnam=JSON.parse(read('my-trip-to-vietnam-a2.html').split('id="vietnam-content">')[1].split('</script>')[0]);
const vietnamHomework=JSON.parse(read('my-trip-to-vietnam-a2-homework.html').split('id="vietnam-content">')[1].split('</script>')[0]);
assert.equal(vietnam.steps.length,7);
assert.equal(vietnam.steps.reduce((a,v)=>a+v.minutes,0),60);
assert.equal(vietnamHomework.steps.length,3);
assert.notEqual(vietnam.key,vietnamHomework.key);
assert.equal(vietnam.wordsKey,vietnamHomework.wordsKey);
assert.equal(vietnam.cabinet,'student-english-placement.html');
assert.ok(read('english-placement.html').includes('gostudy-placement.js'),'Old diagnostic lesson must remain');
for(const file of ['assets/gostudy-private-access.js','assets/gostudy-ielts-reading.js','assets/gostudy-placement.js']){
 cp.execFileSync(process.execPath,['--check',file],{stdio:'pipe'});
 const source=read(file);
 assert.ok(!/\bpassword\s*:\s*(['"])[^'"]+\1/.test(source),'Hard-coded password found in '+file);
 assert.ok(!source.includes('sb_secret_'),'Supabase secret key found in '+file);
}
const changes=process.env.GOSTUDY_CHANGED_FILES?.split('\n').filter(Boolean)||[];
for(const path of changes){
 if(/^student-[^/]+\.html$/.test(path)&&!pages.some(p=>p.cabinet===path)){
  throw Error('New student cabinet '+path+' is not registered in GoStudy shared architecture contract. Register it and use the canonical components.');
 }
}
console.log('GoStudy architecture guard passed for '+pages.length+' active reference classrooms.');

/* Anastasia's next lesson reuses the private shared loader and existing classroom. */
for(const file of ['art-b1-04.html','art-b1-04-homework.html']){
 const html=read(file);
 for(const dependency of ['assets/gostudy-v1-lesson.css','assets/gostudy-private-access.js','assets/gostudy-finance-private-lesson.js','data-lesson-script="assets/gostudy-v1-lesson.js','data-exercises-script="assets/gostudy-v1-exercises.js','data-workbook-script="assets/gostudy-v1-workbook.js'])
  must(html,dependency,file);
 assert.ok(!html.includes('Artist Mira Lane'),'Private Art text leaked into a public shell');
 assert.ok(html.includes('data-classroom-lesson="art-b1-03.html"'),'Existing Art room must retain vocabulary/chat');
}
for(const file of ['assets/gostudy-finance-assignment.js','assets/gostudy-finance-private-lesson.js'])
 cp.execFileSync(process.execPath,['--check',file],{stdio:'pipe'});
must(read('student-art-b1.html'),'id="lesson-assignment-settings"','Anastasia shared assignment settings');
console.log('Anastasia private shared lesson and assignment guard passed.');

/* Daria uses the approved shared video adapter after private lesson authorization. */
const dariaPage=read('ielts-reading-04.html');
for(const token of ['assets/gostudy-jaas-video.css','data-jaas-video-pilot','data-jaas-scope="ielts-reading"','data-video-script="assets/gostudy-jaas-video.js'])
 must(dariaPage,token,'Daria shared video');
must(read('assets/gostudy-ielts-reading.js'),'await loadScript(document.body.dataset.videoScript)','IELTS private video bootstrap');
must(read('assets/gostudy-jaas-video.js'),'gostudy-jaas-ielts-token','IELTS protected token route');
cp.execFileSync(process.execPath,['--check','assets/gostudy-jaas-video.js'],{stdio:'pipe'});
console.log('Daria shared video architecture guard passed.');

/* Approved shared video + Michael classroom shell. The exact student room
   is validated by Supabase RLS before a Jitsi JWT is issued. */
const classroomVideoLessons=[
  'business-ai-b2c1-03.html',
  'general-english-b2-01.html',
  'finance-b1-ai-20261118.html',
  'first-sales-c1-03.html',
  'korean-wave-b2-20261118.html',
  'pharma-ai-evidence-c1-20261118.html'
];
for (const file of classroomVideoLessons) {
  const source=read(file);
  for (const needle of [
    'data-jaas-video-pilot', 'data-jaas-scope="classroom"',
    'assets/gostudy-jaas-video.css', 'assets/gostudy-jaas-video.js',
    'assets/gostudy-michael-feed.css', 'assets/gostudy-michael-chat.js',
    'data-classroom-course=', 'data-classroom-lesson=',
    'data-translate-engine="google-web-pilot"',
    'assets/gostudy-v1-lesson.js'
  ]) must(source,needle,file);
}
const classroomVideoSource=read('assets/gostudy-jaas-video.js');
for (const needle of [
  'gostudy-jaas-classroom-token',
  "lesson_path: 'eq.' + lessonPath",
  'course: window.GoStudyLesson?.privateRoom?.course || document.body.dataset.classroomCourse',
  'lessonPath: window.GoStudyLesson?.privateRoom?.lesson || document.body.dataset.classroomLesson'
]) must(classroomVideoSource,needle,'Shared classroom video authorization');
const classroomVideoServer=read('supabase/functions/gostudy-jaas-classroom-token/index.ts');
for (const needle of [
  '/auth/v1/user','gostudy_classroom_rooms',
  'row.student_id === target','row.course === course',
  'row.lesson_path === lessonPath','room.teacher_id === me'
]) must(classroomVideoServer,needle,'Protected JaaS token function');
cp.execFileSync(process.execPath,['--check','assets/gostudy-jaas-video.js'],{stdio:'pipe'});
console.log('Shared classroom video contract passed for '+classroomVideoLessons.length+' current lessons.');

/* Vietnam A2 signed video replacement guard: no old external Telemost fallback. */
const vietnamVideoPage=read('my-trip-to-vietnam-a2.html');
for (const needle of [
  'data-jaas-video-pilot', 'data-jaas-scope="classroom"',
  'data-vietnam-lesson',
  'assets/gostudy-jaas-video.js'
]) must(vietnamVideoPage,needle,'Vietnam A2 signed video');
assert.ok(!vietnamVideoPage.includes('gostudy-alla-video-fallback'),
  'Vietnam A2 must not use old Telemost fallback.');
must(read('assets/gostudy-jaas-video.js'),
  'window.GoStudyLesson?.privateRoom?.course', 'Vietnam A2 video course must reuse authorized room');
must(read('assets/gostudy-jaas-video.js'),
  'window.GoStudyLesson?.privateRoom?.lesson', 'Vietnam A2 video lesson must reuse authorized room');
assert.ok(!vietnamVideoPage.includes('data-classroom-course='),
 'Private Vietnam A2 must not activate the separate public classroom CSS gate');
console.log('Vietnam A2 signed video replacement guard passed.');

/* Two previously bespoke student cabinets must mount the common Michael UI
   only after the existing authenticated course-destination check. */
for (const file of ['student-general-english-b1.html','student-tiktok-a2.html']) {
 const source=read(file);
 for (const needle of ['id="cabinet-settings"','assets/gostudy-v1-cabinet.css','assets/gostudy-sync.js'])
   must(source,needle,file);
}
must(read('assets/gostudy-sync.js'),"((storiesCabinet || generalB1Cabinet)",'Gated general B1 shared cabinet');
must(read('assets/gostudy-sync.js'),"data-unified-course-cabinet",'Gated TikTok shared cabinet');
must(read('assets/gostudy-v1-vocabulary.js'),'FluenviaCabinetAssignedWords?.words()', 'Shared cabinet word adapter');
must(read('assets/gostudy-v1-workbook.js'),"document.body.dataset.translateEngine === 'google-web-pilot'",'Google dictionary form');
console.log('General B1 and TikTok shared cabinet / Google dictionary guards passed.');

/* Migrate-only current A2 and B1 classroom content guard.
   Never delete/rename historical answer keys or lose existing media. */
for (const [path,expected,items] of [
 ['general-english-b1-01.html','gostudy-general-english-b1-01-v1',5],
 ['positive-thinking-a2.html','gostudy-positive-thinking-a2-v1',7],
 ['tiktok-a2.html','gostudy-tiktok-a2-v1',7]
]){
 const html=read(path);
 for(const term of ['assets/gostudy-v1-lesson.js','assets/gostudy-v1-exercises.js',
    'assets/gostudy-v1-workbook.js','data-jaas-video-pilot',
    'data-jaas-scope="classroom"','assets/gostudy-jaas-video.js',
    'assets/gostudy-michael-chat.js','data-translate-engine="google-web-pilot"'])
   must(html,term,'Current shared lesson '+path);
 const json=JSON.parse(html.split('id="lesson-data">')[1].split('</script>')[0]);
 assert.equal(json.key,expected,path+' must preserve saved answer key');
 assert.equal(json.steps?.length,items,path+' must preserve lesson sections');
 assert.equal(json.preserve,'cloud',path+' must preserve cloud progress');
}
const reginaReading=JSON.parse(read('general-english-b1-01.html').split('id="lesson-data">')[1].split('</script>')[0]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(reginaReading.steps.slice(0,4))).digest('hex'),'0ebf99407a9c6a5fe021d12b1e776179a7d9bb0542f3125972b4c26acb1567b3','General B1 original four sections must remain identical');
const clocks=reginaReading.steps[4];
assert.equal(clocks.id,'reading-two-blue-clocks');
assert.equal(clocks.items.length,8,'Reading and vocabulary checks');
assert.ok(clocks.source.join(' ').trim().split(/\s+/).length>=600,'Reading length');
const positive=JSON.parse(read('positive-thinking-a2.html').split('id="lesson-data">')[1].split('</script>')[0]);
assert.equal(positive.steps.filter(step=>Boolean(step.video?.youtubeId)).length,1,'Travel A2 video removed');
must(read('assets/gostudy-v1-exercises.js'),'youtube-nocookie.com/embed/','Shared exercises must render existing video');
const tiktok=JSON.parse(read('tiktok-a2.html').split('id="lesson-data">')[1].split('</script>')[0]);
const tiktokIds=tiktok.steps.slice(0,5).flatMap(step=>[...step.html.matchAll(/data-exercise-field="([^"]+)"/g)].map(match=>match[1]));
assert.deepEqual(tiktokIds,[
 'clip-recipe','clip-creator','clip-sister','listen-first','listen-recipe','listen-dinner',
 'frequency-usually','frequency-sometimes','frequency-never','video-pitch'
],'TikTok original answer IDs changed');
assert.ok(tiktok.steps.some(step=>step.html.includes('assets/tiktok-a2-listening.mp3')),'TikTok original audio lost');
// Ignore only the two explicitly presentation-only additions. Freeze all original text, content, and answers.
const originalTiktokContent=tiktok.steps.slice(0,5).map(({reviewed02, ...step})=>({
 ...step,html:step.html.replace(/ data-reviewed-mechanism="\d+"/g,'')
}));
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(originalTiktokContent)).digest('hex'),'5d682b6a4e991164184e2cab3bb45cf55c439d43292714a10f90727d3a2410bd','TikTok original five pages must remain identical');
assert.deepEqual(tiktok.steps.slice(5).map(step=>step.id),['tiktok-a2-section-5','tiktok-a2-section-6']);
const tiktokAllIds=tiktok.steps.flatMap(step=>[...step.html.matchAll(/data-exercise-field="([^"]+)"/g)].map(match=>match[1]));
assert.equal(new Set(tiktokAllIds).size,tiktokAllIds.length,'TikTok answer IDs must be unique');
assert.equal(tiktokAllIds.length,27,'TikTok has ten original answers and seventeen new answers');
console.log('Migrate-only current A2 and B1 classroom content guard passed.');

/* Assigned TikTok future-forms homework uses the shared shell without video. */
const tiktokHomeworkPage=read('tiktok-a2-homework.html');
for(const needle of [
 'data-design2-homework','assets/gostudy-design2-homework.css',
 'data-classroom-course="tiktok-a2"',
 'data-classroom-lesson="tiktok-a2.html"',
 'assets/gostudy-v1-lesson.js','assets/gostudy-v1-exercises.js',
 'assets/gostudy-v1-workbook.js'
]) must(tiktokHomeworkPage,needle,'Assigned TikTok homework');
assert.ok(!tiktokHomeworkPage.includes('data-jaas-video-pilot'),'Homework must not start video');
const tiktokHomework=JSON.parse(tiktokHomeworkPage.split('id="lesson-data">')[1].split('</script>')[0]);
assert.equal(tiktokHomework.key,'gostudy-tiktok-a2-homework-v1');
assert.deepEqual(tiktokHomework.steps.map(step=>[step.id,step.minutes]),[
 ['future-hw-20261124-meaning',5],['future-hw-20261124-predict',4],
 ['future-hw-20261124-choice',6],['future-hw-20261124-dialogue',5],
 ['future-hw-20261124-correct',5],['future-hw-20261124-translate',5],
 ['future-hw-20261124-write',5]
]);
assert.equal(tiktokHomework.steps.at(-1).type,'write');
console.log('Assigned TikTok homework no-video guard passed.');

// Reviewed catalog fixtures: presentation may not change IDs, roles, or old answer fields.
require('./test-fluenvia-exercise-reviewed.cjs');
require('./test-fluenvia-reviewed-legacy.cjs');
require('./test-fluenvia-reviewed-special.cjs');
require('./test-fluenvia-reviewed-private.cjs');
require('./test-fluenvia-reviewed-private-typed.cjs');
require('./test-fluenvia-reviewed-typed-public.cjs');

require('./test-fluenvia-reviewed-sweden.cjs');
