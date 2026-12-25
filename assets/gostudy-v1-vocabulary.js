const WORDS_STORAGE_KEY = document.body.dataset.vocabularyKey || 'gostudy-business-ai-shared-v1';
const wordsDialog = document.querySelector('#words');
const wordsList = document.querySelector('#wordsList');
const practiceDialog = document.querySelector('#practiceDialog');
let practiceWords = [], practiceDistractors = [], practiceIndex = 0;
const masteryEnabled = Boolean(document.getElementById('cabinet-settings'));
const mastery = new Map();
const masteryKey = word => String(word?.en || '').trim().toLocaleLowerCase('en');
const isLearned = word => {
  if (!masteryEnabled) return false;
  const status = mastery.get(masteryKey(word));
  return status ? Boolean(status.studied_at) : Boolean(word?.learned);
};
const wordStatus = word => masteryEnabled && mastery.get(masteryKey(word))?.archived_at
  ? 'archived' : isLearned(word) ? 'learned' : 'learning';
const activeWords = () => loadSavedWords().filter(word => wordStatus(word) === 'learning');
const wordsForTab = () => loadSavedWords().filter(word => !masteryEnabled || wordStatus(word) === wordTab);
const practiceCandidates = () => wordTab === 'archived' ? [] : wordsForTab().filter(word => String(word.ru || '').trim());
let practiceScope = 'learning';
let choosingPracticeWords = false;
const selectedPracticeKeys = new Set();
const practiceFromWords = document.querySelector('#practiceFromWords');
const choiceDialog = document.createElement('dialog');
choiceDialog.id = 'fluenvia-vocab-choice';
choiceDialog.className = 'vocab-dialog fluenvia-vocab-choice';
choiceDialog.setAttribute('aria-labelledby', 'fluenvia-vocab-choice-title');
choiceDialog.innerHTML = `
  <h2 id="fluenvia-vocab-choice-title">Тренировать все слова?</h2>
  <div class="fluenvia-vocab-choice-actions">
    <button type="button" class="primary" data-practice-all autofocus>Да</button>
    <button type="button" class="secondary" data-practice-select>Выбрать</button>
    <button type="button" aria-label="Закрыть" data-practice-dismiss>×</button>
  </div>`;
document.body.append(choiceDialog);
const selectionHint = document.createElement('p');
selectionHint.id = 'fluenvia-vocab-selection-hint';
selectionHint.textContent = 'Отметьте слова для тренировки. Слова без перевода выбрать нельзя.';
selectionHint.hidden = true;
wordsList.before(selectionHint);
const cancelSelection = document.createElement('button');
cancelSelection.id = 'fluenvia-vocab-selection-cancel';
cancelSelection.type = 'button';
cancelSelection.className = 'secondary';
cancelSelection.textContent = 'Отмена';
cancelSelection.hidden = true;
practiceFromWords.before(cancelSelection);

function resetPracticeSelection() {
  choosingPracticeWords = false;
  selectedPracticeKeys.clear();
}

function updatePracticeFooter() {
  const available = practiceCandidates();
  if (choosingPracticeWords) {
    const keys = new Set(available.map(masteryKey));
    for (const key of selectedPracticeKeys) if (!keys.has(key)) selectedPracticeKeys.delete(key);
  }
  practiceFromWords.hidden = wordTab === 'archived';
  practiceFromWords.textContent = choosingPracticeWords ? 'Продолжить' : 'Тренировать';
  practiceFromWords.disabled = choosingPracticeWords ? !selectedPracticeKeys.size : !available.length;
  if (choosingPracticeWords) {
    practiceFromWords.removeAttribute('aria-haspopup');
    practiceFromWords.removeAttribute('aria-controls');
  } else {
    practiceFromWords.setAttribute('aria-haspopup', 'dialog');
    practiceFromWords.setAttribute('aria-controls', choiceDialog.id);
  }
  cancelSelection.hidden = !choosingPracticeWords;
  selectionHint.hidden = !choosingPracticeWords;
}
const masteryAuth=()=>[window.GoStudyPrivateAccess,window.GoStudyFinanceAuth].find(auth=>auth?.userId());
async function masteryRequest(path,options={}) {
  const auth=masteryAuth();
  if(!auth?.userId())return null;
  const response=auth===window.GoStudyPrivateAccess ? await auth.request(path,options) : await auth.request(path,options,await auth.token());
  if(!response.ok)throw Error('Не удалось синхронизировать статус слов ('+response.status+').');
  return response.data;
}
const pendingMastery = new Map();
let masteryRevision = 0;
async function loadMastery() {
  if(!masteryEnabled)return;
  try {
    const auth=masteryAuth();
    if(!auth?.userId())return;
    const url='/rest/v1/gostudy_finance_word_progress?select=word_key,successful_count,studied_at,archived_at&student_id=eq.'+encodeURIComponent(auth.userId());
    const revision = masteryRevision;
    const records=await masteryRequest(url);
    if (revision !== masteryRevision || pendingMastery.size || masteryAuth()?.userId() !== auth.userId()) return;
    mastery.clear();
    for(const record of records||[])mastery.set(record.word_key,record);
    updateVocabularyCount();
    if(wordsDialog?.open)openVocabulary();
  } catch(e){console.warn('Word mastery sync:',e.message);}
}
const masteryModes = new Set(['cards', 'choice', 'type', 'listen']);
function syncMasteryAttempt(word, mode, correct, review) {
  const key = masteryKey(word);
  const userId = masteryAuth()?.userId();
  if (!masteryEnabled || !key || !userId || !masteryModes.has(mode)) return;
  const queueKey = userId + ':' + key;
  const previous = pendingMastery.get(queueKey) || Promise.resolve();
  masteryRevision++;
  const attempt = previous.then(async () => {
    if (masteryAuth()?.userId() !== userId) return;
    const before = isLearned(word);
    // Preserve old words learned from classroom events until the learner misses one.
    if (wordStatus(word) === 'archived' || (correct && before && !mastery.has(key))) return;
    if (review && correct && !before) return;
    const row = await masteryRequest('/rest/v1/rpc/fluenvia_record_word_mastery', {
      method: 'POST', body: {p_word_key: key, p_mode: mode, p_correct: correct, p_review: review}
    });
    if (!row || row.word_key !== key || masteryAuth()?.userId() !== userId) return;
    mastery.set(key, row);
    if (row.studied_at && !before) window.FinanceLive?.send('word_mastered', {en: word.en});
    updateVocabularyCount();
    if (wordsDialog?.open) openVocabulary();
  }).catch(() => {
    const result = document.querySelector('#practiceProgress');
    if (result) result.textContent = 'Не удалось сохранить прогресс слова. Попробуйте ещё раз.';
  }).finally(() => {
    if (pendingMastery.get(queueKey) === attempt) pendingMastery.delete(queueKey);
  });
  pendingMastery.set(queueKey, attempt);
}

