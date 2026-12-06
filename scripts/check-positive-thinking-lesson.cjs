/* Verify the new A2+ lesson without auth tokens or live student data. */
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
function read(path){
 const html=fs.readFileSync(path,'utf8');
 assert.ok(html.includes('id="lesson-data">'),path+' has lesson JSON');
 return {html,data:JSON.parse(html.split('id="lesson-data">')[1].split('</script>')[0])};
}
const {html,data}=read('positive-thinking-a2.html');
const homework=read('positive-thinking-a2-homework.html');
assert.equal(data.title,'Positive Thinking');
assert.equal(data.level,'General English A2+ · Adults');
assert.equal(data.steps.length,7);
assert.deepEqual(data.steps.map(s=>s.type||'discussion'),['discussion','match','gap','choice','match','choice','write']);
const minutes=data.steps.reduce((total,s)=>total+Number(s.title.split('· ').at(-1).split(' min')[0]),0);
assert.equal(minutes,50);
assert.deepEqual(data.steps.filter(s=>Array.isArray(s.items)).map(s=>s.items.length),[6,6,5,6,6]);
assert.ok(!data.steps.some(s=>['lets talk','let’s talk','cool down'].some(x=>s.title.toLowerCase().includes(x))));
assert.equal(data.steps.find(s=>s.video)?.video.youtubeId,'Un1Weap2e60');
assert.ok(data.steps.find(s=>s.video).source.join(' ').includes('negative reinforcement is NOT the same as punishment'));
assert.equal(homework.data.overview.duration,15);
assert.deepEqual(homework.data.steps.map(s=>s.type),['choice','write']);
const cabinet=fs.readFileSync('student-travel-a2.html','utf8');
const settings=JSON.parse(cabinet.split('id="cabinet-settings">')[1].split('</script>')[0]);
assert.equal(settings.lesson,'positive-thinking-a2.html');
assert.equal(settings.homework,'');
assert.ok(cabinet.includes('assets/gostudy-v1-cabinet.js'));
assert.ok(!cabinet.includes('"student":"Ная"'));
const sync=fs.readFileSync('assets/gostudy-sync.js','utf8');
assert.ok(sync.includes('positive-thinking-a2.html'));
assert.ok(sync.includes('gostudy-positive-thinking-a2-v1'));
assert.ok(sync.includes('gostudy-positive-thinking-a2-homework-v1'));
// The approved Michael standard replaced the retired Vimbox layout, while
// the original 7 steps, answer key, video, and homework remain unchanged.
const renderer=fs.readFileSync('assets/gostudy-v1-exercises.js','utf8');
assert.ok(renderer.includes('youtube-nocookie.com/embed'));
assert.ok(renderer.includes('allowfullscreen'));
for (const dependency of [
  'assets/gostudy-v1-lesson.css','assets/gostudy-v1-lesson.js',
  'assets/gostudy-v1-exercises.js','assets/gostudy-v1-workbook.js',
  'assets/gostudy-michael-feed.css','assets/gostudy-michael-chat.js',
  'assets/gostudy-jaas-video.css','assets/gostudy-jaas-video.js',
  'assets/gostudy-sync.js','data-classroom-course="travel-a2"',
  'data-jaas-scope="classroom"','data-translate-engine="google-web-pilot"'
]) assert.ok(html.includes(dependency),'Missing approved shared dependency '+dependency);
assert.equal(data.key,'gostudy-positive-thinking-a2-v1','Original answer key must stay unchanged');
assert.equal(data.preserve,'cloud','Progress must continue in existing cloud store');

assert.ok(homework.html.includes('assets/gostudy-vimbox-workbook.js'));
console.log('Positive Thinking A2+: 50 min, 7 steps, 29 checkable items, video, 15-min homework; old storage intact.');

