'use strict';
// Historical rooms retain the old details/dialog. Active classrooms use tabs.
async function openChat(page) {
  if (await page.locator('#finance-chat-form').isVisible()) return;
  const tab = page.locator('#openClassroomChat');
  if (await tab.count()) await tab.click();
  else {
    const toggle = page.locator('#lessonVideo .lesson-chat-toggle');
    if (await toggle.count()) await toggle.click();
  }
}
async function openSections(page) {
  const tab = page.locator('#openClassroomSections');
  if (await tab.count()) await tab.click();
}
async function closeDictionary(page) {
  const tab = page.locator('#openClassroomSections');
  if (await tab.count()) await tab.click();
  else await page.locator('#lessonDictionary form[method=dialog] button').click();
}
module.exports = {openChat, openSections, closeDictionary};