async function restoreArchivedWord(word, button, status) {
  const key = masteryKey(word);
  const userId = masteryAuth()?.userId();
  const queueKey = userId + ':' + key;
  if (!userId || pendingMastery.has(queueKey)) return;
  button.disabled = true;
  masteryRevision++;
  const request = masteryRequest('/rest/v1/rpc/fluenvia_restore_archived_word', {
    method: 'POST', body: {p_word_key: key}
  });
  pendingMastery.set(queueKey, request);
  let restored = false;
  try {
    const row = await request;
    if (masteryAuth()?.userId() !== userId) return;
    if (!row || row.word_key !== key || row.archived_at) throw Error('Restore not confirmed');
    mastery.set(key, row);
    restored = true;
  } catch {
    status.textContent = 'Не удалось вернуть слово. Попробуйте ещё раз.';
  } finally {
    pendingMastery.delete(queueKey);
    button.disabled = false;
  }
  if (restored) {
    status.textContent = 'Слово возвращено в «На изучении».';
    updateVocabularyCount();
    if (wordsDialog.open) {
      openVocabulary();
      wordsDialog.querySelector('[data-word-tab=archived]')?.focus({preventScroll:true});
    }
  }
}

function loadSavedWords() {
  return readSavedWords().filter(word => !window.GoStudyWordActions?.hidden(word,WORDS_STORAGE_KEY));
}
async function removeCabinetWord(word) {
  if (window.FinanceLive?.connected()) await FinanceLive.removeWord(word);
  else if (document.body.hasAttribute('data-word-actions-room')) throw Error('Словарь ещё подключается.');
  else if (window.GoStudyPrivateVocabulary?.remove) await GoStudyPrivateVocabulary.remove(word);
  else GoStudyWordActions.hide(word,WORDS_STORAGE_KEY);
  updateVocabularyCount();
  if(wordsDialog.open)openVocabulary();
}
function readSavedWords() {
  if(document.body.dataset.cloudVocabulary === 'sweden-a2')
    return window.GoStudySwedenCloudWords?.words() || [];
  // Authenticated Finance lessons keep their original real-time source.
  const legacy = document.body.dataset.vocabularySources;
  const storageKey = document.body.dataset.vocabularyKey || WORDS_STORAGE_KEY;
  const roomCabinet = document.body.hasAttribute('data-word-actions-room');
  const classroomWords = window.FinanceLive?.connected();
  if (legacy && classroomWords && !roomCabinet) {
    const combined = new Map();
    const read = (store,key) => {
      try {
        const saved = JSON.parse(store.getItem(key) || '{}');
        for (const word of Array.isArray(saved) ? saved : saved.words || []) {
          if (typeof word?.en === 'string' && word.en.trim()) combined.set(word.en.trim().toLowerCase(),word);
        }
      } catch {}
    };
    for (const key of [...legacy.split(' '), storageKey]) {
      read(localStorage,key);
      if (window.GoStudyStorage) read(window.GoStudyStorage,key);
    }
    for (const word of FinanceLive.words()) combined.set(word.en.trim().toLowerCase(),word);
    return [...combined.values()].map(word => ({en:word.en.trim(),ru:String(word.ru || '').trim()}));
  }
  if (classroomWords && !roomCabinet) return FinanceLive.words();
  if (!roomCabinet && (document.body.dataset.classroomCourse || document.body.dataset.liveCourse)) return [];
  // For historic course dashboards, the same canonical vocabulary UI reads
  // all previously used lesson keys without changing or deleting their data.
  const keys = [...new Set([...(legacy ? legacy.split(/\s+/).filter(Boolean) : []), storageKey])];
  const combined = new Map();
  for (const key of keys) {
    for (const store of [localStorage, window.GoStudyStorage].filter(Boolean)) {
      try {
        const saved=JSON.parse(store.getItem(key)||'{}');
        const words=Array.isArray(saved) ? saved : saved.words||[];
        for (const word of words) {
          if (typeof word?.en !== 'string' || !word.en.trim()) continue;
          const en=word.en.trim(),ru=String(word.ru||'').trim();
          combined.set(en.toLowerCase(),{en,ru});
        }
      }catch{}
    }
  }
  for (const word of window.FluenviaCabinetAssignedWords?.words() || []) {
    if (typeof word?.en !== 'string' || !word.en.trim()) continue;
    const en=word.en.trim(),ru=String(word.ru||'').trim(),key=en.toLowerCase();
    if (ru || !combined.has(key)) combined.set(key,{en,ru});
  }
  if (roomCabinet && classroomWords) {
    for (const word of FinanceLive.words()) combined.set(word.en.trim().toLowerCase(),word);
  }
  return [...combined.values()];
}
function updateVocabularyCount() {
  const count = masteryEnabled ? activeWords().length : loadSavedWords().length;
  document.querySelector('#vocabCount').textContent = count ? count + ' ' + (count % 10 === 1 && count % 100 !== 11 ? 'слово' : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? 'слова' : 'слов') + ' сохранено' : 'Добавляйте слова из урока';
}
function openVocabulary() {
  const visibleWords = loadSavedWords();
  const counts = { learning: 0, learned: 0, archived: 0 };
  for (const word of visibleWords) counts[wordStatus(word)]++;
  const words = masteryEnabled ? visibleWords.filter(word => wordStatus(word) === wordTab) : visibleWords;
  wordsDialog.classList.toggle('fluenvia-vocab-selecting', choosingPracticeWords);
  if (masteryEnabled) document.querySelectorAll('[data-word-tab]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.wordTab === wordTab));
    const badge = button.querySelector('.vocabulary-tab-count');
    if (badge) badge.textContent = String(counts[button.dataset.wordTab]);
    button.disabled = choosingPracticeWords;
    button.parentElement.hidden = choosingPracticeWords;
  });
  updatePracticeFooter();
  const focusedKey = document.activeElement?.dataset.practiceKey;
  const scrollPosition = wordsList.scrollTop;
  wordsList.replaceChildren();
  const status = document.querySelector('#wordsActionStatus') || document.createElement('p');
  status.id = 'wordsActionStatus';
  status.setAttribute('role', 'status');
  if (!status.isConnected && document.body.hasAttribute('data-word-actions')) wordsList.after(status);
  for (const word of words.slice().reverse()) {
    const item = document.createElement('li');
    const en = document.createElement('strong');
    en.textContent = word.en;
    const ru = document.createElement('span');
    ru.textContent = ' — ' + (word.ru || 'перевод не указан');
    if (choosingPracticeWords) {
      const label = document.createElement('label');
      label.className = 'fluenvia-vocab-select-row';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'fluenvia-vocab-select-checkbox';
      checkbox.dataset.practiceKey = masteryKey(word);
      checkbox.checked = selectedPracticeKeys.has(checkbox.dataset.practiceKey);
      checkbox.disabled = !String(word.ru || '').trim();
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) selectedPracticeKeys.add(checkbox.dataset.practiceKey);
        else selectedPracticeKeys.delete(checkbox.dataset.practiceKey);
        updatePracticeFooter();
      });
      const copy = document.createElement('span');
      copy.append(en, ru);
      label.append(checkbox, copy);
      item.append(label);
    } else if (wordTab === 'archived') {
      const text = document.createElement('span');
      text.className = 'word-action-copy';
      text.append(en, ru);
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.className = 'vocabulary-archive-restore';
      restore.textContent = 'Вернуть в тренировку';
      restore.setAttribute('aria-label', 'Вернуть в тренировку: ' + word.en);
      restore.onclick = () => restoreArchivedWord(word, restore, status);
      item.append(text, restore);
    } else if (document.body.hasAttribute('data-word-actions') && window.GoStudyWordActions) {
      const text = document.createElement('span');
      text.className = 'word-action-copy';
      text.append(en,ru);
      item.append(GoStudyWordActions.buildRow(word,text,status,removeCabinetWord));
    } else item.append(en,ru);
    wordsList.append(item);
  }
  const empty = document.querySelector('#wordsEmpty');
  empty.hidden = words.length !== 0;
  empty.textContent = wordTab === 'archived' ? 'В архиве пока нет слов.'
    : wordTab === 'learned' ? 'Пока нет изученных слов.'
      : 'Слов пока нет. Добавьте слова в уроке — они появятся здесь.';
  const total = document.querySelector('#wordsTotal');
  total.hidden = masteryEnabled;
  total.textContent = masteryEnabled ? '' : 'Сохранено: ' + words.length;
  if (!wordsDialog.open) wordsDialog.showModal();
  wordsList.scrollTop = scrollPosition;
  if (focusedKey) {
    const current = Array.from(wordsList.querySelectorAll('[data-practice-key]:enabled')).find(input => input.dataset.practiceKey === focusedKey);
    (current || wordsList.querySelector('input:enabled') || cancelSelection).focus({preventScroll: true});
  }
}
let wordTab='learning';
if(masteryEnabled && wordsDialog){
  const tabs=document.createElement('div');tabs.className='vocabulary-status-tabs';
  for(const [id,name] of [['learning','На изучении'],['learned','Изучено'],['archived','Архив']]){
    const button=document.createElement('button');button.type='button';button.dataset.wordTab=id;
    if (id === 'archived') button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.3"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9m-9 4h4"/></svg>';
    button.append(name);
    if (id !== 'archived') {
      const badge = document.createElement('span');
      badge.className = 'vocabulary-tab-count';
      button.append(' ', badge);
    }
    button.onclick=()=>{wordTab=id;wordsList.scrollTop=0;openVocabulary();};
    tabs.append(button);
  }
  wordsList.before(tabs);
}
const practiceModes = ['cards','choice','type','listen'];
const speechPracticeEnabled = document.body.hasAttribute('data-fluenvia-speech-practice') && Boolean(document.querySelector('#practiceSpeechStart'));
if (speechPracticeEnabled) practiceModes.push('speech');
// Keep the tab discoverable without starting the unfinished speaking mode.
let speechPilotActor=null,speechPilotCheck=0;
let speechModeInDevelopment = speechPracticeEnabled && !document.body.hasAttribute('data-fluenvia-live-speaking');
let practiceDevelopment;
if (speechModeInDevelopment) {
  practiceDevelopment = document.createElement('section');
  practiceDevelopment.className = 'practice-flashcard practice-in-development';
  practiceDevelopment.hidden = true;
  const title = document.createElement('h3');
  title.textContent = 'В разработке';
  practiceDevelopment.append(title);
  practiceDialog.querySelector('.practice-stage').prepend(practiceDevelopment);
}
let practiceMode = 'cards';
const practiceEl = selector => document.querySelector(selector);
let nextPractice = null, practiceCompletion = null, choiceAnnouncement = null, choiceAdvanceTimer = null;
let usesDictionaryAudio = false, resultHeading = null, resultScore = null, resultMessage = null;
let cardAssessment = null, cardAssessmentPrompt = null, shownPracticeResult = false;
const firstPracticeAnswer = new Map();
function recordPracticeAnswer(correct) {
  if (practiceIndex >= practiceWords.length || firstPracticeAnswer.has(practiceIndex)) return;
  firstPracticeAnswer.set(practiceIndex, correct);
  syncMasteryAttempt(practiceWords[practiceIndex], practiceMode, correct, practiceScope === 'learned');
}
function resetPracticeScore() {
  firstPracticeAnswer.clear();
  shownPracticeResult = false;
  practiceCompletion?.querySelector('.practice-fireworks')?.remove();
}
function renderPracticeResult() {
  if (shownPracticeResult) return;
  shownPracticeResult = true;
  const total = practiceWords.length;
  const correct = [...firstPracticeAnswer.values()].filter(Boolean).length;
  const ratio = correct / total;
  const tier = correct === total ? 'perfect' : ratio >= .75 ? 'almost' : ratio >= .5 ? 'middle' : 'encourage';
  const copy = {
    perfect: ['Great job!', 'Вы вспомнили все слова.'],
    almost: ['Almost there!', 'Ещё немного практики с трудными словами.'],
    middle: ['Good progress!', 'Повторите слова, которые пока не вспомнились.'],
    encourage: ['Keep going!', 'Попробуйте ещё раз. С каждым повтором слова запоминаются лучше.']
  };
  const cards = practiceMode === 'cards';
  practiceCompletion.dataset.tier = tier;
  resultHeading.textContent = copy[tier][0];
  resultScore.textContent = correct + ' из ' + total;
  resultMessage.textContent = (cards ? 'Самооценка: сколько слов вы вспомнили.' : 'Верно с первой попытки, без подсказок.') + ' ' + copy[tier][1];
  // A perfect round celebrates both checked answers and explicitly self-rated recall.
  if (tier === 'perfect') {
    const decoration = document.createElement('span');
    decoration.className = 'practice-fireworks';
    decoration.setAttribute('aria-hidden', 'true');
    for (let i=0;i<8;i++) {
      const spark = document.createElement('i');
      spark.style.setProperty('--angle', (i * 45) + 'deg');
      decoration.append(spark);
    }
    practiceCompletion.append(decoration);
  }
  if (practiceDialog.open) resultHeading.focus({preventScroll:true});
}
if (speechPracticeEnabled) {
  practiceCompletion = document.createElement('div');
  practiceCompletion.className = 'practice-completion';
  practiceCompletion.hidden = true;
  const resultCopy = document.createElement('div');
  resultHeading = document.createElement('h3');
  resultHeading.lang = 'en';
  resultHeading.tabIndex = -1;
  resultHeading.setAttribute('aria-describedby','practiceResultScore practiceResultMessage');
  resultScore = document.createElement('p');
  resultScore.id = 'practiceResultScore';
  resultMessage = document.createElement('p');
  resultMessage.id = 'practiceResultMessage';
  resultCopy.append(resultHeading,resultScore,resultMessage);
  practiceCompletion.append(resultCopy);
  practiceEl('.practice-stage').append(practiceCompletion);

  cardAssessment = document.createElement('div');
  cardAssessment.className = 'practice-card-assessment';
  cardAssessment.hidden = true;
  cardAssessment.setAttribute('role','group');
  cardAssessment.setAttribute('aria-labelledby','practice-card-assessment-prompt');
  cardAssessmentPrompt = document.createElement('p');
  cardAssessmentPrompt.id = 'practice-card-assessment-prompt';
  cardAssessmentPrompt.textContent = 'Вспомнили перевод до подсказки?';
  cardAssessmentPrompt.hidden = true;
  practiceEl('#practiceAnswer').after(cardAssessmentPrompt);
  for (const [label,correct] of [['Не вспомнил',false],['Вспомнил',true]]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = correct ? 'primary' : 'secondary';
    button.textContent = label;
    button.addEventListener('click', () => {
      if (!practiceDialog.open || cardAssessment.hidden || practiceMode !== 'cards') return;
      recordPracticeAnswer(correct);
      practiceIndex++;
      drawPractice();
    });
    cardAssessment.append(button);
  }
  practiceEl('#nextWord').after(cardAssessment);

  nextPractice = document.createElement('button');
  nextPractice.type = 'button';
  nextPractice.id = 'nextPracticeMode';
  nextPractice.className = 'primary';
  nextPractice.textContent = 'Следующая тренировка';
  nextPractice.hidden = true;
  nextPractice.addEventListener('click', () => {
    if (!practiceDialog.open || practiceIndex < practiceWords.length) return;
    const mode = practiceModes[practiceModes.indexOf(practiceMode) + 1];
    if (mode) setPracticeMode(mode);
  });
  practiceEl('#restartPractice').after(nextPractice);

  choiceAnnouncement = document.createElement('span');
  choiceAnnouncement.className = 'practice-choice-announcement';
  choiceAnnouncement.setAttribute('role', 'status');
  practiceEl('#practiceOptions').after(choiceAnnouncement);

  if (window.GoStudyWordActions?.audio) {
    const audio = window.GoStudyWordActions.audio(() => practiceWords[practiceIndex]?.en);
    audio.id = 'speakWord';
    audio.classList.add('practice-audio-icon');
    audio.setAttribute('aria-label', 'Прослушать слово');
    audio.title = 'Прослушать слово';
    practiceEl('#speakWord').replaceWith(audio);
    usesDictionaryAudio = true;
  }
  const question = practiceEl('#practiceQuestion');
  const wordLine = document.createElement('div');
  wordLine.className = 'practice-word-line';
  question.before(wordLine);
  wordLine.append(practiceEl('#speakWord'), question);
}
let choiceFeedbackTimer = null;
function stopChoiceFeedback() {
  if (choiceFeedbackTimer !== null) clearTimeout(choiceFeedbackTimer);
  choiceFeedbackTimer = null;
}
function choiceShards(button) {
  const effect = document.createElement('span');
  effect.className = 'practice-choice-shards';
  effect.setAttribute('aria-hidden','true');
  for (const [shape,x,y,turn] of [
    ['0 0, 38% 0, 29% 44%',-28,-19,-34],['0 0, 29% 44%, 0 53%',-35,-5,19],
    ['38% 0, 73% 0, 55% 50%, 29% 44%',-6,-26,-19],
    ['73% 0, 100% 0, 100% 39%, 55% 50%',32,-20,27],
    ['0 53%, 29% 44%, 55% 50%, 23% 100%, 0 100%',-25,20,-22],
    ['55% 50%, 71% 100%, 23% 100%',-5,24,30],
    ['55% 50%, 100% 39%, 100% 100%, 71% 100%',33,19,24]
  ]) {
    const shard = document.createElement('i');
    shard.style.clipPath = 'polygon('+shape+')';
    shard.style.setProperty('--shard-x',x+'px');
    shard.style.setProperty('--shard-y',y+'px');
    shard.style.setProperty('--shard-turn',turn+'deg');
    effect.append(shard);
  }
  button.append(effect);
}
function dismissWrongChoice(button,container) {
  const preserveFocus = button.matches(':focus-visible');
  button.disabled = true;
  if (preserveFocus) container.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  const hide = () => {
    button.dataset.choiceResult = 'removed';
    button.setAttribute('aria-hidden','true');
    button.querySelector('.practice-choice-shards')?.remove();
  };
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { hide(); return; }
  button.dataset.choiceResult = 'incorrect';
  choiceFeedbackTimer = setTimeout(() => {
    button.dataset.choiceResult = 'shattering';
    choiceShards(button);
    choiceFeedbackTimer = setTimeout(() => {
      choiceFeedbackTimer = null;
      hide();
    }, 280);
  }, 1080);
}
function stopChoiceAdvance() {
  stopChoiceFeedback();
  if (choiceAdvanceTimer !== null) clearTimeout(choiceAdvanceTimer);
  choiceAdvanceTimer = null;
}

