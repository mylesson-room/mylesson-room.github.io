/* Tests only DOM, account save protocol and preview lifecycle with synthetic samples. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.FLUENVIA_PLAYWRIGHT_PATH||'playwright');
const js=await readFile(new URL('../assets/fluenvia-ai-pilot.js',import.meta.url));
const css=await readFile(new URL('../assets/fluenvia-ai-pilot.css',import.meta.url));
test('voice picker opt-in, native keyboard, secure preview, account choice and call handoff',async()=>{
  const server=createServer((req,res)=>{
    if (req.url==='/app.js') return res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'}).end(js);
    if (req.url==='/app.css') return res.writeHead(200,{'content-type':'text/css'}).end(css);
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end('<!doctype html><meta name=viewport content="width=device-width"><link rel=stylesheet href=/app.css><body data-fluenvia-ai-pilot><button class=vocab-feature--ai disabled>Open</button><script src=/app.js></script>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.FLUENVIA_CHROME||undefined,args:['--no-sandbox']});
  let selectedVoice='marin', saves=[], started=[], polls=0;
  const device=async ({phone=true,setting=true,voice=true,bundled=false,width=320}={})=>{
    const page=await browser.newPage({viewport:{width,height:650},isMobile:width===320,hasTouch:width===320});
    page.setDefaultTimeout(6000);
    await page.exposeFunction('edge', async ({url,method,body,token})=>{
      assert.equal(token,'synthetic-profile');
      if(url.includes('rpc/'))return {ok:true,data:{enabled:false}};
      if(method==='GET'){
        polls++;
        return {ok:true,data:{enabled:true,voice,...(phone?{phoneCallUi:true}:{}),...(setting?{
          voicePreferences:true,selectedVoice,...(bundled?{}:{voicePreviewUrls:{marin:'/assets/fluenvia-ai-voice-preview-marin.mp3',cedar:'/assets/fluenvia-voice-cedar-v1.wav',coral:'//example.org/sample.mp3',sage:'/assets/fluenvia-voice-verse-v1.wav'}})
        }:{})}};
      }
      if(url.endsWith('?voice-preference=1')) {
        saves.push(body);
        selectedVoice=body.voice;
        return {ok:true,data:{selectedVoice}};
      }
      if(url.endsWith('?voice=1')) {
        started.push({voice:selectedVoice,body});
        return {ok:false,status:502};
      }
      throw Error('Unexpected endpoint');
    });
    await page.addInitScript(()=>{
      window.mediaActions=[];
      HTMLMediaElement.prototype.play=function(){window.mediaActions.push(['play',this.getAttribute('src')]);return Promise.resolve();};
      HTMLMediaElement.prototype.pause=function(){window.mediaActions.push(['pause',this.getAttribute('src')]);};
      HTMLMediaElement.prototype.load=function(){window.mediaActions.push(['load',this.getAttribute('src')]);};
      window.AudioContext=undefined;
      window.webkitAudioContext=undefined;
      Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>({getTracks:()=>[],getAudioTracks:()=>[]})}});
      window.RTCPeerConnection=class extends EventTarget{
        iceGatheringState='complete';
        createDataChannel(){return new EventTarget();}
        async createOffer(){return {sdp:'v=0'};}
        async setLocalDescription(offer){this.localDescription=offer;}
        close(){}
      };
      window.FluenviaStudentChatAuth={token:()=>'synthetic-profile',userId:()=>'synthetic-profile',
        request:(url,{method,body},token)=>window.edge({url,method,body,token})};
    });
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.getByRole('button',{name:'Чат с ИИ'}).click();
    return page;
  };
  try{
    const p=await device();
    const picker=p.locator('#fluenviaAiVoicePicker');
    const star=p.getByRole('button',{name:'Выбрать голос'});
    const call=p.getByRole('button',{name:'Позвонить'});
    assert.equal(await p.locator('.ai-chat-header').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
    assert.equal(await p.locator('.ai-chat-header .ai-chat-phone-call + .ai-chat-voice-star').count(),1);
    await star.focus();await p.keyboard.press('Enter');
    assert.equal(await picker.isVisible(),true);
    assert.equal(await picker.getByRole('radio').count(),5);
    assert.equal(await picker.getByRole('radio',{name:'Marin'}).isChecked(),true);
    assert.equal(await picker.getByRole('button',{name:'Образец Coral недоступен'}).isDisabled(),true);
    assert.equal(await picker.getByRole('button',{name:'Образец Sage недоступен'}).isDisabled(),true);
    assert.equal(await picker.getByRole('button',{name:'Образец Verse недоступен'}).isDisabled(),true);
    await picker.getByRole('button',{name:'Послушать Marin'}).click();
    await picker.getByRole('button',{name:'Послушать Cedar'}).click();
    assert.equal(await picker.getByRole('radio',{name:'Marin'}).isChecked(),true);
    assert.deepEqual(saves,[]);
    assert.equal(await picker.locator('.is-selected').count(),1);
    assert.match(await picker.locator('.is-selected').innerText(),/Marin/);
    assert.deepEqual(await p.evaluate(()=>mediaActions.filter(x=>x[0]==='play')),[
      ['play','/assets/fluenvia-ai-voice-preview-marin.mp3'],['play','/assets/fluenvia-voice-cedar-v1.wav']
    ]);
    await p.keyboard.press('Escape');
    assert.equal(await picker.isHidden(),true);
    assert.equal(await star.evaluate(e=>e===document.activeElement),true);
    assert.equal(await picker.locator('audio').getAttribute('src'),null);
    await star.click();
    await p.keyboard.press('ArrowDown');
    assert.equal(await picker.getByRole('radio',{name:'Cedar'}).isChecked(),true);
    assert.equal(await picker.getByRole('button',{name:'Сохранить'}).count(),0);
    await picker.getByText(/Cedar сохранён/).waitFor();
    assert.deepEqual(saves,[{voice:'cedar'}]);
    assert.match(await picker.locator('.is-selected').innerText(),/Cedar/);
    // Start carries only SDP. Server gets the stored choice; browser preference never overrides a call.
    await call.click();
    await p.getByText('Голос сейчас недоступен. Текстовый чат работает.').waitFor();
    assert.deepEqual(started,[{voice:'cedar',body:{sdp:'v=0'}}]);
    const desktop=await device({bundled:true,width:1100});
    await desktop.getByRole('button',{name:'Выбрать голос'}).click();
    for(const name of ['Marin','Cedar','Coral','Sage','Verse']){
      await desktop.getByRole('button',{name:'Послушать '+name}).click();
      assert.equal((await desktop.evaluate(()=>mediaActions.filter(x=>x[0]==='play').at(-1)))[1],'/assets/fluenvia-ai-voice-preview-'+name.toLowerCase()+'.mp3');
    }
    assert.equal(await desktop.getByRole('radio',{name:'Cedar'}).isChecked(),true);
    await desktop.close();
    const second=await device({phone:false});
    await second.getByRole('button',{name:'Выбрать голос'}).click();
    assert.equal(await second.getByRole('radio',{name:'Cedar'}).isChecked(),true);
    assert.equal(await second.getByRole('button',{name:'Сохранить'}).count(),1);
    selectedVoice='verse';const previous=polls;
    await p.getByRole('button',{name:'Закрыть',exact:true}).click();
    await p.getByRole('button',{name:'Чат с ИИ'}).click();
    await p.waitForFunction(()=>document.querySelector('.ai-chat-voice-star')!==null);
    await p.waitForTimeout(100);
    assert.ok(polls>previous);
    await star.click();
    assert.equal(await picker.getByRole('radio',{name:'Verse'}).isChecked(),true);
    await picker.getByRole('button',{name:'Послушать Marin'}).click();
    await p.getByRole('button',{name:'Закрыть',exact:true}).click();
    assert.equal(await picker.locator('audio').getAttribute('src'),null);
    const off=await device({phone:true,setting:false});
    assert.equal(await off.getByRole('button',{name:'Выбрать голос'}).count(),0);
    const noVoice=await device({phone:true,setting:true,voice:false});
    assert.equal(await noVoice.getByRole('button',{name:'Выбрать голос'}).count(),0);
    assert.equal(await noVoice.getByRole('button',{name:'Позвонить'}).count(),0);
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
