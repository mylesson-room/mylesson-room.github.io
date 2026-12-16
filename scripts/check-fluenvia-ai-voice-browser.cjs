const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const useWebKit=process.env.GOSTUDY_BROWSER==='webkit';
const source=fs.readFileSync(path.join(__dirname,'../assets/fluenvia-ai-pilot.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../assets/fluenvia-ai-pilot.css'),'utf8');
const app='https://fluenvia-voice-test.invalid/';
const bootstrap=()=>{
  window.actor=null;window.mic=0;window.stop=0;window.calls=0;
  const fullTimeout=window.setTimeout;
  window.setTimeout=(fn,ms,...args)=>fullTimeout(fn,window.stallIce&&ms===20000?250:ms,...args);
  window.GoStudyPrivateAccess={userId:()=>window.actor,token:()=> 'synthetic',
    request:async(url,opts)=>{
      if (opts.method==='GET') return {ok:true,data:{enabled:true,voice:window.actor==='pilot'}};
      if (!url.includes('?voice=1')) return {ok:true,data:{reply:'Text still works'}};
      calls++;
      if(window.voiceCapacity) return {ok:false,status:429,data:{error:'voice_capacity'}};
      return {ok:true,data:{sdp:'fake-answer',maxSeconds:60}};
    }};
  window.login=actor=>{window.actor=actor;document.dispatchEvent(new Event('gostudy-private-authorized'));};
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
    mic++;
    if(window.denyMicrophone) throw new DOMException('Permission denied','NotAllowedError');
    if(window.holdPermission) await new Promise(resolve=>window.releaseMic=resolve);
    const tracks=[{stop:()=>stop++}];return {getTracks:()=>tracks,getAudioTracks:()=>tracks};
  }});
  window.RTCPeerConnection=class extends EventTarget{
    addTrack(){};createDataChannel(){return new EventTarget();}
    async createOffer(){return {sdp:'fake-offer'};}
    async setLocalDescription(d){this.localDescription=d;}
    async setRemoteDescription(){if(window.stallIce)return;this.connectionState='connected';this.dispatchEvent(new Event('connectionstatechange'));}
    close(){this.connectionState='closed';}
  };
};
(async()=>{
  const browser=await (useWebKit?webkit:chromium).launch(useWebKit?{}:{executablePath:process.env.GOSTUDY_CHROME||undefined});
  try {
    for(const [width,height] of [[390,844],[1366,768]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width<500});
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>route.request().url()===app?route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>'+css+'</style><body data-fluenvia-ai-pilot><button class="vocab-feature--ai">Chat</button><script>('+bootstrap.toString()+')()</script><script>'+source+'</script>'}):route.fulfill({status:404}));
      await page.goto(app);
      async function open(actor){await page.evaluate(a=>window.login(a),actor);await page.locator('.vocab-feature--ai[data-fluenvia-ai-ready="true"]').click();await page.locator('dialog[open]').waitFor();}
      const dialog=page.locator('dialog[open]');
      const close=async()=>{await dialog.getByRole('button',{name:'Закрыть'}).click();await dialog.waitFor({state:'hidden'});};
      await open('regular');
      assert.equal(await dialog.getByRole('button',{name:'Говорить',exact:true}).count(),0);
      await close();
      await open('pilot');
      const start=dialog.getByRole('button',{name:'Говорить',exact:true});
      assert.equal(await page.evaluate(()=>mic),0);
      await start.click();
      await dialog.getByText('Голос включён. Говори по-английски.').waitFor();
      assert.equal(await page.evaluate(()=>calls),1);
      await dialog.getByRole('button',{name:'Завершить',exact:true}).click();
      await page.waitForFunction(()=>window.stop===1);
      await page.evaluate(()=>window.denyMicrophone=true);
      await start.click();
      await dialog.getByText(/Микрофон не разрешён/).waitFor();
      assert.equal(await page.evaluate(()=>calls),1);
      await page.evaluate(()=>{window.denyMicrophone=false;window.holdPermission=true;});
      await start.click();
      await page.waitForFunction(()=>typeof window.releaseMic==='function');
      await close();
      await page.evaluate(()=>window.releaseMic());
      await page.waitForFunction(()=>window.stop===2);
      assert.equal(await page.evaluate(()=>calls),1);
      await open('pilot');
      await page.evaluate(()=>{window.holdPermission=false;window.stallIce=true;});
      await start.click();
      await dialog.getByText(/Не удалось подключить голос/).waitFor();
      assert.equal(await page.evaluate(()=>calls),2);
      assert.equal(await page.evaluate(()=>window.stop),3);
      assert.ok(await dialog.getByRole('textbox',{name:'Сообщение'}).isVisible());
      await page.evaluate(()=>{window.stallIce=false;window.voiceCapacity=true;});
      await start.click();
      await dialog.getByText('Сейчас нет свободного голосового сеанса. Попробуй позже или продолжи текстом.',{exact:true}).waitFor();
      assert.equal(await page.evaluate(()=>calls),3);
      assert.equal(await page.evaluate(()=>window.stop),4);
      await dialog.getByRole('textbox',{name:'Сообщение'}).fill('Continue by text');
      await dialog.getByRole('button',{name:'Отправить'}).click();
      await dialog.getByText('Text still works',{exact:true}).waitFor();
      assert.equal(await page.evaluate(()=>calls),3,'text does not retry the voice request');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
  console.log('Voice pilot mock: desktop/mobile, gated button, consent, close, denied microphone, late permission cleanup PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