const normalized = text => String(text).trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?,;:]+$/,'');
const englishAnswer = text => normalized(String(text).normalize('NFKC').replace(/[‘’]/g,"'").replace(/[-‐‑]/g,' '));
let speechVersion = 0, speechAttempt = null, speechTimeout = null, speechSolved = false, requestSpeechFinish = null;
const speechLanguage = 'en-US';
const speechConfig = {langs:[speechLanguage],processLocally:true};
const speechStatus = text => { practiceEl('#practiceSpeechStatus').textContent=text; };
const speechStart = () => practiceEl('#practiceSpeechStart');
const speechInstall = () => practiceEl('#practiceSpeechInstall');
function localSpeechConstructor() {
  // Never fall back to a potentially server-backed recognition service.
  return [window.SpeechRecognition,window.webkitSpeechRecognition].find(Ctor =>
    typeof Ctor === 'function' && 'processLocally' in Ctor.prototype && typeof Ctor.available === 'function');
}
function stopPracticeSpeech(abortRecognition = true) {
  speechVersion++;
  if (speechTimeout !== null) clearTimeout(speechTimeout);
  speechTimeout=null;
  const attempt=speechAttempt;
  speechAttempt=null;
  requestSpeechFinish=null;
  if (attempt) {
    attempt.onresult=attempt.onerror=attempt.onend=null;
    if (abortRecognition) { try { attempt.abort(); } catch {} }
  }
  const label=speechStart()?.querySelector('span');
  if (label) label.textContent='Сказать в микрофон';
}
async function verifySpeechPilot() {
  if (!speechModeInDevelopment || document.body.dataset.cloudVocabulary!=='sweden-a2' ||
      !document.getElementById('cabinet-settings')) return;
  const auth=window.FluenviaStudentChatAuth,actor=auth?.userId?.();
  if (!actor) return;
  const check=++speechPilotCheck;
  try {
    const token=await auth.token();
    if(!token || auth.userId()!==actor) return;
    const r=await auth.request('/auth/v1/user',{},token), u=r?.data;
    if (check!==speechPilotCheck || practiceMode!=='speech' || !practiceDialog.open ||
        window.FluenviaStudentChatAuth!==auth || auth.userId()!==actor || !r?.ok ||
        u?.id!==actor || u.role!=='authenticated' || u.is_anonymous===true ||
        u.app_metadata?.fluenvia_vocab_speech_pilot!==true) return;
    speechPilotActor=actor;
    speechModeInDevelopment=false;
    drawPractice();
  } catch { /* Fail closed, without starting microphone. */ }
}
function resetSpeechPilot() {
  speechPilotCheck++;
  if(speechPilotActor) {speechPilotActor=null;speechModeInDevelopment=true;}
}
async function checkPracticeSpeech() {
  if (speechModeInDevelopment) return;
  const version=++speechVersion, Ctor=localSpeechConstructor();
  speechStart().disabled=true;
  speechInstall().hidden=true;
  if (!Ctor) {
    speechStatus('Этот браузер не распознаёт речь на устройстве. Можно ответить текстом.');
    return;
  }
  speechStatus('Проверяем локальное распознавание…');
  let availability='unavailable';
  try { availability=await Ctor.available(speechConfig); } catch {}
  if (version!==speechVersion || practiceMode!=='speech') return;
  const installed=availability==='available';
  speechStart().disabled=!installed;
  speechInstall().hidden=installed || !['downloadable','downloading'].includes(availability) || typeof Ctor.install!=='function';
  speechStatus(installed ? 'Аудио остаётся на устройстве.' :
    !speechInstall().hidden ? 'Для распознавания нужен английский языковой пакет. Можно ответить текстом.' :
    'Локальное распознавание недоступно. Можно ответить текстом.');
}
function acceptPracticeAnswer(word,text,showResult=true) {
  const canonical = practiceMode==='speech' ? englishAnswer : normalized;
  if (!word || !canonical(text)) return false;
  const correct = canonical(text)===canonical(word.en);
  recordPracticeAnswer(correct);
  if (!correct) return false;
  if (showResult) showFeedback('Верно! '+word.en+' — '+word.ru,true);
  return true;
}
function startPracticeSpeech() {
  if (speechModeInDevelopment || (speechPilotActor && window.FluenviaStudentChatAuth?.userId?.()!==speechPilotActor)) return;
  if (requestSpeechFinish) {
    requestSpeechFinish();
    return;
  }
  const Ctor=localSpeechConstructor(), word=practiceWords[practiceIndex], version=speechVersion, index=practiceIndex;
  if (!Ctor || !word || speechSolved || practiceMode!=='speech' || !practiceDialog.open || speechStart().disabled) return;
  const current = () => {
    if(speechPilotActor && window.FluenviaStudentChatAuth?.userId?.()!==speechPilotActor) {
      resetSpeechPilot();
      stopPracticeSpeech();
      return false;
    }
    return version===speechVersion && practiceDialog.open && practiceMode==='speech' && practiceIndex===index;
  };
  const retry = text => {
    if (!current()) return;
    stopPracticeSpeech();
    speechStart().disabled=false;
    speechStatus(text);
  };
  try {
    const recognition=new Ctor();
    recognition.processLocally=true;
    if (recognition.processLocally!==true) throw new Error('Local speech recognition unavailable');
    recognition.lang=speechLanguage;
    recognition.continuous=!speechPilotActor;
    recognition.interimResults=!speechPilotActor;
    recognition.maxAlternatives=1;
    speechAttempt=recognition;
    let stopping=false;
    const segments=new Map();
    function finish(abortRecognition=false) {
      if (speechAttempt!==recognition || !current()) return;
      const heard=[...segments.entries()].sort(([a],[b])=>a-b)
        .filter(([,segment])=>segment.final).map(([,segment])=>segment.text).join(' ');
      const uncertain=[...segments.values()].some(segment=>segment.final &&
        Number.isFinite(segment.confidence) && segment.confidence>0 && segment.confidence<0.55);
      stopPracticeSpeech(abortRecognition);
      speechStart().disabled=false;
      if (speechPilotActor && englishAnswer(heard) && !uncertain && englishAnswer(heard)!==englishAnswer(word.en)) {
        recordPracticeAnswer(false);
        speechStatus('Распознано: «'+heard.slice(0,120)+'».');
        showFeedback('Неверно. Попробуйте ещё раз.');
        return;
      }
      // A partial or misheard transcript is not a wrong answer. The learner
      // can repeat the whole phrase or explicitly submit a typed answer.
      if (!heard || (speechPilotActor && uncertain) || englishAnswer(heard)!==englishAnswer(word.en)) {
        speechStatus(heard ?
          'Распознано: «'+heard+'». Повторите ответ целиком или введите его текстом.' :
          'Не удалось расслышать ответ. Повторите его целиком или введите текстом.');
        return;
      }
      speechStatus('');
      if (acceptPracticeAnswer(word,heard)) {
        speechSolved=true;
        speechStart().disabled=true;
        practiceEl('#practiceSpeechType').disabled=true;
        practiceEl('#practiceTypeForm').hidden=true;
      }
    }
    requestSpeechFinish=()=>{
      if (stopping || speechAttempt!==recognition || !current()) return;
      stopping=true;
      clearTimeout(speechTimeout);
      speechStart().disabled=true;
      speechStatus('Завершаем распознавание…');
      // Give the recognizer time to send its last final results after stop().
      speechTimeout=setTimeout(()=>finish(true),2000);
      try { recognition.stop(); } catch { finish(true); }
    };
    recognition.onresult=event=>{
      if (speechAttempt!==recognition || !current()) return;
      for (let i=event.resultIndex || 0;i<event.results.length;i++) {
        const result=event.results[i], text=result?.[0]?.transcript?.trim();
        if (!segments.get(i)?.final && text) segments.set(i,{text,final:result.isFinal===true,confidence:result?.[0]?.confidence});
      }
      for (const [i,segment] of segments) {
        if (!segment.final && i>=event.results.length) segments.delete(i);
      }
    };
    recognition.onerror=event=>retry(['not-allowed','service-not-allowed','audio-capture'].includes(event.error) ?
      'Микрофон или локальное распознавание недоступны. Проверьте разрешения или ответьте текстом.' :
      'Не удалось распознать ответ. Можно повторить или ответить текстом.');
    recognition.onend=()=>finish();
    practiceEl('#practiceAnswer').hidden=true;
    practiceEl('#practiceTypeForm').hidden=true;
    speechStart().querySelector('span').textContent='Готово';
    speechStatus(speechPilotActor?'Скажите ответ по-английски.':'Скажите фразу целиком по-английски, затем нажмите «Готово».');
    speechTimeout=setTimeout(requestSpeechFinish,speechPilotActor?8000:15000);
    recognition.start();
  } catch {
    retry('Не удалось включить локальное распознавание. Можно ответить текстом.');
  }
}
function speakPracticeWord() {
  if (!window.speechSynthesis || !practiceWords[practiceIndex]) return;
  window.speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(practiceWords[practiceIndex].en);
  utterance.lang='en-GB';utterance.rate=.87;window.speechSynthesis.speak(utterance);
}
function showFeedback(text,correct=false) {
  const feedback=practiceEl('#practiceAnswer');
  feedback.textContent=text;feedback.hidden=false;
  feedback.dataset.correct=correct?'true':'false';
  if (correct) {practiceEl('#revealWord').hidden=true;practiceEl('#nextWord').hidden=false;}
}
function drawPractice() {
  if(speechPilotActor && window.FluenviaStudentChatAuth?.userId?.()!==speechPilotActor) resetSpeechPilot();
  stopChoiceAdvance();
  if (speechPracticeEnabled) {
    const input = practiceEl('#practiceInput');
    input.readOnly = false;
    input.removeAttribute('aria-invalid');
    const check = practiceEl('#practiceTypeForm button');
    check.disabled = false;
    delete check.dataset.typedResult;
  }
  stopPracticeSpeech();
  speechSolved=false;
  practiceEl('.practice-stage').scrollTop=0;
  const isEmpty=practiceWords.length===0, finished=!isEmpty && practiceIndex>=practiceWords.length;
  const paused = speechModeInDevelopment && practiceMode === 'speech';
  if (practiceDevelopment) {
    practiceDevelopment.hidden = !paused;
    practiceEl('.practice-progress').hidden = paused;
  }
  for (const control of practiceEl('#practiceModes').querySelectorAll('button'))control.setAttribute('aria-pressed',String(control.dataset.mode===practiceMode));
  practiceEl('#practiceFlashcard').hidden=isEmpty||finished;
  practiceEl('#practiceEmpty').hidden=!isEmpty;
  practiceEl('#revealWord').hidden=isEmpty||finished;
  practiceEl('#revealWord').textContent=practiceMode==='speech'?'Показать ответ':'Показать перевод';
  practiceEl('#nextWord').hidden=true;
  practiceEl('#restartPractice').hidden=!finished;
  if (practiceCompletion) {
    practiceCompletion.hidden = !finished;
    const nextMode = practiceModes[practiceModes.indexOf(practiceMode) + 1];
    nextPractice.hidden = !finished || !nextMode || (speechModeInDevelopment && nextMode === 'speech');
    cardAssessment.hidden = true;
    cardAssessmentPrompt.hidden = true;
    choiceAnnouncement.textContent = '';
    if (finished) renderPracticeResult();
  }
  practiceEl('#practiceAnswer').hidden=true;
  practiceEl('#practiceTypeForm').hidden=true;
  practiceEl('#practiceOptions').hidden=true;
  if (speechPracticeEnabled) {
    practiceEl('#practiceSpeech').hidden=isEmpty||finished||practiceMode!=='speech';
    practiceEl('#practiceSpeechType').disabled=false;
  }
  practiceEl('#speakWord').hidden=isEmpty||finished||['type','speech'].includes(practiceMode);
  const question=practiceEl('#practiceQuestion');
  question.hidden=isEmpty||finished||practiceMode==='listen';
  const progress=finished?practiceWords.length:practiceIndex;
  practiceEl('#practiceMeter').style.width=(isEmpty?0:100*progress/practiceWords.length)+'%';
  practiceEl('#practiceProgress').textContent=isEmpty?'Сохранённых слов пока нет':finished?'Все слова повторены — '+practiceWords.length+' из '+practiceWords.length:(practiceIndex+1)+' из '+practiceWords.length;
  if (paused) {
    practiceEl('#practiceFlashcard').hidden = true;
    practiceEl('#practiceEmpty').hidden = true;
    practiceEl('#practiceSpeech').hidden = true;
    practiceEl('#revealWord').hidden = true;
    practiceEl('#restartPractice').hidden = true;
    if (practiceCompletion) practiceCompletion.hidden = true;
    return;
  }
  if(isEmpty||finished)return;
  const word=practiceWords[practiceIndex];
  const labels={cards:'Вспомните русский перевод',choice:'Выберите правильный перевод',type:'Напишите слово по-английски',listen:'Прослушайте и выберите перевод',speech:'Скажите слово по-английски'};
  practiceEl('#practicePrompt').textContent=labels[practiceMode];
  question.textContent=['type','speech'].includes(practiceMode)?word.ru:word.en;
  if (practiceMode==='speech') void checkPracticeSpeech();
  if (practiceMode==='type') {
    practiceEl('#practiceTypeForm').hidden=false;
    practiceEl('#practiceInput').value='';
  }
  if (practiceMode==='choice'||practiceMode==='listen') {
    const container=practiceEl('#practiceOptions');container.replaceChildren();container.hidden=false;
    const other=[...new Set(practiceDistractors.filter(w=>normalized(w.ru)!==normalized(word.ru)).map(w=>w.ru))];
    const options=other.slice(Math.max(0,(practiceIndex*3)%Math.max(1,other.length)),Math.max(0,(practiceIndex*3)%Math.max(1,other.length))+3);
    for (const fallback of other)if(options.length<3&&!options.includes(fallback))options.push(fallback);
    options.splice(practiceIndex%(options.length+1),0,word.ru);
    if(options.length===1){const help=document.createElement('p');help.textContent='Для вариантов ответа добавьте ещё несколько слов. Пока можно открыть перевод.';container.append(help);}
    const visualChoiceFeedback = speechPracticeEnabled;
    const correctValue = normalized(word.ru);
    for(const option of options){
      const btn=document.createElement('button');btn.type='button';btn.textContent=option;
      btn.addEventListener('click', () => {
        const correct = normalized(option)===correctValue;
        if (speechPracticeEnabled && (!practiceDialog.open || choiceAdvanceTimer !== null || btn.disabled)) return;
        if (visualChoiceFeedback && !correct && choiceFeedbackTimer !== null) return;
        recordPracticeAnswer(correct);
        if (visualChoiceFeedback) {
          if (!correct) {
            dismissWrongChoice(btn,container);
            choiceAnnouncement.textContent = 'Неверный вариант убран. Попробуйте ещё раз.';
            return;
          }
          choiceAnnouncement.textContent = 'Верно!';
          practiceEl('#practiceAnswer').hidden = true;
          practiceEl('#revealWord').hidden = true;
          practiceEl('#nextWord').hidden = true;
          stopChoiceFeedback();
          for (const answer of container.querySelectorAll('button')) {
            if (answer === btn) answer.dataset.choiceResult = 'correct';
            else if (answer.dataset.choiceResult !== 'removed') {
              answer.dataset.choiceResult = 'fading';
              answer.setAttribute('aria-hidden','true');
            }
            answer.querySelector('.practice-choice-shards')?.remove();
            answer.disabled = true;
          }
          advancePracticeAfterFeedback();
        } else if (correct) {
          showFeedback('Верно! '+word.en+' — '+word.ru,true);
          container.querySelectorAll('button').forEach(b=>b.disabled=true);
        } else {
          showFeedback('Попробуйте ещё раз.');
          return;
        }
      });
      container.append(btn);
    }
  }
}
function advancePracticeAfterFeedback(after) {
  const index = practiceIndex, mode = practiceMode;
  choiceAdvanceTimer = setTimeout(() => {
    choiceAdvanceTimer = null;
    if (!practiceDialog.open || practiceMode!==mode || practiceIndex!==index) return;
    practiceIndex++;
    drawPractice();
    after?.();
  }, 1000);
}
function setPracticeMode(mode) {
  if(!practiceModes.includes(mode)||(mode==='speech'&&mode===practiceMode))return;
  resetPracticeScore();
  practiceMode=mode;practiceIndex=0;drawPractice();
  if(mode==='speech') void verifySpeechPilot();
}
function openPractice(selection = null) {
  practiceScope = wordTab;
  practiceDistractors = practiceCandidates();
  practiceWords = selection ? practiceDistractors.filter(word => selection.has(masteryKey(word))) : practiceDistractors.slice();
  if (!practiceWords.length) {
    openVocabulary();
    return;
  }
  resetPracticeSelection();
  resetPracticeScore();
  practiceIndex=0;practiceMode='cards';drawPractice();
  if(wordsDialog.open)wordsDialog.close();
  if(!practiceDialog.open)practiceDialog.showModal();
}
// Shared by all cabinet entry points. A course can provide its own legacy
// read adapter, but every cabinet uses the same list and refresh behavior.
const isStudentCabinet = Boolean(document.getElementById('cabinet-settings'));
let pendingCabinetWords;
function refreshCabinetWords() {
  if (!isStudentCabinet) return;
  if (!pendingCabinetWords) {
    let timeout;
    const sources = Promise.allSettled([
      Promise.resolve().then(() => window.FluenviaCabinetAssignedWords?.refresh()),
      Promise.resolve().then(() => window.GoStudyPrivateVocabulary?.refresh()),
      Promise.resolve().then(loadMastery),
      Promise.resolve().then(async () => {
        if (document.body.dataset.cloudVocabulary === 'sweden-a2')
          return window.GoStudySwedenCloudWords?.refresh();
        await window.GoStudyWordActions?.cabinetReady?.();
        return window.FinanceLive?.refreshSharedWords?.();
      })
    ]);
    pendingCabinetWords = Promise.race([sources, new Promise(resolve => {
      timeout = setTimeout(resolve, 4500);
    })]).finally(() => { clearTimeout(timeout); pendingCabinetWords = null; });
  }
  return pendingCabinetWords;
}
function afterCabinetWordRefresh(action, control) {
  if (!isStudentCabinet) return action();
  if (control.getAttribute('aria-busy') === 'true') return;
  control.setAttribute('aria-busy','true');
  refreshCabinetWords().finally(() => {
    control.removeAttribute('aria-busy');
    // Do not reopen a practice flow if the learner closed its parent dialog.
    if (control.closest('dialog:not([open])')) return;
    action();
  });
}
if (isStudentCabinet) {
  window.addEventListener('focus',refreshCabinetWords);
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshCabinetWords();});
}