// Test the cabinet's signed-in assignment selection with synthetic outcomes.
const vm=require('node:vm');
const assignmentReader=fs.readFileSync('assets/gostudy-assignment-reader.js','utf8');
const mount=sync.slice(sync.indexOf('  async function mountAssignedTravelPlan()'),sync.indexOf('  function classroomLink('));
assert.ok(mount.includes('mountAssignedTravelPlan'));
const student='fixture-student';
const travelPlanLesson={title:'A Change of Plan',lesson:'travel-a2-change-of-plan.html',homework:'travel-a2-change-of-plan-homework.html',homeworkTitle:'A Rainy Sunday'};
async function route({rpc,room,centralRows=[],homework=true}) {
 const handlers=new Map(),attrs=new Map(),label={nodeType:3,textContent:'Войти в класс'};
 let patch, reloads=0, roomReads=0, centralReads=0, pendingClick=false;
 const link={
  querySelector:()=>({lastChild:label}),
  addEventListener:(name,fn)=>handlers.set(name,fn),
  removeEventListener:(name,fn)=>{if(handlers.get(name)===fn)handlers.delete(name);},
  setAttribute:(key,value)=>attrs.set(key,value),
  removeAttribute:key=>attrs.delete(key)
 };
 const context=vm.createContext({URLSearchParams,travelPlanLesson,session:{user:{id:student}},token:async()=>'mock',
  location:{reload:()=>reloads++},
  document:{body:{dataset:{}},querySelector:selector=>selector==='.lesson-card-link'?link:homework?{}:null},
  window:{FluenviaAssignmentView:{apply:value=>{patch=value;},read:()=>patch||{lesson:'positive-thinking-a2.html'}}},
  request:async(path,options,token)=>{
   assert.equal(token,'mock');
   if(path.includes('gostudy_current_cabinet_assignments?')){
    assert.equal(roomReads,1,'Verify room membership before reading the current assignment');
    centralReads++;
    return {ok:true,data:centralRows};
   }
   if(path.includes('gostudy_assignment_overrides?')){
    return rpc==='unavailable'?{ok:false}:{ok:true,data:rpc?[{...rpc,course:'travel-a2',source:'travel_plan_room'}]:[]};
   }
   roomReads++;assert.match(path,/student_id=eq.fixture-student/);return room;
  }
 });
 vm.runInContext(assignmentReader,context);
 const work=vm.runInContext(mount+'\nmountAssignedTravelPlan()',context);
 handlers.get('click')?.({preventDefault:()=>{pendingClick=true;}});
 assert.equal(pendingClick,true,'Lesson must not open before assignment resolves');
 await work;
 assert.ok(!attrs.has('aria-busy'));
 handlers.get('click')?.({preventDefault:()=>{}});
 return {patch,roomReads,centralReads,reloads,label:label.textContent};
}
(async()=>{
 const confirmed={student_id:student,lesson_path:travelPlanLesson.lesson};
 const own=await route({rpc:confirmed,room:{ok:true,data:[]},homework:false});
 assert.equal(own.patch.lesson,travelPlanLesson.lesson);
 assert.ok(!Object.hasOwn(own.patch,'homework'),'Do not replace independently assigned homework');
 assert.equal(own.roomReads,1);
 assert.equal(own.centralReads,0);
 const fixed={...confirmed,course:'travel-a2',source:'cabinet_assignment',lesson_path:'travel-a2-the-photo-in-the-book.html',
  title:'The Photo in the Book',homework_path:travelPlanLesson.homework,homework_title:travelPlanLesson.homeworkTitle};
 const current=await route({rpc:confirmed,room:{ok:true,data:[confirmed]},centralRows:[
  {...confirmed,course:'travel-a2',source:'travel_plan_room'},fixed
 ]});
 assert.equal(current.patch.lesson,fixed.lesson_path);
 assert.equal(current.patch.homework,travelPlanLesson.homework);
 assert.equal(current.centralReads,1);
 const fallback=await route({rpc:'unavailable',room:{ok:true,data:[confirmed]}});
 assert.equal(fallback.patch.homework,travelPlanLesson.homework);
 assert.equal(fallback.label,'Войти в класс');
 const other=await route({rpc:null,room:{ok:true,data:[{...confirmed,student_id:'other'}]}});
 assert.equal(other.patch,undefined,'Do not open another student’s room');
 const outage=await route({rpc:'unavailable',room:{ok:false}});
 assert.equal(outage.patch,undefined);
 assert.equal(outage.reloads,1);
 assert.equal(outage.label,'Повторить загрузку');
 console.log('Travel A2: pending click, authorized assignment, scoped fallback, independent homework and outage verified.');
})().catch(error=>{console.error(error);process.exitCode=1;});
