// Shared signed JaaS, including non-overlapping controls on Regina and Alla's mobile lessons.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http'),{chromium,webkit}=require('playwright');
const root=process.cwd();
const studentId='11111111-1111-4111-8111-111111111111';
const teacherId='22222222-2222-4222-8222-222222222222';
const roomId='33333333-3333-4333-8333-333333333333';
const appId='vpaas-magic-cookie-synthetic';
const stories={course:'general-english-b1-stories',lesson:'general-english-b1-stories-01.html',next:/The Friday Table/};
const regina={course:'general-english-b1',lesson:'general-english-b1-01.html',next:/What did Alex actually say/};
const alla={course:'vietnam-a2',lesson:'alla-apartment-a2-02.html',roomLesson:'my-trip-to-vietnam-a2.html',next:/Second activity/};
const mime={html:'text/html',js:'application/javascript',json:'application/json',css:'text/css',svg:'image/svg+xml'};
const server=createServer(async(req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname),file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{const body=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream'}).end(body)}
 catch{res.writeHead(404).end()}
});
const fakeJitsi=`window.JitsiMeetExternalAPI=class{
 constructor(domain,options){window.__b1Starts=(window.__b1Starts||0)+1;window.__b1Room=options.roomName;
 this.events={};this.iframe=document.createElement('iframe');this.iframe.src='about:blank';options.parentNode.append(this.iframe);
 setTimeout(()=>this.events.videoConferenceJoined?.({id:'ours'}),40)}
 addEventListener(name,fn){this.events[name]=fn}
 getParticipantsInfo(){return [{participantId:'theirs',displayName:'Teacher'}]}
 executeCommand(){}
 dispose(){window.__b1Disposed=(window.__b1Disposed||0)+1;this.iframe.remove()}
};`;
async function exercise(browser,origin,mobile,fail,{course,lesson,roomLesson=lesson,next}=stories,width=390){
 const roomName='gostudy-classroom-'+course+'-'+studentId.replace(/-/g,'');
 const context=await browser.newContext({viewport:mobile?{width,height:844}:{width:1365,height:850},isMobile:mobile,hasTouch:mobile});
 try{
  await context.addInitScript(({id})=>{
   const session=JSON.stringify({user:{id,email:'student@example.test'},access_token:'synthetic-session',refresh_token:'synthetic',expires_at:Date.now()+3600000});
   sessionStorage.setItem('gostudy-cloud-session-v1',session);
   localStorage.setItem('gostudy-student-session-v1',session);
  },{id:studentId});
  let calls=0;
  await context.route('https://*.supabase.co/**',route=>{
   const url=new URL(route.request().url()),pathname=url.pathname;
   if(pathname.endsWith('/functions/v1/gostudy-jaas-classroom-token')){
    calls++;const request=route.request().postDataJSON();
    assert.equal(request.studentId,null,'Student joins own room without sending a target student ID');assert.equal(request.course,course);assert.equal(request.lessonPath,roomLesson);
    return fail?route.fulfill({status:403,json:{error:'Нет доступа к этому уроку (тест)'}}):
      route.fulfill({json:{appId,room:roomName,jwt:'synthetic-video-jwt'}});
   }
   if(pathname.endsWith('/gostudy_classroom_rooms'))
    return route.fulfill({json:[{id:roomId,student_id:studentId,teacher_id:teacherId,student_label:'Test student',course,lesson_path:roomLesson}]});
   if(pathname.endsWith('/auth/v1/user'))return route.fulfill({json:{id:studentId,email:'student@example.test'}});
   if(pathname.endsWith('/gostudy_private_lessons')&&lesson===alla.lesson)
    return route.fulfill({json:[{lesson_payload:{title:'Alla test lesson',key:'alla-test',steps:[
     {id:'first',title:'First activity',html:'<p>First activity.</p>'},{id:'second',title:'Second activity',html:'<p>Second activity.</p>'}
    ]}}]});
   if(pathname.endsWith('/gostudy_classroom_events')||pathname.endsWith('/gostudy_progress'))
    return route.fulfill({json:[]});
   if(pathname.endsWith('/rpc/gostudy_classroom_send'))return route.fulfill({json:true});
   if(pathname.endsWith('/rpc/course_workbook_read'))return route.fulfill({json:[]});
   if(pathname.endsWith('/rpc/gostudy_my_destinations'))return route.fulfill({json:[{course}]});
   return route.fulfill({json:[]});
  });
  await context.route('https://8x8.vc/**',route=>
   route.request().url().endsWith('/external_api.js')?
    route.fulfill({status:200,contentType:'application/javascript',body:fakeJitsi}):route.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/'+lesson);
  const btn=page.locator('#lessonVideo .jaas-connect');
  await btn.waitFor({state:'visible',timeout:15000});
  assert.equal(await page.locator('#lessonVideo .jaas-person-tile').count(),2);
  assert.equal(await page.locator('#lessonVideo .jaas-person-student').isVisible(),false,'mini-tile hidden in shared pre-call view');
  assert.equal(await page.locator('#lessonVideo a[href*="telemost"]').count(),0);
  if(mobile)await page.locator('#lessonVideo .video-preview').tap();else await btn.click();
  if(fail){
    await page.locator('#lessonVideo .jaas-message').getByText(/Нет доступа/).waitFor();
    assert.equal(await btn.isEnabled(),true);
  }else{
    await page.locator('#lessonVideo .jaas-frame iframe').waitFor({state:'attached'});
    await page.waitForFunction(()=>window.__b1Starts===1);
    assert.equal(await page.evaluate(()=>window.__b1Room),appId+'/'+roomName);
    await page.evaluate(()=>{window.__oldVideo=document.querySelector('#lessonVideo .jaas-frame iframe')});
    await page.locator('#next').click();
    await page.locator('#page-1.active h2').getByText(next).waitFor();
    assert.equal(await page.evaluate(()=>window.__oldVideo===document.querySelector('#lessonVideo .jaas-frame iframe')),true);
    assert.equal(await page.evaluate(()=>window.__b1Starts),1);
    if(mobile){
      await page.locator('#lessonVideo .jaas-compact').waitFor({state:'attached'});
      const assertUnobscured = async () => {
        const [media,dock,exercise] = await Promise.all([
          page.locator('#lessonVideo .jaas-frame iframe').boundingBox(),
          page.locator('#lessonVideo .fluenvia-call-dock').boundingBox(),
          page.locator('.lesson').boundingBox()
        ]);
        assert.ok(media && dock && exercise,lesson+' must show the call and exercise');
        assert.ok(dock.y >= media.y+media.height-1,lesson+' controls must not obscure any of the image');
        assert.ok(dock.y+dock.height <= exercise.y+1,lesson+' controls must not cover tasks');
      };
      await assertUnobscured();
      await page.getByRole('button',{name:'Показать обоих участников'}).tap();
      assert.equal(await page.locator('#lessonVideo .jaas-compact').count(),0);
      await assertUnobscured();
      await page.getByRole('button',{name:'Оставить в мини-окне: Teacher'}).tap();
      assert.equal(await page.locator('#lessonVideo .jaas-compact').count(),1);
      await assertUnobscured();
      assert.equal(await page.evaluate(()=>window.__oldVideo===document.querySelector('#lessonVideo .jaas-frame iframe')),true);
      console.log('Mobile call image unobscured:',lesson,width+'px');
    }
    await page.locator('#lessonVideo .jaas-leave').click();
    assert.equal(await page.locator('#lessonVideo .jaas-frame').count(),0);
  }
  assert.equal(calls,1);
  assert.deepEqual(errors.filter(e=>/gostudy-jaas-video/.test(e)),[]);
 }finally{await context.close()}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const engine=process.env.GOSTUDY_BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch(engine===chromium&&process.env.GOSTUDY_CHROME?{executablePath:process.env.GOSTUDY_CHROME}:{});
 const scenario=process.env.GOSTUDY_VIDEO_SCENARIO;
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  if(scenario==='regina'||scenario==='alla') {
    await exercise(browser,origin,true,false,scenario==='regina'?regina:alla,390);
  } else {
    assert.equal(scenario,undefined,'Unknown focused video scenario');
    await exercise(browser,origin,false,false);await exercise(browser,origin,true,false);await exercise(browser,origin,false,true);
    await exercise(browser,origin,true,false,regina,320);
    await exercise(browser,origin,true,false,regina);
    await exercise(browser,origin,true,false,alla);
  }
  console.log('Shared classroom video: room authorization, two tiles, click/touch, persistent iframe, denied token PASS');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
