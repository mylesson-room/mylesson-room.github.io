/* Built and served static-link and branding smoke; no real account/network. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),url=require('node:url');
const http=require('node:http'),path=require('node:path'),{chromium}=require('playwright');
const dir=path.resolve(process.argv[2] || process.cwd());
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'};
const notFound=fs.readFileSync(path.join(dir,'404.html'));
const routes=['student-general-english-b1.html','general-english-b1-01.html','student-general-english-b1-stories.html','general-english-b1-stories-01.html'];
const server=http.createServer((req,res)=>{
  const uri=new URL(req.url,'http://local').pathname;
  const p=path.resolve(dir,'.'+uri+(uri.endsWith('/')?'index.html':''));
  try{
    assert.ok(p.startsWith(dir+path.sep));
    const data=fs.readFileSync(p);
    res.writeHead(200,{'Content-Type':types[path.extname(p)] || 'application/octet-stream'}).end(data);
  }catch{
    res.writeHead(404,{'Content-Type':types['.html']}).end(notFound);
  }
});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch(process.env.GOSTUDY_CHROME?{executablePath:process.env.GOSTUDY_CHROME}:{});
  try{
    for(const width of [320,390,1366]){
      const mobile=width<500;
      const ctx=await browser.newContext({viewport:{width,height:mobile?690:900},hasTouch:mobile,isMobile:mobile});
      try{
        await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
        const page=await ctx.newPage();
        const bad=origin+'/cabinet/lesson/old-link';
        const response=await page.goto(bad,{waitUntil:'domcontentloaded'});
        assert.equal(response.status(),404);
        assert.equal(page.url(),bad);
        assert.match(await page.title(),/^Страница не найдена · Fluenvia$/);
        await page.getByRole('heading',{name:'Страница не найдена'}).waitFor();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.ok(await page.locator('img').evaluate(async n=>{await n.decode();return n.naturalWidth>0}));
        const login=page.getByRole('link',{name:'Войти в кабинет'}),home=page.getByRole('link',{name:'На главную'});
        assert.equal(await login.getAttribute('href'),'/login.html');
        assert.equal(await home.getAttribute('href'),'/gostudy.html');
        for(const link of [login,home])assert.ok((await link.boundingBox()).height>=44);
        if(mobile) await login.tap();else{await page.keyboard.press('Tab');assert.ok(await login.evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')));await page.keyboard.press('Enter');}
        await page.waitForURL(origin+'/login.html');
        await page.goBack({waitUntil:'domcontentloaded'});
        if(mobile)await home.tap();else await home.click();
        await page.waitForURL(origin+'/gostudy.html');
        console.log('404 deep route: branded, no redirect, accessible recovery links '+width+'px');
        if(width===1366)for(const name of routes){
          const r=await page.request.get(origin+'/'+name);
          assert.equal(r.status(),200);
          const html=await r.text();
          const title=await page.evaluate(s=>new DOMParser().parseFromString(s,'text/html').title,html);
          assert.match(title,/Fluenvia$/);assert.doesNotMatch(title,/GoStudy/);
          console.log('Title:',name,title);
        }
      }finally{await ctx.close()}
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>server.close());
