// Reproduce native dialog autofocus and legacy writing glow without any accounts.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const assets = path.resolve(__dirname, '..', 'assets');
async function fixture(page) {
  await page.setContent(`
    <style>
      button { border:0; border-radius:8px; min-height:36px; padding:0 12px; }
      button:focus-visible { outline:3px solid blue; outline-offset:4px; }
      [aria-pressed="true"] { background-color:rgb(228,239,255); transition:none; }
    </style>
    <main><button id="open" aria-pressed="false">Словарь</button></main>
    <dialog id="words">
      <button id="close" autofocus aria-label="Закрыть">×</button>
      <textarea aria-label="Перевод"></textarea>
    </dialog>`);
  await page.addStyleTag({ path: path.join(assets, 'gostudy-v1-lesson.css') });
  await page.addStyleTag({ path: path.join(assets, 'fluenvia-input-modality.css') });
  await page.addScriptTag({ path: path.join(assets, 'fluenvia-input-modality.js') });
  await page.evaluate(() => {
    const dialog = document.querySelector('dialog');
    const opener = document.querySelector('#open');
    opener.onclick = () => { opener.setAttribute('aria-pressed', 'true'); dialog.showModal(); };
    document.querySelector('#close').onclick = () => dialog.close();
  });
}
const computed = (locator, property) => locator.evaluate((element, key) => getComputedStyle(element)[key], property);
const focused = locator => locator.evaluate(element => element === document.activeElement);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.GOSTUDY_CHROME || undefined });
  try {
    const desktop = await browser.newPage();
    await fixture(desktop);
    const opener = desktop.locator('#open');
    const closer = desktop.locator('#close');
    const textarea = desktop.locator('textarea');
    await opener.click();
    assert.equal(await focused(closer), true, 'pointer-opened dialog retains native focus');
    assert.equal(await computed(closer, 'outlineStyle'), 'none');
    await textarea.click();
    await desktop.keyboard.type('test');
    await desktop.keyboard.press('ArrowLeft');
    assert.equal(await textarea.inputValue(), 'test');
    assert.equal(await computed(textarea, 'outlineStyle'), 'none');
    assert.equal(await computed(textarea, 'boxShadow'), 'none');
    await desktop.keyboard.press('Shift+Tab');
    assert.equal(await focused(closer), true);
    assert.equal(await computed(closer, 'outlineColor'), 'rgb(86, 97, 120)');
    await desktop.keyboard.press('Escape');
    assert.equal(await focused(opener), true, 'native focus returns to opener');
    assert.equal(await computed(opener, 'backgroundColor'), 'rgb(228, 239, 255)', 'selected style preserved');
    await desktop.keyboard.press('Enter');
    assert.equal(await focused(closer), true, 'keyboard-opened dialog retains native focus');
    assert.equal(await computed(closer, 'outlineWidth'), '2px');
    await desktop.keyboard.press('Tab');
    assert.equal(await focused(textarea), true);
    assert.equal(await computed(textarea, 'outlineStyle'), 'solid');
    await desktop.close();

    const phone = await browser.newPage({ isMobile: true, hasTouch: true, viewport: {width: 390, height: 844} });
    await fixture(phone);
    await phone.locator('#open').tap();
    assert.equal(await focused(phone.locator('#close')), true);
    assert.equal(await computed(phone.locator('#close'), 'outlineStyle'), 'none');
    console.log('PASS: mouse/touch and keyboard dialog focus, editing, and preserved selection');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