document.querySelector('#openWords').addEventListener('click',event =>
  afterCabinetWordRefresh(openVocabulary,event.currentTarget));

document.querySelector('#practiceCard').addEventListener('click',event =>
  afterCabinetWordRefresh((masteryEnabled || speechPracticeEnabled) ? () => {
    wordTab = 'learning';
    openVocabulary();
  } : () => openPractice(),event.currentTarget));
practiceFromWords.addEventListener('click', event => afterCabinetWordRefresh(() => {
  if (choosingPracticeWords) openPractice(selectedPracticeKeys);
  else if (practiceCandidates().length) choiceDialog.showModal();
},event.currentTarget));
choiceDialog.querySelector('[data-practice-all]').addEventListener('click',event =>
  afterCabinetWordRefresh(() => {
    choiceDialog.close();
    openPractice();
  },event.currentTarget));
choiceDialog.querySelector('[data-practice-select]').addEventListener('click', () => {
  choiceDialog.close();
  if (!practiceCandidates().length) return;
  choosingPracticeWords = true;
  openVocabulary();
  wordsList.scrollTop = 0;
  wordsList.querySelector('input:enabled')?.focus();
});
choiceDialog.querySelector('[data-practice-dismiss]').addEventListener('click', () => choiceDialog.close());
function cancelPracticeSelection() {
  resetPracticeSelection();
  openVocabulary();
  (practiceFromWords.disabled ? wordsDialog.querySelector('.dialog-top button') : practiceFromWords)?.focus();
}
cancelSelection.addEventListener('click', cancelPracticeSelection);
wordsDialog.addEventListener('cancel', event => {
  if (!choosingPracticeWords) return;
  event.preventDefault();
  cancelPracticeSelection();
});
wordsDialog.addEventListener('close', () => {
  if (!wordsDialog.open) resetPracticeSelection();
});
practiceEl('#practiceModes').addEventListener('click',event=>{const mode=event.target.closest('button')?.dataset.mode;if(mode)setPracticeMode(mode);});
if (!usesDictionaryAudio) practiceEl('#speakWord').addEventListener('click',speakPracticeWord);
practiceEl('#practiceInput').addEventListener('input',event=>event.target.removeAttribute('aria-invalid'));
practiceEl('#practiceTypeForm').addEventListener('submit',event=>{
  event.preventDefault();
  if (speechPracticeEnabled && practiceMode==='type') {
    if (!practiceDialog.open || choiceAdvanceTimer !== null || practiceEl('#practiceTypeForm').hidden) return;
    const input = practiceEl('#practiceInput');
    if (!input.value.trim()) return;
    const check = event.currentTarget.querySelector('button');
    practiceEl('#practiceAnswer').hidden = true;
    if (acceptPracticeAnswer(practiceWords[practiceIndex],input.value,false)) {
      stopChoiceFeedback();
      input.removeAttribute('aria-invalid');
      input.readOnly = true;
      check.disabled = true;
      check.dataset.typedResult = 'correct';
      choiceAnnouncement.textContent = 'Верно!';
      practiceEl('#revealWord').hidden = true;
      practiceEl('#nextWord').hidden = true;
      advancePracticeAfterFeedback(() => { if (!practiceEl('#practiceTypeForm').hidden) input.focus({preventScroll:true}); });
    } else {
      input.setAttribute('aria-invalid','true');
      input.focus({preventScroll:true});
      choiceAnnouncement.textContent = 'Неверно. Исправьте ответ и попробуйте ещё раз.';
      if (choiceFeedbackTimer === null && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        check.dataset.typedResult = 'incorrect';
        choiceFeedbackTimer = setTimeout(() => {
          delete check.dataset.typedResult;
          choiceFeedbackTimer = null;
        }, 1080);
      }
    }
    return;
  }
  if (acceptPracticeAnswer(practiceWords[practiceIndex],practiceEl('#practiceInput').value)) {
    if (practiceMode==='speech') {
      speechSolved=true;
      stopPracticeSpeech();
      speechStart().disabled=true;
      speechStatus('');
      practiceEl('#practiceSpeechType').disabled=true;
      practiceEl('#practiceTypeForm').hidden=true;
    }
  } else showFeedback('Попробуйте ещё раз.');
});
if (speechPracticeEnabled) {
  speechStart().addEventListener('click',startPracticeSpeech);
  speechInstall().addEventListener('click',async()=>{
    if (speechModeInDevelopment) return;
    const Ctor=localSpeechConstructor(), version=speechVersion;
    if (!Ctor || typeof Ctor.install!=='function' || practiceMode!=='speech') return;
    speechInstall().disabled=true;
    speechStatus('Загружаем английский языковой пакет…');
    try { await Ctor.install(speechConfig); } catch {}
    speechInstall().disabled=false;
    if (version===speechVersion && practiceMode==='speech') void checkPracticeSpeech();
  });
  practiceEl('#practiceSpeechType').addEventListener('click',()=>{
    if (speechAttempt) {
      stopPracticeSpeech();
      speechStart().disabled=false;
      speechStatus('Распознавание остановлено.');
    }
    practiceEl('#practiceTypeForm').hidden=false;
    const input=practiceEl('#practiceInput');
    input.value='';
    input.focus({preventScroll:false});
  });
  practiceDialog.addEventListener('close', () => { resetSpeechPilot(); stopChoiceAdvance(); stopPracticeSpeech(); });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && speechAttempt) {
      stopPracticeSpeech();
      speechStart().disabled=false;
      speechStatus('Распознавание остановлено. Можно попробовать ещё раз.');
    }
  });
  window.addEventListener('pagehide',stopPracticeSpeech);
}
practiceEl('#revealWord').addEventListener('click',()=>{
  const word=practiceWords[practiceIndex];
  if (!word) return;
  if (practiceMode!=='cards') recordPracticeAnswer(false);
  if (practiceMode==='speech') {
    speechSolved=true;
    stopPracticeSpeech();
    speechStart().disabled=true;
    speechInstall().hidden=true;
    speechStatus('');
    practiceEl('#practiceSpeechType').disabled=true;
    practiceEl('#practiceTypeForm').hidden=true;
  }
  showFeedback(word.en+' — '+word.ru,true);
  if (cardAssessment && practiceMode==='cards') {
    practiceEl('#nextWord').hidden = true;
    cardAssessment.hidden = false;
    cardAssessmentPrompt.hidden = false;
  }
});
practiceEl('#nextWord').addEventListener('click',()=>{
  if (speechPracticeEnabled && (!practiceDialog.open || practiceEl('#nextWord').hidden || !practiceWords[practiceIndex])) return;
  practiceIndex++;
  drawPractice();
});
practiceEl('#restartPractice').addEventListener('click',()=>{resetPracticeScore();practiceIndex=0;drawPractice();});
window.addEventListener('pageshow',()=>{updateVocabularyCount();loadMastery();});
document.addEventListener('gostudy-private-authorized',loadMastery);
document.addEventListener('finance-ready',()=>{
  updateVocabularyCount();
  if(wordsDialog.open)openVocabulary();
  loadMastery();
});
document.addEventListener('finance-word',()=>{updateVocabularyCount();if(wordsDialog.open)openVocabulary();});
document.addEventListener('gostudy-cloud-progress-ready',()=>{updateVocabularyCount();if(wordsDialog.open)openVocabulary();});
document.addEventListener('fluenvia-cabinet-words-updated',()=>{updateVocabularyCount();if(wordsDialog.open)openVocabulary();});
document.addEventListener('gostudy-vocabulary-sync',()=>{updateVocabularyCount();if(wordsDialog.open)openVocabulary();});
document.addEventListener('b1-vocabulary-updated',()=>{updateVocabularyCount();if(wordsDialog.open)openVocabulary();});
window.addEventListener('storage',event => {if(event.key === WORDS_STORAGE_KEY){updateVocabularyCount();if(wordsDialog.open)openVocabulary();}});
updateVocabularyCount();
if (document.getElementById("importFinanceWords")) {
  const importButton = document.querySelector("#importFinanceWords");
  const importStatus = document.querySelector("#financeImportStatus");
  function refreshFinanceVocabulary() {
    updateVocabularyCount();
    const missing = window.FinanceLive?.missingLocalWords() || [];
    importButton.hidden = missing.length === 0;
    if (!missing.length && importButton.disabled) importStatus.textContent = "Старые слова теперь доступны на других устройствах.";
    if (wordsDialog.open) openVocabulary();
  }
  importButton.addEventListener("click", () => {
    const words = window.FinanceLive?.missingLocalWords() || [];
    if (!words.length) return;
    importButton.disabled = true;
    importStatus.textContent = "Переносим слова в ваш аккаунт…";
    for (const word of words) FinanceLive.send("word",word);
    setTimeout(() => {
      importButton.disabled = false;
      if (window.FinanceLive?.missingLocalWords().length) importStatus.textContent = "Часть слов ещё не перенеслась. Можно повторить.";
    },12000);
  });
  document.addEventListener("finance-ready", refreshFinanceVocabulary);
  document.addEventListener("finance-word", refreshFinanceVocabulary);
}
