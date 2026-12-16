/* Desktop and mobile navigation, visual shell, demo and placement-test smoke.
 * Login uses synthetic data; no request can reach the production backend.
 */
'use strict';
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const filename = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if (!filename.startsWith(root + path.sep)) return res.writeHead(404).end();
  try {
    const body = await readFile(filename);
    res.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.GOSTUDY_CHROME});
    for (const viewport of [{width:1365,height:900},{width:781,height:900},{width:375,height:812},{width:320,height:700}]) {
      const page = await browser.newPage({viewport,hasTouch:viewport.width < 600});
      const errors = [];
      const auth = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === origin) return route.continue();
        if (!url.hostname.endsWith('.supabase.co')) return route.abort();
        const headers = {
          'access-control-allow-origin':origin,
          'access-control-allow-methods':'GET, POST, OPTIONS',
          'access-control-allow-headers': request.headers()['access-control-request-headers'] || 'apikey,content-type,authorization',
        };
        if (request.method() === 'OPTIONS') return route.fulfill({status:204,headers});
        if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
          auth.push(request.postDataJSON());
          return route.fulfill({status:400,headers,json:{message:'Неверный email или пароль.'}});
        }
        return route.fulfill({status:200,headers,json:[]});
      });

      await page.goto(origin + '/');
      await page.waitForURL('**/login/');
      await page.locator('#unified-login').waitFor();
      assert.equal(await page.title(), 'Вход · Fluenvia');
      const verifyPalette = async () => {
        assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(248, 247, 249)');
        assert.equal(await page.locator('html').evaluate(el => el.scrollWidth <= innerWidth), true, 'no horizontal page overflow');
        await page.locator('.entry-mark').first().evaluate(el => el.decode());
      };
      await verifyPalette();
      assert.match(await page.locator('#unified-login button[type=submit]').evaluate(el => getComputedStyle(el).backgroundImage), /rgb\(17, 24, 39\)/);
      const columns = await page.locator(".login-shell").evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").map(parseFloat));
      assert.equal(columns.length, viewport.width > 780 ? 2 : 1);
      assert.ok(columns[0] > (viewport.width > 1100 ? 450 : Math.min(300, viewport.width - 32)), "login card has room for its content");
      assert.equal(await page.locator("#unified-title").evaluate(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()];
        return rects.length === 1 && rects[0].width <= el.clientWidth;
      }), true, "welcome title fits on one line");
      assert.equal(await page.locator(".login-content").evaluate(el => el.scrollWidth <= el.clientWidth), true);

      await page.locator('#unified-login-email').fill('student@example.test');
      await page.locator('#unified-password').fill('synthetic-pass');
      await page.locator('#unified-login button[type=submit]').click();
      await page.locator('#unified-status').getByText(/неверн|не удалось/i).waitFor({timeout:8000});
      assert.deepEqual(auth, [{email:'student@example.test',password:'synthetic-pass'}]);

      await page.locator('a.login-back').click();
      await page.waitForURL('**/gostudy.html');
      assert.match(await page.title(), /^Fluenvia/);
      assert.match(await page.locator('h1').getAttribute('aria-label'), /Твой английский/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      const touchSanta = page.locator('.touch-santa');
      if (viewport.width <= 720) {
        assert.equal(await touchSanta.isVisible(), true);
        assert.equal(await page.locator('.winter-hat').isVisible(), false);
        await touchSanta.click();
      } else {
        await page.getByRole('button',{name:'Надеть шапку на Деда Мороза'}).click();
      }
      await page.locator('.winter-ball').waitFor();
      assert.equal(await page.locator('.winter-deer').count(),5);
      assert.equal(await page.locator('.winter-santa.dance').isVisible(),true);
      const wordCards = page.locator('#words .word-deck article');
      assert.equal(await wordCards.count(),3);
      for (const card of await wordCards.all()) assert.equal(await card.isVisible(),true);
      const boxes=await wordCards.evaluateAll(cards=>cards.map(c=>({top:c.offsetTop,left:c.offsetLeft})));
      if(viewport.width<=720){assert.ok(boxes[0].top<boxes[1].top && boxes[1].top<boxes[2].top);}
      else {assert.ok(boxes[0].left<boxes[1].left && boxes[1].left<boxes[2].left);}
      await page.locator('#translate [data-choice="true"]').click();
      assert.match(await page.locator('#translate .feedback').textContent(),/Верно/);
      await page.locator('#write input').fill('available');
      await page.locator('#write form button').click();
      assert.match(await page.locator('#write .feedback').textContent(),/Верно/);
      await page.locator('#play-word').click();
      await page.waitForFunction(()=>document.querySelector('#word-audio').currentTime>0);
      await page.locator('#listen [data-choice="true"]').click();
      assert.match(await page.locator('#listen .feedback').textContent(),/Верно/);
      assert.equal(await page.locator('#exercises :is(.tile-video,.tile-audio)').count(),2);
      assert.equal(await page.locator('#assistant :is(.ai-written,.ai-topic,.ai-voice)').count(),3);
      await page.getByRole('link',{name:'Посмотреть класс',exact:true}).click();
      await page.waitForURL('**/gostudy.html#demo');
      if (process.env.FLUENVIA_LANDING_SCREENSHOTS) {
        await page.goto(origin + '/gostudy.html#words');
        await page.screenshot({path:'/tmp/fluenvia-landing-' + viewport.width + '.png'});
      }
      await page.getByRole('link',{name:'Попробовать задание',exact:true}).click();
      await page.waitForURL('**/gostudy-practice.html#demo');
      await page.locator('[data-demo="practice"]').click();
      await page.locator('#practice [data-answer="true"]').click();
      assert.equal(await page.locator('#practice .feedback').getAttribute('data-correct'), 'true');
      await page.locator('#start').click();
      assert.match(await page.locator('#position').textContent(), /1\s*\/\s*15|1.*15/);
      await page.locator('#choices input').first().check();
      await page.locator('#forward').click();
      assert.match(await page.locator('#position').textContent(), /2\s*\/\s*15|2.*15/);
      await page.locator('.top-login').click();
      await page.waitForURL('**/login/');
      await page.locator('#unified-login').waitFor();
      assert.deepEqual(errors, []);
      console.log('PASS public entry ' + viewport.width + 'px: root redirect, brand/palette, login/rejection, demo, quiz, landing links');
      await page.close();
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

