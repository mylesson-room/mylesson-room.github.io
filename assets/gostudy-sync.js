(() => {
  'use strict';

  const project = 'https://kawfqlohguwvmmplvrny.supabase.co';
  const publicKey = 'sb_publishable_aAZxKwYpLcIXAjCiN5lBSg_qdFxvYwL';
  const authKey = 'gostudy-cloud-session-v1';
  const travelB2Keys = [
    'gostudy-vocabulary-travel-b2-v1',
    'gostudy-travel-disruptions-b2-v1',
    'gostudy-travel-disruptions-b2-homework-v1',
    'gostudy-travel-b2-02-v1',
    'gostudy-travel-b2-02-homework-v1',
    'gostudy-travel-b2-03-v1',
    'gostudy-travel-b2-04-v1',
    'gostudy-travel-b2-04-homework-new-v1',
    'gostudy-travel-b2-profile-v1',
  ];
  const travelA2Keys = [
    "gostudy-travel-a2plus-v1",
    "gostudy-travel-a2plus-profile-v1",
    "gostudy-travel-a2plus-homework-v1",
    "gostudy-travel-a2plus-02-v1",
    "gostudy-travel-a2plus-02-homework-v1",
    "gostudy-travel-a2plus-03-v1",
    "gostudy-travel-a2plus-03-homework-v1",
    "gostudy-travel-a2plus-04-v1",
    "gostudy-travel-a2plus-04-homework-v1",
    "gostudy-positive-thinking-a2-v1",
    "gostudy-positive-thinking-a2-homework-v1"
  ];
  const travelA2Pages = new Set([
    "student-travel-a2.html",
    "travel-weekend-a2.html",
    "travel-a2-homework.html",
    "travel-a2-02.html",
    "travel-a2-02-homework.html",
    "travel-a2-03.html",
    "travel-a2-03-homework.html",
    "travel-a2-04.html",
    "travel-a2-04-homework.html",
    "positive-thinking-a2.html",
    "positive-thinking-a2-homework.html"
  ]);
  const documentPath = document.querySelector('meta[name="fluenvia-document-source"]')?.content || location.pathname;
  const studentRoutes = window.FluenviaStudentRoutes;
  const studentResumeKey = 'fluenvia-student-clean-resume-v1';
  const studentResumePaths = new Set(['/cabinet/','/cabinet/lesson/','/cabinet/homework/']);
  const canonicalLogin = location.pathname === '/login/';
  function studentResume(consume = false) {
    try {
      const path = sessionStorage.getItem(studentResumeKey);
      if (consume || !studentResumePaths.has(path)) sessionStorage.removeItem(studentResumeKey);
      return studentResumePaths.has(path) ? path : null;
    } catch { return null; }
  }
  function loginForStudentRoute() {
    try {
      if (studentResumePaths.has(location.pathname)) sessionStorage.setItem(studentResumeKey,location.pathname);
    } catch {}
    location.replace('/login/');
  }
  const travelA2 = travelA2Pages.has(documentPath.split('/').pop()) ||
    new URLSearchParams(location.search).get('course') === 'travel-a2';
  const financePages = new Set(['student-finance-b1.html','finance-b1.html','finance-b1-homework.html','finance-b1-02.html','finance-b1-02-homework.html','finance-b1-ai-20261118.html','finance-b1-ai-20261118-homework.html']);
  const financeB1 = financePages.has(documentPath.split('/').pop()) ||
    new URLSearchParams(location.search).get('course') === 'finance-b1';
  const financeKeys = ['gostudy-finance-b1-v1','gostudy-finance-b1-profile-v1','gostudy-finance-b1-homework-v1','gostudy-finance-b1-02-v1','gostudy-finance-b1-02-homework-v1','gostudy-finance-b1-ai-20261118-v1','gostudy-finance-b1-ai-20261118-homework-v1'];
  const feedPages = new Set(['student-feed-b2.html','feed-choice-b2.html','feed-b2-02.html','feed-b2-02-homework.html','feed-b2-03.html','feed-b2-03-homework.html','feed-b2-04.html','feed-b2-04-homework.html','korean-wave-b2-20261118.html','feed-b2-holiday-destination.html','feed-b2-beyond-tourist-trail.html']);
  const feedB2 = feedPages.has(documentPath.split('/').pop()) ||
    new URLSearchParams(location.search).get('course') === 'feed-b2';
  const feedKeys = ['gostudy-feed-b2-v1','gostudy-feed-b2-profile-v1','gostudy-feed-b2-02-v1','gostudy-feed-b2-02-homework-v1','gostudy-feed-b2-03-v1','gostudy-feed-b2-03-homework-v1','gostudy-feed-b2-04-v1','gostudy-feed-b2-04-homework-v1','gostudy-feed-b2-korean-wave-20261118-v1','gostudy-feed-b2-holiday-destination-v1','gostudy-feed-b2-beyond-tourist-trail-v1'];
  const salesPages = new Set(['student-first-sales.html','first-sales-c1.html','first-sales-c1-homework.html','first-sales-c1-02.html','first-sales-c1-02-homework.html','first-sales-c1-03.html']);
  const firstSales = salesPages.has(documentPath.split('/').pop()) ||
    new URLSearchParams(location.search).get('course') === 'first-sales';
  const salesKeys = ['gostudy-first-sales-shared-v1','gostudy-first-sales-profile-v1','gostudy-first-sales-c1-v1','gostudy-first-sales-c1-homework-v1','gostudy-first-sales-c1-02-v1','gostudy-first-sales-c1-02-homework-v1','gostudy-first-sales-c1-03-v1'];
  const pharmaPages = new Set(['student-pharma.html','pharma-c1.html','pharma-c1-02.html','pharma-c1-02-homework.html','pharma-c1-03.html','pharma-c1-03-homework.html','pharma-ai-evidence-c1-20261118.html']);
  const pharmaC1 = pharmaPages.has(documentPath.split('/').pop()) ||
    new URLSearchParams(location.search).get('course') === 'pharma-c1';
  const pharmaKeys = ['gostudy-pharma-c1-v1','gostudy-pharma-profile-v1','gostudy-pharma-c1-02-v1','gostudy-pharma-c1-02-homework-v1','gostudy-pharma-c1-03-v1','gostudy-pharma-c1-03-homework-v1','gostudy-pharma-c1-ai-evidence-20261118-v1'];
  const tiktokPages = new Set(['student-tiktok-a2.html', 'tiktok-a2.html', 'tiktok-a2-homework.html']);
  const tiktokA2 = tiktokPages.has(documentPath.split('/').pop()) ||
    new URLSearchParams(location.search).get('course') === 'tiktok-a2';
  const tiktokKeys = ['gostudy-tiktok-a2-v1', 'gostudy-tiktok-a2-homework-v1', 'gostudy-tiktok-a2-words-v1'];
  const currentPage = documentPath.split('/').pop();
  const countryHouse = ['student-country-house.html','country-house-a2.html','country-house-a2-02.html','country-house-a2-03.html','country-house-a2-04.html','country-house-a2-04-homework.html','country-house-travel-a2-05.html','country-house-travel-a2-05-homework.html','country-house-a2-homework.html','country-house-a2-02-homework.html','country-house-a2-03-homework.html'].includes(currentPage);
  const countryHouseKeys = ['gostudy-country-house-a2-03-homework-v1','gostudy-vocabulary-country-house-v1','gostudy-country-house-a2-03-v1','gostudy-country-house-a2-04-v1','gostudy-country-house-a2-04-homework-v1','gostudy-country-house-travel-a2-05-v1','gostudy-country-house-travel-a2-05-homework-v1'];
  const artB1 = ['student-art-b1.html','art-b1-03.html','art-b1-03-homework.html','art-b1-04.html','art-b1-04-homework.html','art-b1-05.html','art-b1-05-homework.html','art-b1-06.html','art-b1-06-homework.html','art-b1-07.html'].includes(currentPage) || document.querySelector('meta[name=gostudy-course]')?.content === 'art-b1';
  const artB1Keys = ['gostudy-vocabulary-art-b1-v1','gostudy-art-b1-03-v1','gostudy-art-b1-03-homework-v1','gostudy-art-b1-04-v1','gostudy-art-b1-04-homework-v1','gostudy-art-b1-05-v1','gostudy-art-b1-05-homework-v1','gostudy-art-b1-07-v1','gostudy-art-b1-06-v1','gostudy-art-b1-06-homework-v1'];
  const travelB2Cabinet = currentPage === 'student-travel-b2.html';
  const businessAI = ['business-ai-b2c1-02.html','business-ai-b2c1-03.html','business-ai-b2c1-03-homework.html','student-business-ai.html'].includes(documentPath.split('/').pop());
  const businessAIKeys = ['gostudy-vocabulary-business-ai-v1','gostudy-business-ai-b2c1-02-v1','gostudy-business-ai-b2c1-03-v1','gostudy-business-ai-b2c1-03-homework-v1','gostudy-business-ai-b2c1-03-v2','gostudy-business-ai-b2c1-03-homework-v2','gostudy-business-ai-b2c1-03-v3','gostudy-business-ai-b2c1-03-homework-v3'];
  const sportsB2Pages = ['student-sports-b2.html','barcelona-appeal-b2-04.html','barcelona-appeal-b2-04-homework.html'].includes(currentPage) || document.querySelector('meta[name=gostudy-course]')?.content === 'sports-b2';
  const sportsB2Keys = ['gostudy-vocabulary-sports-b2-v1','gostudy-sports-b2-football-academies-04-v1','gostudy-sports-b2-football-academies-04-homework-v1'];
  const generalB2Pages = ['student-general-english-b2.html','general-english-b2-01.html','general-english-b2-02.html','general-english-b2-02-homework.html'].includes(currentPage);
  const generalB2Keys = ['gostudy-vocabulary-general-english-b2-v1','gostudy-general-english-b2-01-v1','gostudy-general-english-b2-01-v2','gostudy-general-english-b2-02-v1','gostudy-general-english-b2-02-homework-v1'];
  const generalB1Course = 'general-english-b1';
  const generalB1Cabinet = currentPage === 'student-general-english-b1.html';
  const generalB1 = generalB1Cabinet || document.querySelector('meta[name=gostudy-course]')?.content === generalB1Course;
  const generalB1Keys = ['gostudy-vocabulary-general-english-b1-v1','gostudy-general-english-b1-01-v1','gostudy-general-english-b1-01-homework-v1'];
  const storiesCourse = 'general-english-b1-stories';
  const storiesCabinet = currentPage === 'student-general-english-b1-stories.html';
  const storiesKeys = ['gostudy-vocabulary-general-english-b1-stories-v1','gostudy-general-english-b1-stories-01-v1','gostudy-general-english-b1-stories-01-homework-v1'];
  const storiesLesson = currentPage === 'general-english-b1-stories-01.html' || currentPage === 'general-english-b1-stories-01-homework.html';
  const keys = new Set(sportsB2Pages ? sportsB2Keys : generalB2Pages ? generalB2Keys : storiesCabinet || storiesLesson ? storiesKeys : generalB1 ? generalB1Keys : tiktokA2 ? tiktokKeys : pharmaC1 ? pharmaKeys : firstSales ? salesKeys : feedB2 ? feedKeys : financeB1 ? financeKeys : travelA2 ? travelA2Keys : businessAI ? businessAIKeys : countryHouse ? countryHouseKeys : artB1 ? artB1Keys : travelB2Keys);
  const courseName = tiktokA2 ? 'TikTok A2' : pharmaC1 ? 'Pharma C1' : firstSales ? 'First Sales C1' : feedB2 ? 'Feed B2' : financeB1 ? 'Finance B1' : travelA2 ? 'Travel A2+' : 'Travel B2';
  const accountPage = 'gostudy-account.html' + (tiktokA2 ? '?course=tiktok-a2' : pharmaC1 ? '?course=pharma-c1' : firstSales ? '?course=first-sales' : feedB2 ? '?course=feed-b2' : financeB1 ? '?course=finance-b1' : travelA2 ? '?course=travel-a2' : '');
  const cabinetPage = tiktokA2 ? 'student-tiktok-a2.html' : pharmaC1 ? 'student-pharma.html' : firstSales ? 'student-first-sales.html' : feedB2 ? 'student-feed-b2.html' : financeB1 ? 'student-finance-b1.html' : travelA2 ? 'student-travel-a2.html' : 'student-travel-b2.html';
  const table = '/rest/v1/gostudy_progress';
  const classroomCatalog = {sports_b2:{name:'Sport & Travel · B2',lessons:[{number:4,title:"Inside the World's Football Academies",lesson:'barcelona-appeal-b2-04.html',lessonKey:'gostudy-sports-b2-football-academies-04-v1',homework:'barcelona-appeal-b2-04-homework.html',homeworkKey:'gostudy-sports-b2-football-academies-04-homework-v1'}]},art_b1:{name:'Art & Mosaics · B1',lessons:[{title:'Small pieces, big ideas',lesson:'art-mosaics-b1.html',lessonKey:'gostudy-art-b1-v1',homework:'art-b1-homework.html'},{title:'Every picture has a story',lesson:'art-b1-02.html',lessonKey:'gostudy-art-b1-02-v1',homework:'art-b1-02-homework.html'},{title:'The Gallery Makeover',lesson:'art-b1-03.html',lessonKey:'gostudy-art-b1-03-v1',homework:'art-b1-03-homework.html',homeworkKey:'gostudy-art-b1-03-homework-v1'},{number:4,title:'The Story Behind the Mosaic',lesson:'art-b1-04.html',lessonKey:'gostudy-art-b1-04-v1',homework:'art-b1-04-homework.html',homeworkKey:'gostudy-art-b1-04-homework-v1'},{number:5,title:'Can We Save the Past?',lesson:'art-b1-05.html',lessonKey:'gostudy-art-b1-05-v1',homework:'art-b1-05-homework.html',homeworkKey:'gostudy-art-b1-05-homework-v1'},{number:6,title:'Which Mural Belongs Here?',lesson:'art-b1-06.html',lessonKey:'gostudy-art-b1-06-v1',homework:'art-b1-06-homework.html',homeworkKey:'gostudy-art-b1-06-homework-v1'},{number:7,title:'Up Close, From Far Away',lesson:'art-b1-07.html',lessonKey:'gostudy-art-b1-07-v1',homework:'art-b1-06-homework.html',homeworkKey:'gostudy-art-b1-06-homework-v1'}]},general_english_b1_stories:{name:"General English B1 · Real Life, Real Stories",lessons:[{title:"Would You Live Here? · Travel & Life",lesson:"general-english-b1-stories-01.html",lessonKey:"gostudy-general-english-b1-stories-01-v1",homework:"general-english-b1-stories-01-homework-02.html",homeworkKey:"gostudy-zhanna-b1-neighbourhood-trial-02-v1"}]},general_english_b1:{name:"General English B1",lessons:[{title:"When are you free?",lesson:"general-english-b1-01.html",lessonKey:"gostudy-general-english-b1-01-v1"}]},business_ai:{name:"Business AI · B2–C1",lessons:[{title:"AI at Work",lesson:"business-ai-b2c1.html",lessonKey:"gostudy-business-ai-b2c1-v1"},{title:"From AI Pilot to Rollout",lesson:"business-ai-b2c1-02.html",lessonKey:"gostudy-business-ai-b2c1-02-v1",homework:"business-ai-b2c1-homework.html"},{title:"The Price of a Bad Decision: AI and Business Choices",lesson:"business-ai-b2c1-03.html",lessonKey:"gostudy-business-ai-b2c1-03-v3",homework:"business-ai-b2c1-03-homework.html",homeworkKey:"gostudy-business-ai-b2c1-03-homework-v3"}]},country_house:{"name":"Country House · A2","lessons":[{"title":"A rainy weekend at the country house","lesson":"country-house-a2.html","lessonKey":"gostudy-country-house-lesson-a2-v1","homework":"country-house-a2-homework.html"},{"title":"A visit to the village shop","lesson":"country-house-a2-02.html","lessonKey":"gostudy-country-house-lesson-02-a2-v1","homework":"country-house-a2-02-homework.html"},{"title":"Before the Rain Comes","lesson":"country-house-a2-03.html?v=workbook-1&view=glass&words=11&live=1","lessonKey":"gostudy-country-house-a2-03-v1","homework":"country-house-a2-03-homework.html?v=1","homeworkKey":"gostudy-country-house-a2-03-homework-v1"},{title:"A Sunday Picnic Plan",lesson:"country-house-a2-04.html",lessonKey:"gostudy-country-house-a2-04-v1",homework:"country-house-a2-04-homework.html",homeworkKey:"gostudy-country-house-a2-04-homework-v1"},{title:"The Little Joys of Travelling",lesson:"country-house-travel-a2-05.html",lessonKey:"gostudy-country-house-travel-a2-05-v1",homework:"country-house-travel-a2-05-homework-02.html",homeworkKey:"gostudy-irina-a2-travel-postcard-02-v1"},{number:6,title:"A Hotel Stay That Goes Wrong",lesson:"irina-hotel-a2-06.html",lessonKey:"gostudy-irina-hotel-a2-06-v1",homework:"country-house-travel-a2-05-homework-02.html",homeworkKey:"gostudy-irina-a2-travel-postcard-02-v1",homeworkTitle:"One Train, Two Stops"}]},travel_b2:{"name":"Travel B2","lessons":[{"title":"When the trip goes off plan","lesson":"travel-disruptions-b2.html","lessonKey":"gostudy-travel-disruptions-b2-v1","homework":"travel-homework-b2.html"},{"title":"The case of the missing suitcase","lesson":"travel-b2-02.html","lessonKey":"gostudy-travel-b2-02-v1","homework":"travel-b2-02-homework.html"},{"title":"A Room That Wasn’t There","lesson":"travel-b2-03.html","lessonKey":"gostudy-travel-b2-03-v1"},{"title":"The Last Connection","lesson":"travel-b2-04.html?view=glass&header=1&style=2&words=3&live=1","lessonKey":"gostudy-travel-b2-04-v1","homework":"travel-b2-04-practice.html","homeworkKey":"gostudy-travel-b2-04-homework-new-v1"}]},tiktok_a2: {"name": "TikTok A2", "lessons": [{"title": "One More Video?", "lesson": "tiktok-a2.html", "homework": "tiktok-a2-homework.html", "lessonKey": "gostudy-tiktok-a2-v1", "homeworkKey": "gostudy-tiktok-a2-homework-v1"}]},"travel_a2":{"name":"Travel A2+","lessons":[{"title":"A weekend away","lesson":"travel-weekend-a2.html","homework":"travel-a2-homework.html","lessonKey":"gostudy-travel-a2plus-v1","homeworkKey":"gostudy-travel-a2plus-homework-v1"},{"title":"A day out in York","lesson":"travel-a2-02.html","homework":"travel-a2-02-homework.html","lessonKey":"gostudy-travel-a2plus-02-v1","homeworkKey":"gostudy-travel-a2plus-02-homework-v1"},{"title":"A day by the sea","lesson":"travel-a2-03.html","homework":"travel-a2-03-homework.html","lessonKey":"gostudy-travel-a2plus-03-v1","homeworkKey":"gostudy-travel-a2plus-03-homework-v1"},{"title":"Positive Thinking","lesson":"positive-thinking-a2.html","homework":"positive-thinking-a2-homework.html","lessonKey":"gostudy-positive-thinking-a2-v1","homeworkKey":"gostudy-positive-thinking-a2-homework-v1"}]},"finance_b1":{"name":"Finance B1","lessons":[{"title":"Money moves","lesson":"finance-b1.html","homework":"finance-b1-homework.html","lessonKey":"gostudy-finance-b1-v1","homeworkKey":"gostudy-finance-b1-homework-v1"},{"title":"Where did my money go?","lesson":"finance-b1-02.html","homework":"finance-b1-02-homework.html","lessonKey":"gostudy-finance-b1-02-v1","homeworkKey":"gostudy-finance-b1-02-homework-v1"},{"title":"AI & Your Money: Who Can We Trust?","lesson":"finance-b1-ai-20261118.html","lessonKey":"gostudy-finance-b1-ai-20261118-v1","homework":"finance-b1-ai-20261118-homework-02.html","homeworkKey":"gostudy-dmitry-finance-b1-card-checks-02-v1"},{"title":"The Payment That Changed Without Changing","lesson":"finance-b1-exchange-rate.html","lessonKey":"gostudy-finance-b1-exchange-rate-v1","homework":"finance-b1-ai-20261118-homework-02.html","homeworkKey":"gostudy-dmitry-finance-b1-card-checks-02-v1","homeworkTitle":"Two Alerts, One Real Risk"}]},"feed_b2":{"name":"Feed B2","lessons":[{"title":"Your feed, your choice?","lesson":"feed-choice-b2.html","homework":"feed-choice-b2.html#homework","lessonKey":"gostudy-feed-b2-v1","homeworkKey":"gostudy-feed-b2-v1"},{"title":"Before you share","lesson":"feed-b2-02.html","homework":"feed-b2-02-homework.html","lessonKey":"gostudy-feed-b2-02-v1","homeworkKey":"gostudy-feed-b2-02-homework-v1"},{"title":"Who’s selling what?","lesson":"feed-b2-03.html","homework":"feed-b2-03-homework.html","lessonKey":"gostudy-feed-b2-03-v1","homeworkKey":"gostudy-feed-b2-03-homework-v1"},{"title":"A real photo, a false story","lesson":"feed-b2-04.html","homework":"feed-b2-04-homework.html","lessonKey":"gostudy-feed-b2-04-v1","homeworkKey":"gostudy-feed-b2-04-homework-v1"},{"title":"Korean Wave: Who Influences Whom?","lesson":"korean-wave-b2-20261118.html","lessonKey":"gostudy-feed-b2-korean-wave-20261118-v1"},{"title":"Could a Favourite Holiday Destination Become Home?","lesson":"feed-b2-holiday-destination.html","lessonKey":"gostudy-feed-b2-holiday-destination-v1"},{"title":"Beyond the Tourist Trail","lesson":"feed-b2-beyond-tourist-trail.html","lessonKey":"gostudy-feed-b2-beyond-tourist-trail-v1"}]},"first_sales":{"name":"First Sales C1","lessons":[{"title":"Your First Sales Interview","lesson":"first-sales-c1.html","homework":"first-sales-c1-homework.html","lessonKey":"gostudy-first-sales-c1-v1","homeworkKey":"gostudy-first-sales-c1-homework-v1"},{"title":"Your First Discovery Call","lesson":"first-sales-c1-02.html","homework":"first-sales-c1-02-homework.html","lessonKey":"gostudy-first-sales-c1-02-v1","homeworkKey":"gostudy-first-sales-c1-02-homework-v1"},{"title":"From Discovery to Value: The Follow-Up That Wins Trust","lesson":"first-sales-c1-03.html","lessonKey":"gostudy-first-sales-c1-03-v1"}]},"pharma_c1":{"name":"Pharma C1","lessons":[{"title":"Pharma marketing: beyond the launch","lesson":"pharma-c1.html","homework":"pharma-c1.html#homework","lessonKey":"gostudy-pharma-c1-v1","homeworkKey":"gostudy-pharma-c1-v1"},{"title":"From feedback to strategy","lesson":"pharma-c1-02.html","homework":"pharma-c1-02-homework.html","lessonKey":"gostudy-pharma-c1-02-v1","homeworkKey":"gostudy-pharma-c1-02-homework-v1"},{"title":"Can AI Help Doctors Spot Cancer?","lesson":"pharma-c1-03.html","homework":"pharma-c1-03-homework.html","lessonKey":"gostudy-pharma-c1-03-v1","homeworkKey":"gostudy-pharma-c1-03-homework-v1"},{"title":"Can AI Really Invent New Medicines?","lesson":"pharma-ai-evidence-c1-20261118.html","lessonKey":"gostudy-pharma-c1-ai-evidence-20261118-v1"}]}};
  // A cabinet is always scoped to the signed-in learner, never a lesson preview.
  const classroomStudent = document.querySelector('#cabinet-settings') ? null : new URLSearchParams(location.search).get('classStudent');
  const previewRecords = classroomStudent === null ? null : new Map();
  const classroomPages = new Map(Object.entries(classroomCatalog).flatMap(([course, spec]) =>
    spec.lessons.flatMap(lesson => [[lesson.lesson.split('?')[0], {course, key:lesson.lessonKey}], ...(lesson.homework && lesson.homeworkKey ? [[lesson.homework.split(/[?#]/)[0], {course, key:lesson.homeworkKey}]] : [])])));
  const travelPlanLesson = {title:'A Change of Plan',lesson:'travel-a2-change-of-plan.html',homework:'travel-a2-change-of-plan-homework.html',homeworkTitle:'A Rainy Sunday'};
  async function assignedTravelPlanStudents(access, memberFilter) {
    const query = new URLSearchParams({
      select:'student_id,lesson_path',
      course:'eq.travel-a2',
      lesson_path:'eq.'+travelPlanLesson.lesson,
      ...memberFilter,
    });
    const response = await request('/rest/v1/gostudy_classroom_rooms?'+query, {}, access);
    return new Set(response.ok && Array.isArray(response.data)
      ? response.data.filter(row => row.lesson_path === travelPlanLesson.lesson).map(row => row.student_id)
      : []);
  }
  async function mountAssignedTravelPlan() {
    const link = document.querySelector('.lesson-card-link');
    if (!link || !session) {
      window.FluenviaCabinetReadiness?.unavailable(!session);
      return;
    }
    const student = session.user.id;
    const openClass = link.querySelector('.michael-enter');
    const label = openClass?.lastChild;
    const defaultLabel = label?.nodeType === 3 ? label.textContent : null;
    const setLabel = value => { if (defaultLabel !== null) label.textContent = value; };
    let unavailable = false;
    const guard = event => {
      event.preventDefault();
      if (unavailable) location.reload();
    };
    link.addEventListener('click', guard);
    link.addEventListener('auxclick', guard);
    link.setAttribute('aria-busy','true');
    setLabel('Проверяем урок…');
    try {
      const access = await token();
      // Confirm membership through the existing room before reading the cabinet assignment.
      const query = new URLSearchParams({
        select:'student_id,lesson_path',course:'eq.travel-a2',
        lesson_path:'eq.'+travelPlanLesson.lesson,student_id:'eq.'+student
      });
      const roomResponse = await request('/rest/v1/gostudy_classroom_rooms?'+query,{},access);
      const readAssignment = path=>request(path,{},access);
      const authorized = roomResponse.ok && Array.isArray(roomResponse.data) &&
        roomResponse.data.some(row=>row.student_id===student);
      const current = authorized
        ? await window.FluenviaAssignmentReader.readCurrent(readAssignment,student,'travel-a2')
        : null;
      const central = window.FluenviaAssignmentReader.fixedPatch(current);
      if (central) {
        if (session?.user?.id!==student) throw Error('Сессия изменилась.');
        window.FluenviaAssignmentView.apply(central);
        document.body.dataset.assignmentSource='cabinet_assignment';
        window.FluenviaCleanLessonRoute?.confirmCabinet(student,central.lesson,()=>session?.user?.id);
        setLabel(defaultLabel);
        link.removeEventListener('click', guard);
        link.removeEventListener('auxclick', guard);
        window.FluenviaCabinetReadiness?.ready();
        return;
      }
      let assigned = false;
      let verifiedAssignment;
      try {
        verifiedAssignment = await window.FluenviaAssignmentReader.read(readAssignment,student,'travel-a2');
        assigned = verifiedAssignment?.lesson_path === travelPlanLesson.lesson;
      } catch { /* Use the same authorized room lookup as the teacher view. */ }
      if (!assigned) {
        const response = roomResponse;
        if (response.ok && Array.isArray(response.data)) {
          assigned = response.data.some(row=>row.student_id===student && row.lesson_path===travelPlanLesson.lesson);
        } else {
          throw Error('Не удалось проверить назначение');
        }
      }
      if (verifiedAssignment === undefined && !assigned) throw Error('Не удалось проверить назначение');
      if (assigned) {
        const patch = {lesson:travelPlanLesson.lesson,title:travelPlanLesson.title,
          ariaLabel:'Открыть урок '+travelPlanLesson.title};
        if (document.querySelector('#assignment.homework--unavailable')) Object.assign(patch,{
          homework:travelPlanLesson.homework,homeworkTitle:travelPlanLesson.homeworkTitle,duration:'15 минут'
        });
        window.FluenviaAssignmentView.apply(patch);
      }
      // Don't infer a new permanent route from the fallback room lookup.
      const verifiedPath=verifiedAssignment?.lesson_path ||
        (verifiedAssignment===null && !assigned ? window.FluenviaAssignmentView.read().lesson : null);
      if(verifiedPath && window.FluenviaAssignmentView.read().lesson===verifiedPath && session?.user?.id===student){
        window.FluenviaCleanLessonRoute?.confirmCabinet(student,verifiedPath,()=>session?.user?.id);
      }
      setLabel(defaultLabel);
      link.removeEventListener('click', guard);
      link.removeEventListener('auxclick', guard);
      window.FluenviaCabinetReadiness?.ready();
    } catch {
      // A failed lookup must not silently send the student to the wrong room.
      unavailable = true;
      link.setAttribute('aria-label','Не удалось проверить урок. Повторить загрузку');
      setLabel('Повторить загрузку');
      window.FluenviaCabinetReadiness?.unavailable();
    } finally {
      link.removeAttribute('aria-busy');
    }
  }
  function classroomLink(path, student) {
    const url = new URL(path, location.href);
    url.searchParams.set('classStudent', student);
    return url.pathname.split('/').pop() + url.search + url.hash;
  }
  const json = (value, fallback = null) => {
    try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
  };
  const teacherSessionKey = 'gostudy-teacher-session-v1';
  const teacherPage = currentPage === 'gostudy-teacher.html';
  const teacherContext = teacherPage || classroomStudent !== null;
  const studentSessionKey = 'gostudy-student-session-v1';
  const studentLogoutMarker = 'fluenvia-student-signed-out-v1';
  const unifiedLoginPage = currentPage === 'login.html';
  const studentLogoutEntry = unifiedLoginPage && new URLSearchParams(location.search).get('entry') === 'student-signout';
  let rememberedKey = teacherContext ? teacherSessionKey : studentSessionKey;
  function savedSession(key = rememberedKey) {
    try {
      const value = json(localStorage.getItem(key));
      return value?.user?.id && value.access_token && value.refresh_token ? value : null;
    } catch { return null; }
  }
  function readSession() {
    // A student who deliberately signed out should see the real login form,
    // not be routed into a separately remembered teacher account.
    if (studentLogoutEntry) return null;
    let tabSession = null;
    try {
      const value = json(sessionStorage.getItem(authKey));
      tabSession = value?.user?.id && value.access_token ? value : null;
    } catch { /* A blocked tab store must not hide a valid remembered session. */ }
    try {
      if (unifiedLoginPage) {
        const teacher = savedSession(teacherSessionKey);
        const student = savedSession(studentSessionKey);
        if (studentRoutes?.phase === 'bootstrap') {
          return tabSession?.user?.id !== teacher?.user?.id ? (tabSession || student) : student;
        }
        if (tabSession) {
          if (teacher?.user.id === tabSession.user.id) rememberedKey = teacherSessionKey;
          return tabSession;
        }
        if (teacher && (!student || teacher.expires_at >= student.expires_at)) {
          rememberedKey = teacherSessionKey;
          return teacher;
        }
        return student;
      }
      return (teacherContext ? savedSession() : null) || tabSession || savedSession();
    } catch { return null; }
  }
  // Tab storage can be blocked independently of remembered storage.
  // Keep the authenticated in-memory session usable in that case.
  function storeTabSession(value) {
    try {
      if (value) {
        sessionStorage.setItem(authKey, JSON.stringify(value));
        sessionStorage.removeItem(studentLogoutMarker);
      }
      else sessionStorage.removeItem(authKey);
    } catch { /* Remembered storage remains the cross-page fallback. */ }
  }
  let session = readSession();
  window.addEventListener('storage', event => {
    if (event.key !== rememberedKey || event.newValue !== null || !event.oldValue) return;
    if (json(event.oldValue)?.user?.id !== session?.user?.id) return;
    storeTabSession(null);
    session = null;
    if (currentPage.startsWith('student-') && !teacherContext) navigateFromStudentSignOut();
    else location.reload();
  });
  function navigateFromStudentSignOut() {
    studentResume(true);
    try { sessionStorage.setItem(studentLogoutMarker, '1'); } catch { /* The current redirect still works. */ }
    location.replace(studentRoutes ? '/login/?entry=student-signout' : 'login.html?entry=student-signout');
  }
  function signOutStudent() {
    if (!session || teacherContext) return;
    const studentId = session.user.id;
    clearTimeout(timer);
    session = null;
    storeTabSession(null);
    try {
      if (savedSession(studentSessionKey)?.user.id === studentId) localStorage.removeItem(studentSessionKey);
    } catch { /* A blocked store has no usable remembered session. */ }
    navigateFromStudentSignOut();
  }
  if (currentPage.startsWith('student-') && !teacherContext) {
    window.GoStudyStudentSession = {signOut: signOutStudent};
  }
  let queue = Promise.resolve();
  let timer;
  const conflicts = new Set();

  function recordKey(key) {
    return 'gostudy-cloud:' + session.user.id + ':' + key;
  }
  function readRecord(key) {
    return json(localStorage.getItem(recordKey(key)), {revision: 0, value: null, dirty: false});
  }
  function writeRecord(key, record) {
    localStorage.setItem(recordKey(key), JSON.stringify(record));
  }
  function notify(message) {
    document.querySelectorAll('[data-cloud-status]').forEach(element => {
      element.textContent = message;
    });
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => synchronize({reload: true}).catch(report), 250);
  }
  function report(error) {
    notify(error.message || 'Не удалось связаться с Supabase. Изменения сохранены в этом браузере.');
  }

  window.GoStudyStorage = {
    getItem(key) {
      if (previewRecords && keys.has(key)) return previewRecords.get(key) ?? null;
      return session && keys.has(key) ? readRecord(key).value : localStorage.getItem(key);
    },
    setItem(key, value) {
      if (previewRecords && keys.has(key)) {
        previewRecords.set(key, String(value));
        return;
      }
      if (!session || !keys.has(key)) {
        localStorage.setItem(key, value);
        return;
      }
      const previous = readRecord(key);
      const encoded = String(value);
      if (previous.value === encoded) return;
      writeRecord(key, {...previous, value: encoded, dirty: true});
      schedule();
    },
  };

  async function request(path, options = {}, accessToken = '') {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), options.timeoutMs === 25000 ? 25000 : 12000) : null;
    try {
      const response = await fetch(project + path, {
        method: options.method || 'GET',
        ...(controller ? {signal: controller.signal} : {}),
        headers: {
          apikey: publicKey,
          ...(accessToken ? {Authorization: 'Bearer ' + accessToken} : {}),
          ...(options.body ? {'Content-Type': 'application/json'} : {}),
          ...(options.headers || {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
      if (typeof options.onResponse === 'function') return await options.onResponse(response);
      const data = response.status === 204 ? null : await response.json().catch(() => null);
      return {ok: response.ok, status: response.status, data};
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }
  // Only the two read-only entry requests opt into this retry. Do not retry sign-in,
  // token rotation or writes: a response may have been lost after the server acted.
  async function readEntry(path, options, accessToken, message) {
    const entryUser = session?.user?.id;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (!entryUser || session?.user?.id !== entryUser) throw new Error('Войдите снова.');
      try {
        const result = await request(path, {...options, timeoutMs: attempt ? 25000 : 12000}, accessToken);
        if (session?.user?.id !== entryUser) throw new Error('Войдите снова.');
        const interrupted = (result.ok && result.data === null) || [502,503,504].includes(result.status);
        if (!interrupted || attempt) {
          if (interrupted) throw new Error(message);
          return result;
        }
      } catch (error) {
        const transient = error?.name === 'AbortError' || error?.name === 'TimeoutError' || error instanceof TypeError;
        if (!transient) throw error;
        if (attempt) throw new Error(message);
      }
      await new Promise(resolve => setTimeout(resolve, 350));
    }
    throw new Error(message);
  }
  function saveSession(data, persist = false) {
    session = {...data, expires_at: Date.now() + data.expires_in * 1000};
    storeTabSession(session);
    if (persist) localStorage.setItem(rememberedKey, JSON.stringify(session));
  }
  let refreshInFlight;
  async function token() {
    if (!session) throw new Error('Войдите в аккаунт GoStudy.');
    const latestSaved = savedSession();
    if (latestSaved?.user.id === session.user.id && latestSaved.expires_at > session.expires_at) session = latestSaved;
    if (session.expires_at > Date.now() + 30000) return session.access_token;
    const refreshUserId = session.user.id;
    const refresh = async () => {
      // Supabase refresh rotation supports the parent of the current token
      // after a lost response. Retry only a transient failure, under the same
      // single-flight/lock, after checking whether another tab already refreshed.
      const revokedCodes = new Set(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','invalid_grant']);
      const unavailable = () => new Error('Не удалось обновить вход. Попробуйте ещё раз — вход сохранён.');
      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (session?.user?.id !== refreshUserId) throw new Error('Войдите снова.');
        const remembered = savedSession();
        if (remembered?.user.id === refreshUserId && remembered.expires_at > Date.now() + 30000) {
          session = remembered;
          return session.access_token;
        }
        let response;
        try {
          response = await request('/auth/v1/token?grant_type=refresh_token', {
            method: 'POST', timeoutMs: attempt ? 25000 : 12000,
            body: {refresh_token: remembered?.user.id === refreshUserId ? remembered.refresh_token : session.refresh_token},
          });
        } catch (error) {
          if (!(error?.name === 'AbortError' || error?.name === 'TimeoutError' || error instanceof TypeError)) throw error;
        }
        if (session?.user?.id !== refreshUserId) throw new Error('Войдите снова.');
        if (response?.ok && response.data?.user?.id === refreshUserId && response.data?.access_token &&
            response.data?.refresh_token && Number.isFinite(response.data?.expires_in) && response.data.expires_in > 0) {
          saveSession(response.data, remembered?.user.id === refreshUserId);
          return session.access_token;
        }
        if (response && !response.ok && [400,401,403].includes(response.status) &&
            revokedCodes.has(response.data?.code || response.data?.error_code || response.data?.error)) {
          // A different tab may have refreshed during this request.
          const latest = savedSession();
          if (latest?.user.id === refreshUserId && latest.expires_at > Date.now() + 30000) {
            session = latest;
            return session.access_token;
          }
          if (latest?.user.id === refreshUserId) localStorage.removeItem(rememberedKey);
          storeTabSession(null);
          session = null;
          if (teacherPage) location.reload();
          throw new Error('Срок входа истёк. Войдите снова.');
        }
        const transient = !response || [408,500,502,503,504].includes(response.status) ||
          (response.ok && !response.data?.access_token);
        if (!transient || attempt) throw unavailable();
        await new Promise(resolve => setTimeout(resolve, 350));
      }
      throw unavailable();
    };
    refreshInFlight ??= (navigator.locks
      ? navigator.locks.request(rememberedKey,refresh)
      : refresh()).finally(() => { refreshInFlight = null; });
    return refreshInFlight;
  }

  // This transport facade is not a permission check: the chat function
  // authenticates the token and enrollment independently on every request.
  if (currentPage.startsWith('student-') && !teacherPage && !classroomStudent) {
    window.FluenviaStudentChatAuth = {token, request, supportsResponseStream:true, userId: () => session?.user?.id || null};
    document.dispatchEvent(new Event('fluenvia-chat-auth-ready'));
  }
  // Static cabinet assignment data is independent of the live room path.
  async function refreshCentralCabinet(course,studentId,early=false) {
    if(!course||!studentId||!session||!window.FluenviaAssignmentReader)return;
    try{
      const accepted=await window.FluenviaAssignmentReader.refreshFixed(async path=>early || studentRoutes?.phase==='cabinet'
        ? readEntry(path,{},await token(),'Не удалось загрузить назначение. Повторите загрузку.')
        : request(path,{},await token()),studentId,course);
      if(accepted && session?.user?.id===studentId && !teacherPage && !classroomStudent){
        window.FluenviaCleanLessonRoute?.confirmCabinet(studentId,window.FluenviaAssignmentView.read().lesson,()=>session?.user?.id);
      }
      if (session?.user?.id===studentId && (!early || accepted)) {
        // The room is already confirmed; the fixed assignment was read through RLS.
        // Only the cabinet may become visible before optional history catches up.
        if(early) document.body.classList.add('classroom-authorized');
        window.FluenviaCabinetReadiness?.ready();
      }
      return !!accepted;
    }
    catch(error){
      window.FluenviaCabinetReadiness?.unavailable();
      console.warn('Cabinet assignment read:',error.message);
      return false;
    }
  }
  const centralCourse=document.body?.dataset.centralAssignmentCourse;
  if(centralCourse&&document.body.hasAttribute('data-finance-live')){
    if (!session) window.FluenviaCabinetReadiness?.unavailable(true);
    let authorizedStudent=null;
    let assignmentInFlight=null;
    const resolveRoomAssignment=event=>{
      const room=event.detail;
      if(!room?.student_id||room.student_id!==session?.user?.id)return;
      authorizedStudent=room.student_id;
      const early=event.type==='finance-room-authorized';
      if(assignmentInFlight){
        // If the early attempt could not obtain a fixed assignment, preserve
        // the existing finance-ready fallback once history has caught up.
        if(!early) assignmentInFlight.then(accepted=>{if(!accepted)resolveRoomAssignment(event);});
        return;
      }
      assignmentInFlight=refreshCentralCabinet(centralCourse,authorizedStudent,early).finally(()=>{assignmentInFlight=null;});
    };
    // Cabinet access and canonical lesson/homework assignment both rely on
    // the verified room and assignment, not the optional words/chat replay.
    document.addEventListener('finance-room-authorized',resolveRoomAssignment);
    document.addEventListener('finance-ready',resolveRoomAssignment);
    window.addEventListener('pageshow',event=>{if(event.persisted&&authorizedStudent)refreshCentralCabinet(centralCourse,authorizedStudent);});
    window.addEventListener('focus',()=>{if(authorizedStudent)refreshCentralCabinet(centralCourse,authorizedStudent);});
    // An open cabinet for these courses reflects teacher assignment without reload.
    if (['country-house','pharma-c1','general-english-b1-stories'].includes(centralCourse)) {
      let polling=false;
      setInterval(async()=>{
        if(!authorizedStudent||document.hidden||polling)return;
        polling=true;
        try{await refreshCentralCabinet(centralCourse,authorizedStudent);}
        finally{polling=false;}
      }, 4000);
    }
  }
  if (document.body?.hasAttribute('data-finance-live')) {
    window.GoStudyFinanceAuth = {token, request, supportsResponseStream:true, userId: () => session?.user?.id, getUser: () => session?.user, classroomStudent};
    if (!document.body.hasAttribute("data-preserve-workbook-progress")) {
      // Finance/live cabinets previously depended on the login page's legacy
      // progress prefetch. Recover those reads after the existing verified
      // room event, without changing assignment readiness or writing progress.
      if (currentPage.startsWith('student-') && document.querySelector('#cabinet-settings') && !teacherContext && classroomStudent === null) {
        let authorizedStudent = null, hydrated = false, pending = null;
        const hydrate = () => {
          if (!authorizedStudent || session?.user?.id !== authorizedStudent || hydrated || pending) return;
          const id = authorizedStudent;
          pending = hydrateCabinetProgress(id).then(ok => { hydrated = ok; }).finally(() => { pending = null; });
        };
        const verified = event => {
          if (event.detail?.student_id !== session?.user?.id || !session?.user?.id) return;
          authorizedStudent = session.user.id;
          hydrate();
        };
        document.addEventListener('finance-room-authorized', verified);
        document.addEventListener('finance-ready', verified);
        window.addEventListener('online', hydrate);
        window.addEventListener('focus', hydrate);
      }
      return;
    }
  }
  if (currentPage === 'student-travel-a2.html' && session && window.GoStudyWordActions) {
    window.GoStudyFinanceAuth = {token, request, supportsResponseStream:true, userId: () => session?.user?.id, getUser: () => session?.user, classroomStudent};
    GoStudyWordActions.connectCabinet('travel-a2');
  }
  async function push(key, accessToken) {
    const current = readRecord(key);
    if (!current.dirty || conflicts.has(key)) return;
    const revision = current.revision + 1;
    const body = {state: JSON.parse(current.value), revision};
    const response = current.revision
      ? await request(table + '?lesson_key=eq.' + encodeURIComponent(key) + '&revision=eq.' + current.revision,
        {method: 'PATCH', headers: {Prefer: 'return=representation'}, body}, accessToken)
      : await request(table, {method: 'POST', headers: {Prefer: 'return=representation'}, body: {...body, lesson_key: key}}, accessToken);
    if (response.status === 409 || (response.ok && !response.data?.length)) {
      conflicts.add(key);
      return;
    }
    if (!response.ok) throw new Error('Не удалось отправить прогресс. Копия сохранена в этом браузере.');
    const latest = readRecord(key);
    if (latest.revision === current.revision) {
      writeRecord(key, {...latest, revision, dirty: latest.value !== current.value});
    }
  }

  async function pull(accessToken, replace = false, entryRead = false) {
    const path = table + '?select=lesson_key,state,revision';
    const response = entryRead
      ? await readEntry(path, {}, accessToken, 'Не удалось загрузить сохранённый прогресс. Нажмите «Повторить» — вход и прогресс сохранены.')
      : await request(path, {}, accessToken);
    if (!response.ok || !Array.isArray(response.data)) throw new Error('Не удалось загрузить прогресс из Supabase.');
    let changed = false;
    for (const row of response.data) {
      if (!keys.has(row.lesson_key)) continue;
      const local = readRecord(row.lesson_key);
      if (local.dirty && !replace) {
        if (row.revision !== local.revision) conflicts.add(row.lesson_key);
        continue;
      }
      const value = JSON.stringify(row.state);
      if (replace || row.revision > local.revision) {
        const vocabularyChanged = row.lesson_key === storiesKeys[0] && value !== local.value;
        changed ||= !vocabularyChanged && value !== local.value;
        writeRecord(row.lesson_key, {revision: row.revision, value, dirty: false});
        conflicts.delete(row.lesson_key);
        if (vocabularyChanged) document.dispatchEvent(new Event('gostudy-stories-vocabulary-updated'));
      }
    }
    return changed;
  }

  async function hydrateCabinetProgress(studentId) {
    if (!studentId || session?.user?.id !== studentId) return false;
    try {
      const accessToken = await token();
      if (session?.user?.id !== studentId) return false;
      await pull(accessToken, false, true);
      if (session?.user?.id !== studentId) return false;
      document.dispatchEvent(new Event('gostudy-cloud-progress-ready'));
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  }

  function synchronize({reload = false, replace = false, entryRead = false} = {}) {
    const run = async () => {
      if (!session) return;
      const accessToken = await token();
      if (!replace) for (const key of keys) await push(key, accessToken);
      const changed = await pull(accessToken, replace, entryRead);
      if (conflicts.size) {
        notify('Есть другая версия прогресса. Откройте настройки синхронизации.');
      } else if (Array.from(keys).some(key => readRecord(key).dirty)) {
        notify('Сохраняем изменения…');
        schedule();
      } else {
        notify('Синхронизировано');
      }
      if (reload && changed && !conflicts.size) location.reload();
    };
    const pending = queue.then(run, run);
    queue = pending.catch(() => {});
    return pending;
  }

  async function authenticate(email, password) {
    const start = Date.now();
    const diagnostics = window.FluenviaDiagnostics;
    let response;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        response = await request('/auth/v1/token?grant_type=password', {
          method: 'POST', body: {email, password},
          onResponse: async result => ({
            status: result.status, ok: result.ok,
            data: result.ok ? await result.json() : null,
          }),
        });
        break;
      } catch (error) {
        const timeout = error?.name === 'AbortError' || error?.name === 'TimeoutError';
        const network = error instanceof TypeError;
        if (!timeout && !network) {
          diagnostics?.report('login', 'service', Date.now()-start);
          throw new Error('Сервис входа не ответил корректно. Попробуйте чуть позже.');
        }
        // Retry only when there was no usable response. Never retry a rejected sign-in.
        if (attempt === 0) {
          diagnostics?.report('login', timeout ? 'timeout' : 'network', Date.now()-start);
          await new Promise(resolve => setTimeout(resolve, 350));
          continue;
        }
        throw new Error('Не удалось связаться с сервисом входа после двух попыток. Попробуйте чуть позже.');
      }
    }
    if (response.status === 429) throw new Error('Слишком много попыток входа. Подождите немного и попробуйте снова.');
    if (response.status >= 500 || (response.ok && !response.data?.access_token)) {
      diagnostics?.report('login', 'service', Date.now()-start);
      throw new Error('Сервис входа временно недоступен. Попробуйте чуть позже.');
    }
    if (!response.ok) throw new Error('Не удалось войти. Проверьте почту и пароль.');
    saveSession(response.data);
  }

  function mergeLegacyFinanceWords() {
    const legacyKey = 'gostudy-finance-b1-homework-v1';
    const baseKey = 'gostudy-finance-b1-v1';
    const marker = 'gostudy-finance-homework-words-merged';
    try {
      if (localStorage.getItem(marker)) return;
      const old = json(localStorage.getItem(legacyKey));
      if (!Array.isArray(old?.words) || !old.words.length) return;
      const base = json(localStorage.getItem(baseKey),{});
      if (!base || typeof base !== 'object' || Array.isArray(base)) return;
      const words = new Map();
      for (const word of [...old.words,...(Array.isArray(base.words) ? base.words : [])]) {
        if (typeof word?.en === 'string' && typeof word.ru === 'string') words.set(word.en.trim().toLowerCase(),word);
      }
      localStorage.setItem(baseKey,JSON.stringify({...base,words:[...words.values()]}));
      localStorage.setItem(marker,'1');
    } catch {}
  }
  if (financeB1 && !session && !previewRecords) mergeLegacyFinanceWords();

  async function importLocalProgress() {
    if (keys.has('gostudy-finance-b1-v1')) mergeLegacyFinanceWords();
    for (const key of keys) {
      const local = json(localStorage.getItem(key));
      if (!readRecord(key).value && local && typeof local === 'object' && !Array.isArray(local)) {
        writeRecord(key, {revision: 0, value: JSON.stringify(local), dirty: true});
      }
    }
    await synchronize();
  }

  async function signIn(email, password, importLocal) {
    await authenticate(email, password);
    await pull(session.access_token);
    if (importLocal) await importLocalProgress();
    localStorage.setItem(studentSessionKey,JSON.stringify(session));
  }

  const destinations = new Map([
    ['business-ai-finance', {name:'AI in Finance · B2',path:'student-business-ai-finance.html'}],
    ['general-english-a1', {name:'General English · A1',path:'student-general-english-a1.html'}],
    ['engineering-c1', {name:'Engineering English · C1',path:'student-engineering-c1.html'}],
    ['general-english-b2', {name:'General English B2',path:'student-general-english-b2.html',keys:generalB2Keys}],
    ['sports-b2', {name:'World Football Academies · B2',path:'student-sports-b2.html',keys:sportsB2Keys}],
    [storiesCourse, {name:'General English B1',path:'student-general-english-b1-stories.html',keys:storiesKeys}],
    [generalB1Course, {name:'General English B1',path:'student-general-english-b1.html',keys:generalB1Keys}],
    ['country-house', {name:'Country House · A2',path:'student-country-house.html',keys:countryHouseKeys}],
    ['business-ai', {name:'Business AI · B2–C1',path:'student-business-ai.html',keys:businessAIKeys}],
    ['travel-b2', {name:'Travel B2',path:'student-travel-b2.html',keys:travelB2Keys,archived:true}],
    ['art-b1', {name:'Art & Mosaics · B1',path:'student-art-b1.html'}],
    ['ielts-reading', {name:'IELTS Reading',path:'student-ielts-reading.html'}],
    ['english-placement', {name:'English Placement Test',path:'student-english-placement.html'}],
    ['sweden-a2', {name:'Sweden · A2',path:'student-sweden.html'}],
    ['travel-a2', {name: 'Travel A2+', path: 'student-travel-a2.html', keys: travelA2Keys}],
    ['finance-b1', {name: 'Finance B1', path: 'student-finance-b1.html', keys: financeKeys}],
    ['tiktok-a2', {name: 'TikTok A2', path: 'student-tiktok-a2.html', keys: tiktokKeys}],
    ['feed-b2', {name: 'Feed B2', path: 'student-feed-b2.html', keys: feedKeys}],
    ['first-sales', {name: 'First Sales C1', path: 'student-first-sales.html', keys: salesKeys}],
    ['pharma-c1', {name: 'Pharma C1', path: 'student-pharma.html', keys: pharmaKeys}],
    ['teacher', {name: 'Кабинет преподавателя', path: 'gostudy-teacher.html'}],
  ]);

  // Archived destinations remain readable by their existing legacy routes, but
  // cannot be newly provisioned or selected from the active unified sign-in.
  const activeCabinetCourses = new Set([...destinations].filter(([course,entry])=>course!=='teacher'&&!entry.archived).map(([course])=>course));

  function finishEntryScreen() {
    const entry = document.getElementById('fluenviaEntryLoading');
    if (!entry) return;
    entry.hidden = true;
    document.body.removeAttribute('data-fluenvia-starting');
  }

  function mountUnifiedAccount() {
    const form = document.getElementById('unified-login');
    const dashboard = document.getElementById('unified-dashboard');
    const email = document.getElementById('unified-email');
    const list = document.getElementById('unified-destinations');
    const status = document.getElementById('unified-status');
    const retry = document.getElementById('unified-retry');
    const signout = document.getElementById('unified-signout');
    const submit = form.querySelector('button');
    let importLocal = false;
    let busy = false, navigating = false;
    const heading = document.getElementById('unified-title');
    const description = document.getElementById('unified-description');
    const initialHeading = heading?.textContent || '';
    const initialDescription = description?.textContent || '';
    const visual = document.querySelector('.login-visual');

    function renderSession() {
      form.hidden = !!session;
      dashboard.hidden = !session;
      email.textContent = session?.user?.email || '';
      // A remembered session is a recovery/load screen, not a request for credentials.
      // The protected cabinet still verifies the account and the assignment on the server.
      if (heading) heading.textContent = session ? 'Личный кабинет' : initialHeading;
      if (description) description.textContent = session ? 'Открываем ваши материалы. Повторно вводить пароль не требуется.' : initialDescription;
      if (visual) visual.hidden = !!session;
    }

    function renderUnassignedCabinet() {
      const cabinet = document.getElementById('unassigned-cabinet');
      const shell = cabinet?.closest('.login-shell');
      const heading = document.getElementById('unassigned-title');
      if (!cabinet || !shell || !heading) return false;
      const name = session?.user?.user_metadata?.display_name;
      const displayName = typeof name === 'string' ? name.trim().slice(0, 80) : '';
      heading.textContent = displayName ? `Привет, ${displayName}!` : 'Добро пожаловать!';
      for (const block of shell.querySelectorAll(':scope > .login-content, :scope > .login-visual')) block.hidden = true;
      shell.setAttribute('aria-labelledby', heading.id);
      shell.setAttribute('data-no-course-cabinet', '');
      cabinet.hidden = false;
      return true;
    }

    async function open(destination) {
      if (destination.keys) {
        keys.clear();
        for (const key of destination.keys) keys.add(key);
        // Destination access is already verified by loadDestinations. The
        // cabinet owns progress hydration, not the entry/navigation gate.
        // Keep the explicit legacy import and direct lesson/homework resume
        // behavior unchanged, including their ordered progress checks.
        const resume = canonicalLogin ? studentResume(false) : null;
        const openingCabinet = destination.path.startsWith('student-') &&
          (!resume || resume === '/cabinet/') &&
          (!studentRoutes || studentRoutes.mode === 'cabinet');
        if (!openingCabinet || importLocal) {
          await pull(await token(), false, true);
          if (importLocal) await importLocalProgress();
        }
      }
      rememberedKey = destination.path === 'gostudy-teacher.html' ? teacherSessionKey : studentSessionKey;
      localStorage.setItem(rememberedKey, JSON.stringify(session));
      navigating = true;
      if (canonicalLogin) {
        const resume = studentResume(true);
        if (destination.path === 'gostudy-teacher.html') location.assign('/teacher/students/');
        else {
          try { localStorage.setItem('fluenvia-student-route-course-v1:'+session.user.id,destination.path); } catch {}
          location.assign(resume || '/cabinet/');
        }
      } else if (studentRoutes?.phase === 'bootstrap' && destination.path !== 'gostudy-teacher.html') {
        const openingUser=session.user.id;
        studentRoutes.remember(openingUser,destination.path);
        try { await studentRoutes.openCabinet(destination.path,()=>session?.user?.id===openingUser); } catch (error) { navigating = false; throw error; }
      } else location.assign(studentRoutes?.phase === 'bootstrap' ? '/teacher/students/' : destination.path);
    }

    async function run(action) {
      if (busy) return;
      busy = true;
      submit.disabled = retry.disabled = signout.disabled = true;
      list.querySelectorAll('button').forEach(button => { button.disabled = true; });
      retry.hidden = true;
      status.textContent = 'Загружаем кабинет…';
      try {
        await action();
      } catch (error) {
        if (error.message === 'Срок входа истёк. Войдите снова.') {
          if (savedSession()?.user.id === session?.user.id) localStorage.removeItem(rememberedKey);
          storeTabSession(null);
          session = null;
          if (studentRoutes?.phase === 'bootstrap') { navigating = true; loginForStudentRoute(); return; }
        }
        renderSession();
        status.textContent = error?.name === 'AbortError' || error?.name === 'TimeoutError' ? 'Сервис не успел ответить. Нажмите «Повторить».' : error instanceof TypeError ? 'Не удалось подключиться. Попробуйте ещё раз.' : error.message;
        retry.hidden = !session;
      } finally {
        if (!navigating) finishEntryScreen();
        busy = false;
        submit.disabled = retry.disabled = signout.disabled = false;
        list.querySelectorAll('button').forEach(button => { button.disabled = false; });
      }
    }

    async function loadDestinations() {
      const response = await readEntry('/rest/v1/rpc/gostudy_my_destinations', {method: 'POST', body: {}}, await token(), 'Не удалось загрузить кабинет. Нажмите «Повторить» — вход сохранён.');
      if (response.status === 401) throw new Error('Срок входа истёк. Войдите снова.');
      if (!response.ok || !Array.isArray(response.data)) throw new Error('Не удалось загрузить назначенные курсы. Попробуйте ещё раз.');
      const options = [...new Set(response.data.map(row => row.course === 'teacher-assigned' ? 'teacher' : row.course))]
        .filter(course => course==='teacher'||activeCabinetCourses.has(course))
        .map(course => destinations.get(course)).filter(Boolean);
      if (!options.length && session.user.app_metadata?.gostudy_without_course === true) {
        rememberedKey = studentSessionKey;
        localStorage.setItem(rememberedKey, JSON.stringify(session));
        if (location.pathname !== '/cabinet/') {
          studentResume(true);navigating=true;location.replace('/cabinet/');return;
        }
        document.title = 'Личный кабинет · Fluenvia';
        list.replaceChildren();
        status.textContent = '';
        if (!renderUnassignedCabinet()) {
          document.getElementById('unified-title').textContent = 'Личный кабинет';
          document.getElementById('unified-description').textContent = 'Преподаватель пока не назначил курс.';
        }
        return;
      }
      const preferred = studentRoutes?.phase === 'bootstrap'
        ? options.find(entry=>entry.path === studentRoutes.preference(session.user.id)) : null;
      if (preferred || options.length === 1) {
        await open(preferred || options[0]);
        return;
      }
      list.replaceChildren(...options.map(destination => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = destination.name;
        button.addEventListener('click', () => run(() => open(destination)));
        return button;
      }));
      status.textContent = options.length ? 'Выберите кабинет.' : 'К этому аккаунту пока не привязаны уроки. Обратитесь к преподавателю.';
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const password = form.elements.password.value;
      form.elements.password.value = '';
      importLocal = form.elements.importLocal.checked;
      run(async () => {
        await authenticate(form.elements.email.value.trim(), password);
        renderSession();
        await loadDestinations();
      });
    });
    retry.addEventListener('click', () => run(loadDestinations));
    function handleSignout() {
      studentResume(true);
      if (savedSession()?.user.id === session?.user.id) localStorage.removeItem(rememberedKey);
      storeTabSession(null);
      location.reload();
    }
    signout.addEventListener('click', handleSignout);
    document.getElementById('unassigned-signout')?.addEventListener('click', handleSignout);
    renderSession();
    if (session) run(loadDestinations);
    else if (studentRoutes?.phase === 'bootstrap') loginForStudentRoute();
    else finishEntryScreen();
  }

  function mountAccount() {
    const form = document.getElementById('cloud-login');
    const cabinetLink = document.getElementById('cloud-cabinet');
    if (cabinetLink) {
      cabinetLink.href = cabinetPage;
      cabinetLink.textContent = '← Кабинет ' + courseName;
    }
    const intro = document.getElementById('cloud-intro');
    if (intro) intro.textContent = 'Войдите, чтобы сохранять ответы, открытые разделы и слова ' + courseName + ' между устройствами.';
    document.title = 'Аккаунт GoStudy · ' + courseName;
    const settings = document.getElementById('cloud-settings');
    const status = document.getElementById('cloud-message');
    const render = () => {
      form.hidden = !!session;
      settings.hidden = !session;
      document.getElementById('cloud-email').textContent = session?.user?.email || '';
    };
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      const password = form.elements.password.value;
      form.elements.password.value = '';
      button.disabled = true;
      status.textContent = 'Входим…';
      try {
        await signIn(form.elements.email.value.trim(), password, form.elements.importLocal.checked);
        location.assign(cabinetPage);
      } catch (error) {
        render();
        status.textContent = error.message;
      } finally { button.disabled = false; }
    });
    document.getElementById('cloud-sync').onclick = () => synchronize().catch(report);
    document.getElementById('cloud-restore').onclick = () => synchronize({replace: true}).catch(report);
    document.getElementById('cloud-signout').onclick = () => {
      clearTimeout(timer);
      if (savedSession()?.user.id === session?.user.id) localStorage.removeItem(rememberedKey);
      storeTabSession(null);
      location.assign(cabinetPage);
    };
    render();
    if (session && intro) intro.hidden = true;
    finishEntryScreen();
    if (session) synchronize().catch(report);
  }

  function mountStudentHome() {
    const home = document.getElementById('student-home');
    if (!home) return;
    const course = tiktokA2 ? 'tiktok_a2' : pharmaC1 ? 'pharma_c1' : firstSales ? 'first_sales' : feedB2 ? 'feed_b2' : financeB1 ? 'finance_b1' : 'travel_a2';
    const courseHome = countryHouse ? {
      title: 'Before the Rain Comes', lesson: 'country-house-a2-03.html?v=workbook-1',
      lessonKey: 'gostudy-country-house-a2-03-v1', homework: 'country-house-a2-03-homework.html?v=1',
      homeworkTitle: 'Sunday at the Cottage', cover: 'assets/country-house-a2-03-cover.png',
      vocabulary: 'country-house-a2-homework.html#vocabulary', words: 'gostudy-country-house-homework-a2-v1'
    } : travelB2Cabinet ? {
      title: 'The Last Connection', lesson: 'travel-b2-04.html?v=workbook-1',
      lessonKey: 'gostudy-travel-b2-04-v1', homework: 'travel-b2-04-practice.html',
      homeworkTitle: 'The Last Connection · Homework', cover: 'assets/travel-b2-04-cover.png',
      vocabulary: 'travel-disruptions-b2.html#vocabulary', words: 'gostudy-travel-disruptions-b2-v1'
    } : null;
    const catalogCourse = storiesCabinet ? 'general_english_b1_stories' : generalB1 ? 'general_english_b1' : countryHouse ? 'country_house' : travelB2Cabinet ? 'travel_b2' : businessAI ? 'business_ai' : course;
    const currentLesson = classroomCatalog[catalogCourse].lessons.at(-1);
    const lesson = {...courseHome,...currentLesson,homework:currentLesson.homework || courseHome?.homework};
    const started = json(GoStudyStorage.getItem(lesson.lessonKey),{});
    home.innerHTML = '<div class="home-duo"><article class="home-current home-homework"><p>Домашнее задание</p><h2></h2><div class="home-actions"><a class="home-primary home-homework-link">Сделать задание</a></div></article><article class="home-current home-lesson"><p>Текущий урок</p><h2></h2><div class="home-actions"><a class="home-primary home-open-lesson"></a></div></article></div><div class="home-tools"><a class="home-tile"><strong>Словарь</strong><small>Мои слова</small></a><button type="button" class="home-tile"><strong>Тренировки</strong><small>Повторить слова</small></button></div><dialog class="home-training"><h2>Тренировка слов</h2><p role="status"></p><strong class="home-prompt"></strong><p class="home-meaning" hidden></p><div class="home-actions"><button type="button" class="home-reveal">Показать перевод</button><button type="button" class="home-next">Следующее слово</button><button type="button" class="home-close">Закрыть</button></div></dialog>';
    const cover = document.querySelector('.content-grid section img');
    const visual = document.createElement(cover || businessAI || courseHome ? 'img' : 'span');
    visual.className = 'home-cover';
    if (cover || businessAI || courseHome) { visual.src = courseHome?.cover || (businessAI ? 'assets/gostudy-ai-pilot.png' : cover.src); visual.alt = ''; }
    else { visual.textContent = generalB1 ? '☕' : tiktokA2 ? '🎬' : '🧳'; visual.setAttribute('aria-hidden','true'); }
    home.querySelector('.home-homework').append(visual);
    home.querySelectorAll('.home-current h2').forEach(title => { title.textContent = lesson.title; });
    if (lesson.homeworkTitle || businessAI || courseHome) home.querySelector('.home-homework h2').textContent = lesson.homeworkTitle || 'AI at Work';
    const open = home.querySelector('.home-open-lesson');
    const homework = home.querySelector('.home-homework-link');
    const dictionary = home.querySelector('a.home-tile');
    open.href = lesson.lesson;
    open.textContent = started.page > 0 || Object.keys(started.answers || {}).length ? 'Продолжить урок' : 'Открыть урок';
    if (lesson.homework) homework.href = lesson.homework;
    else if (financeB1) {
      homework.removeAttribute('href');
      homework.textContent = 'Домашнее задание не назначено';
      homework.setAttribute('aria-disabled', 'true');
      homework.style.cssText = 'pointer-events:none;opacity:.55;cursor:not-allowed';
      homework.closest('article').querySelector('h2').textContent = 'Пока нет задания';
    } else {
      homework.closest('article').remove();
      home.querySelector('.home-duo').style.gridTemplateColumns = 'minmax(0,1fr)';
    }
    dictionary.href = document.body.dataset.vocabCourse ? '#student-home' : courseHome ? courseHome.vocabulary : businessAI ? 'business-ai-b2c1.html#vocabulary' : tiktokA2 ? '#words' : lesson.lesson+'#vocabulary';
    if (tiktokA2) dictionary.onclick = event => { event.preventDefault(); document.getElementById('dictBtn')?.click(); };
    const wordKey = storiesCabinet ? storiesKeys[0] : courseHome ? courseHome.words : businessAI ? 'gostudy-business-ai-shared-v1' : {tiktok_a2:'gostudy-tiktok-a2-words-v1',first_sales:'gostudy-first-sales-shared-v1'}[course] || classroomCatalog[course].lessons[0].lessonKey;
    const dialog = home.querySelector('dialog');
    const status = dialog.querySelector('[role="status"]');
    const prompt = dialog.querySelector('.home-prompt');
    const meaning = dialog.querySelector('.home-meaning');
    const reveal = dialog.querySelector('.home-reveal');
    const next = dialog.querySelector('.home-next');
    let words = [], index = 0, generation = 0;
    function showWord() {
      const word = words[index];
      status.textContent = word ? (index+1)+' / '+words.length : 'В словаре пока нет слов.';
      prompt.textContent = word?.en || '';
      meaning.textContent = word?.ru || '';
      meaning.hidden = true;
      reveal.hidden = next.hidden = !word;
    }
    home.querySelector('button.home-tile').onclick = async () => {
      const run = ++generation;
      const saved = json(courseHome ? localStorage.getItem(wordKey) || GoStudyStorage.getItem(wordKey) : GoStudyStorage.getItem(wordKey),{});
      const own = Array.isArray(saved) ? saved : Array.isArray(saved.words) ? saved.words : [];
      words = own.filter(w => typeof w?.en === 'string' && typeof w.ru === 'string');
      index = 0;
      showWord();
      dialog.showModal();
      if (!session || businessAI || courseHome) return;
      try {
        const result = await request('/rest/v1/rpc/gostudy_'+course+'_my_words',{method:'POST',body:{}},await token());
        if (!dialog.open || run !== generation || !result.ok || !Array.isArray(result.data)) return;
        const combined = new Map(words.map(w => [w.en.trim().toLowerCase(),w]));
        for (const w of result.data) if (typeof w?.en === 'string' && typeof w.ru === 'string') {
          const key = w.en.trim().toLowerCase();
          if (!combined.has(key)) combined.set(key,w);
        }
        words = [...combined.values()];
        showWord();
      } catch {}
    };
    reveal.onclick = () => { meaning.hidden = false; };
    next.onclick = () => { if (words.length) index = (index+1)%words.length; showWord(); };
    dialog.querySelector('.home-close').onclick = () => dialog.close();
    const nav = document.createElement('nav');
    nav.className = 'home-top-nav';
    nav.setAttribute('aria-label','Разделы кабинета');
    const main = document.createElement('a');
    main.href = '#student-home';
    main.textContent = 'Главная';
    main.setAttribute('aria-current','page');
    const homeworkNav = document.createElement('a');
    homeworkNav.href = homework.href;
    homeworkNav.textContent = 'Домашка';
    const dictionaryNav = document.createElement('a');
    dictionaryNav.href = dictionary.href;
    dictionaryNav.textContent = 'Словарь';
    if (tiktokA2) dictionaryNav.onclick = event => { event.preventDefault(); dictionary.click(); };
    const practiceNav = document.createElement('button');
    practiceNav.type = 'button';
    practiceNav.textContent = 'Практика';
    practiceNav.onclick = () => home.querySelector('button.home-tile').click();
    nav.append(main);
    if (lesson.homework) nav.append(homeworkNav);
    nav.append(dictionaryNav,practiceNav);
    const header = document.querySelector('header.topbar');
    if (header) header.append(nav);
    document.body.classList.add('gostudy-student-home');
  }

  async function mountProtectedCabinet(content, course, title) {
    const status = document.getElementById('cabinet-status');
    if (!session) {
      let signedOut = false;
      try { signedOut = !!sessionStorage.getItem(studentLogoutMarker); } catch {}
      if (signedOut) navigateFromStudentSignOut();
      else location.replace(studentRoutes ? '/login/' : 'login.html');
      return;
    }
    try {
      const response = await request('/rest/v1/rpc/gostudy_my_destinations', {method:'POST', body:{}}, await token());
      if (response.status === 401) throw new Error('Срок входа истёк. Войдите снова.');
      if (!response.ok || !Array.isArray(response.data)) throw new Error('Не удалось открыть кабинет. Обновите страницу.');
      if (!response.data.some(row => row.course === course)) {
        if (course === 'travel-b2' && response.data.some(row => row.course === storiesCourse)) {
          location.replace('student-general-english-b1-stories.html');
          return;
        }
        throw new Error('Курс '+title+' не назначен этому аккаунту.');
      }
      if (((storiesCabinet || generalB1Cabinet) && document.body.hasAttribute('data-unified-b1-cabinet')) || (tiktokA2 && document.body.hasAttribute('data-unified-course-cabinet'))) {
        // Same actual cabinet renderer and word-training component as Michael.
        // Load them only AFTER the existing B1 access RPC succeeds.
        const loadScript = src => new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          script.src=src;script.onload=resolve;script.onerror=()=>reject(Error('Не удалось загрузить кабинет. Обновите страницу.'));
          document.body.append(script);
        });
        await loadScript('assets/gostudy-v1-cabinet.js?v=3dadf59fe761');
        if (document.body.classList.contains('fluenvia-cabinet-v2')) {
          const covers = document.createElement('script');
          covers.src = 'assets/fluenvia-lesson-covers.js?v=alla-cover-1';
          document.body.append(covers);
        }
        document.dispatchEvent(new CustomEvent('gostudy-cabinet-profile', {detail:session?.user?.user_metadata}));
        // Existing course destination RPC has already authorized this cabinet.
        const studentId=session?.user?.id;
        await refreshCentralCabinet(course,studentId);
        window.addEventListener('pageshow',event=>{if(event.persisted)refreshCentralCabinet(course,studentId);});
        window.addEventListener('focus',()=>refreshCentralCabinet(course,studentId));
        status.hidden = true;
        content.hidden = true;
        mountLesson();
        // Shared words are keyed by the authorized student's course room, not
        // by the current lesson link (which may change independently).
        if (window.GoStudyWordActions && studentId) {
          window.GoStudyFinanceAuth = {token, request, supportsResponseStream:true, userId:() => session?.user?.id, classroomStudent:null};
          GoStudyWordActions.connectCabinet(course);
        }
        bindCabinetAssignedWords(studentId, () => tiktokA2
          ? token().then(access => request('/rest/v1/rpc/gostudy_tiktok_a2_my_words',
              {method:'POST',body:{}},access)).then(result => result.ok ? result.data : null)
          : window.GoStudyWorkbookWords?.read());
        await loadScript('assets/gostudy-v1-vocabulary.js?v=7d13cd45adbd');
        // Progress sync may finish after the initial cabinet render.
        setTimeout(()=>window.dispatchEvent(new Event('pageshow')),1200);
        finishEntryScreen();
        return;
      }
      status.hidden = true;
      content.hidden = false;
      mountStudentHome();
      if (course === 'travel-b2') {
        // The retained legacy route has no v1 profile/header component.
        const header = document.querySelector('header.topbar');
        if (header) {
          const logout = document.createElement('button');
          logout.type = 'button';
          logout.className = 'theme-control';
          logout.textContent = 'Выйти';
          logout.addEventListener('click', signOutStudent);
          header.append(logout);
        }
      }
      mountLesson();
      mountTeacherWords();
      finishEntryScreen();
    } catch (error) {
      if (error.message === 'Срок входа истёк. Войдите снова.') storeTabSession(null);
      (status.querySelector('span') || status).textContent = error.message;
      status.hidden = false;
      window.FluenviaCabinetReadiness?.ready();
      finishEntryScreen();
    }
  }

  async function mountStoriesWorkbook() {
    const status = document.getElementById('lesson-access');
    if (!session) {
      location.replace(classroomStudent === null ? 'login.html' : 'gostudy-teacher.html');
      return;
    }
    try {
      const response = await request('/rest/v1/rpc/gostudy_b1_stories_content', {
        method:'POST',
        body:{p_homework:currentPage.endsWith('-homework.html'),p_student:classroomStudent},
      }, await token());
      if (response.status === 401) throw new Error('Срок входа истёк. Войдите снова.');
      if (!response.ok) throw new Error('Не удалось загрузить урок. Обновите страницу.');
      if (!response.data) throw new Error('Урок не назначен этому аккаунту.');
      // Keep the original protected RPC gate. Only the authorized lesson (not
      // the old homework) receives new, separately authored lesson material.
      // The established progress key retains historical answers and teacher view.
      if (currentPage === 'general-english-b1-stories-01.html') {
        const lessonFile = await fetch('assets/gostudy-b1-stories-would-you-live-here-20261120.json?v=1', {cache:'no-store'});
        if (!lessonFile.ok) throw new Error('Не удалось загрузить урок Would You Live Here?. Обновите страницу.');
        const nextLesson = await lessonFile.json();
        if (nextLesson.key !== storiesKeys[1] || nextLesson.steps?.length !== 8 || nextLesson.steps.reduce((minutes,step)=>minutes+Number(step.minutes||0),0) !== 50 || nextLesson.vocabulary?.length !== 6) throw new Error('Ошибка проверки содержания урока.');
        response.data = nextLesson;
      } else if (currentPage === 'general-english-b1-stories-01-homework.html') {
        const homeworkFile = await fetch('assets/gostudy-b1-stories-new-homework-20261120.json?v=3', {cache:'no-store'});
        if (!homeworkFile.ok) throw new Error('Не удалось загрузить новое домашнее задание. Обновите страницу.');
        const nextHomework = await homeworkFile.json();
        if (nextHomework.key !== storiesKeys[2] || nextHomework.steps?.length !== 6 || nextHomework.steps.reduce((minutes,step)=>minutes+Number(step.minutes||0),0) !== 35) throw new Error('Ошибка проверки домашнего задания.');
        response.data = nextHomework;
      }
      if (classroomStudent !== null) {
        response.data.cabinet = 'gostudy-teacher.html?selected='+encodeURIComponent('general_english_b1_stories:'+classroomStudent);
      }
      const config = document.createElement('script');
      config.type = 'application/json';
      config.id = 'lesson-data';
      config.textContent = JSON.stringify(response.data);
      document.body.append(config);
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = status.dataset.workbook;
        script.onload = resolve;
        script.onerror = reject;
        document.body.append(script);
      });
      document.querySelector('.room').hidden = false;
      status.hidden = true;
      // Only after the protected B1 access RPC succeeds do we expose
      // authenticated video helpers and mount the persistent JaaS panel.
      if (currentPage === 'general-english-b1-stories-01.html') {
        window.GoStudyB1VideoAuth = { token, request, userId:()=>session?.user?.id, classroomStudent };
        const video = document.createElement('script');
        video.src = 'assets/gostudy-b1-stories-video.js?v=b1-20261120-1';
        document.body.append(video);
        // Isolated lesson chat runs only after the protected course RPC succeeds.
        const chat = document.createElement('script');
        chat.src = 'assets/gostudy-b1-stories-chat.js?v=b1-20261120-1';
        document.body.append(chat);
      }
      if (classroomStudent === null) mountLesson();
      const vocabulary = document.createElement('script');
      vocabulary.src = status.dataset.vocabulary;
      if (currentPage === 'general-english-b1-stories-01.html') {
        const button=document.getElementById('b1LessonDictionary');
        if(button){
          button.disabled=true;
          vocabulary.addEventListener('load',()=>{button.disabled=false;});
          vocabulary.addEventListener('error',()=>{button.title='Словарь не загрузился. Обновите страницу.';});
          button.addEventListener('click',()=>{
            window.GoStudyB1Glossary?.open('words');
          });
        }
        // Same Michael selection popup only after the B1 vocabulary store is
        // fully initialized. No unrelated finance lesson components are loaded.
        vocabulary.addEventListener('load',()=>{
          const translator=document.createElement('script');
          translator.src='assets/gostudy-b1-michael-selection.js?v=b1-word-feedback-20261120';
          document.body.append(translator);
        },{once:true});
      }
      document.body.append(vocabulary);
    } catch (error) {
      status.textContent = error.message || 'Не удалось открыть урок. Обновите страницу.';
    }
  }

  const liveLesson = {
    'finance-b1-ai-20261118.html':['finance_b1','gostudy-finance-b1-ai-20261118-v1'],
    'positive-thinking-a2.html':['travel_a2','gostudy-positive-thinking-a2-v1'],
    'tiktok-a2.html':['tiktok_a2','gostudy-tiktok-a2-v1'],
    'positive-thinking-a2-homework.html':['travel_a2','gostudy-positive-thinking-a2-homework-v1'],
    'general-english-b1-stories-01.html':['general_english_b1_stories',storiesKeys[1]],
    'general-english-b1-stories-01-homework.html':['general_english_b1_stories',storiesKeys[2]],
    'general-english-b1-01.html':['general_english_b1',generalB1Keys[1]],
    'general-english-b1-01-homework.html':['general_english_b1',generalB1Keys[2]],
    'business-ai-b2c1-02.html':['business_ai','gostudy-business-ai-b2c1-02-v1'],
    'business-ai-b2c1-03.html':['business_ai','gostudy-business-ai-b2c1-03-v3'],
    'business-ai-b2c1-03-homework.html':['business_ai','gostudy-business-ai-b2c1-03-homework-v3'],
    'art-b1-03.html':['art_b1','gostudy-art-b1-03-v1'],
    'art-b1-03-homework.html':['art_b1','gostudy-art-b1-03-homework-v1'],
    'art-b1-04.html':['art_b1','gostudy-art-b1-04-v1'],
    'art-b1-04-homework.html':['art_b1','gostudy-art-b1-04-homework-v1'],
    'art-b1-05.html':['art_b1','gostudy-art-b1-05-v1'],
    'art-b1-05-homework.html':['art_b1','gostudy-art-b1-05-homework-v1'],
    'art-b1-06.html':['art_b1','gostudy-art-b1-06-v1'],
    'art-b1-07.html':['art_b1','gostudy-art-b1-07-v1'],
    'art-b1-06-homework.html':['art_b1','gostudy-art-b1-06-homework-v1'],
    'country-house-a2-04.html':['country_house','gostudy-country-house-a2-04-v1'],
    'country-house-a2-04-homework.html':['country_house','gostudy-country-house-a2-04-homework-v1'],
    'country-house-travel-a2-05.html':['country_house','gostudy-country-house-travel-a2-05-v1'],
    'country-house-travel-a2-05-homework.html':['country_house','gostudy-country-house-travel-a2-05-homework-v1'],
    'travel-b2-04.html':['travel_b2','gostudy-travel-b2-04-v1'],
    'country-house-a2-03.html':['country_house','gostudy-country-house-a2-03-v1'],
    'country-house-a2-03-homework.html':['country_house','gostudy-country-house-a2-03-homework-v1']
  }[currentPage];
  if (liveLesson) {
    const [course,lessonKey] = liveLesson;
    window.GoStudyTravelAnswers = {
      viewing: classroomStudent !== null,
      async read() {
        const access = await token();
        if (course === 'country_house' && lessonKey.startsWith('gostudy-country-house-travel-a2-05-')) {
          const result = await request('/functions/v1/gostudy-country-house-progress-view',{
            method:'POST',body:{studentId:classroomStudent,lessonKey}
          },access);
          if (!result.ok) throw Error(result.data?.error||'Не удалось загрузить ответы.');
          return result.data?.answers || {};
        }
        const result = await request('/rest/v1/rpc/gostudy_'+course+'_teacher_view',{method:'POST',body:{}},access);
        if (!result.ok || !Array.isArray(result.data)) throw Error('Не удалось загрузить ответы.');
        const student = result.data.find(row=>row.id===classroomStudent);
        if (!student) throw Error('Открой урок через «Войти в класс» в кабинете преподавателя.');
        return student.progress?.find(row=>row.key===lessonKey)?.answers || {};
      }
    };
  }

  const workbookCourse = document.querySelector('meta[name=gostudy-course]')?.content || (countryHouse ? 'country-house' : businessAI ? 'business-ai' : currentPage === 'travel-b2-04.html' || travelB2Cabinet ? 'travel-b2' : null);
  if (workbookCourse) {
    keys.add('gostudy-vocabulary-'+workbookCourse+'-v1');
    const existingCourse = ['travel-a2','finance-b1','tiktok-a2','feed-b2','first-sales','pharma-c1'].includes(workbookCourse);
    const existingCode = workbookCourse.replaceAll('-','_');
    const wordRpc = (action,body) => token().then(access => request(
      existingCourse ? '/rest/v1/rpc/gostudy_'+existingCode+'_'+(action==='assign'?'assign_word':action==='remove'?'remove_word':classroomStudent?'teacher_view':'my_words') :
      '/rest/v1/rpc/'+(workbookCourse==='travel-b2'?'travel_b2':'course')+'_workbook_'+action,
      {method:'POST',body:existingCourse?(action==='read'?{}:body):workbookCourse==='travel-b2'?body:{p_course:workbookCourse,...body}},access));
    window.GoStudyWorkbookWords = window.GoStudyTravelWords = {
      assigning: classroomStudent !== null,
      canRemoveAssigned: !existingCourse,
      signedIn: !!session,
      teacherWithoutStudent: classroomStudent === null && (() => {
        try { return !!json(localStorage.getItem(teacherSessionKey))?.user?.id; } catch { return false; }
      })(),
      async remove(en) {
        if (!session) throw Error('Войди в кабинет преподавателя.');
        const result=await wordRpc('remove',{p_student:classroomStudent,p_en:en});
        if (!result.ok || result.data !== true) throw Error('Не удалось удалить слово.');
      },
      async read() {
        if (!session) return [];
        const result = await wordRpc('read',{p_student:classroomStudent});
        if (!result.ok || !Array.isArray(result.data)) throw Error('Не удалось загрузить слова.');
        return existingCourse && classroomStudent ? (result.data.find(row=>row.id===classroomStudent)?.assigned || []) : result.data;
      },
      async add(en,ru) {
        if (!session) throw Error('Войди в кабинет преподавателя.');
        const result = await wordRpc('assign',{p_student:classroomStudent,p_en:en,p_ru:ru});
        if (!result.ok || result.data !== true) throw Error('Не удалось добавить слово. Открой урок через «Войти в класс».');
      }
    };
  }

  function mountLesson() {
    const link = document.createElement('a');
    link.href = businessAI || countryHouse || travelB2Cabinet || document.getElementById('lesson-data') ? 'login.html' : accountPage;
    link.textContent = session ? 'Аккаунт GoStudy' : 'Войти для синхронизации';
    link.className = 'gostudy-cloud-link';
    const status = document.createElement('span');
    status.dataset.cloudStatus = '';
    status.setAttribute('role', 'status');
    if (session) status.textContent = 'Синхронизация…';
    const box = document.createElement('aside');
    box.className = 'gostudy-cloud-bar';
    box.append(link, status);
    (document.querySelector('header') || document.body).after(box);
    if (!session) return;
    const entryRead = currentPage.startsWith('student-') && !teacherContext && classroomStudent === null;
    synchronize({reload: true, entryRead}).catch(report);
    window.addEventListener('online', () => synchronize({reload: true, entryRead}).catch(report));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) synchronize({reload: true, entryRead}).catch(report);
    });
  }

  function bindCabinetAssignedWords(studentId, read) {
    if (!studentId) return;
    let pending, words = [], signature;
    const refresh = () => {
      if (document.hidden || session?.user?.id !== studentId) return;
      pending ??= Promise.resolve().then(read).then(rows => {
        if (session?.user?.id !== studentId || !Array.isArray(rows)) return;
        const next = JSON.stringify(rows);
        if (next === signature) return;
        signature = next;
        words = rows;
        document.dispatchEvent(new Event('fluenvia-cabinet-words-updated'));
      }).catch(() => {}).finally(() => { pending = null; });
      return pending;
    };
    window.FluenviaCabinetAssignedWords = {
      refresh, words: () => session?.user?.id === studentId ? words : []
    };
    refresh();
    const timer = setInterval(refresh, 20000);
    window.addEventListener('pagehide', event => { if (!event.persisted) clearInterval(timer); });
  }

  function mountTeacherWords() {
    if ((!travelA2 && !financeB1 && !feedB2 && !firstSales && !pharmaC1 && !tiktokA2) || !session) return;
    const course = tiktokA2 ? 'tiktok_a2' : pharmaC1 ? 'pharma_c1' : firstSales ? 'first_sales' : feedB2 ? 'feed_b2' : financeB1 ? 'finance_b1' : 'travel_a2';
    if (document.getElementById('cabinet-settings') && document.getElementById('wordsList')) {
      // The shared dictionary already renders the words. Never mount a second
      // teacher list on a student cabinet; keep the legacy course data source.
      bindCabinetAssignedWords(session.user.id, async () => {
        const result = await request('/rest/v1/rpc/gostudy_' + course + '_my_words', {method:'POST',body:{}}, await token());
        return result.ok ? result.data : null;
      });
      return;
    }
    const dictionary = document.getElementById('dictionary');
    const dictionaryButton = document.getElementById('dictBtn');
    const targets = [dictionary, document.getElementById('words')].filter(Boolean);
    const panels = targets.map(target => {
      const section = document.createElement('section');
      section.className = 'gostudy-teacher-words';
      const title = document.createElement('h3');
      title.textContent = 'Слова от преподавателя';
      const list = document.createElement('ul');
      section.append(title, list);
      section.hidden = true;
      if (target === dictionary) {
        const form = target.querySelector('#wordForm');
        if (form) form.before(section);
        else target.prepend(section);
      } else {
        target.prepend(section);
      }
      return {section, list};
    });
    if (!panels.length) return;
    const shortcut = document.createElement('button');
    shortcut.type = 'button';
    shortcut.className = 'gostudy-cloud-link';
    shortcut.hidden = true;
    shortcut.onclick = () => {
      if (dictionary && !dictionary.open) {
        if (dictionaryButton) dictionaryButton.click();
        else dictionary.showModal();
      }
      panels[0].section.scrollIntoView({block:'nearest'});
    };
    document.querySelector('.gostudy-cloud-bar')?.append(shortcut);
    let last = '';
    const refresh = async () => {
      try {
        if (document.hidden) return;
        const result = await request('/rest/v1/rpc/' + 'gostudy_' + course + '_my_words', {method:'POST',body:{}}, await token());
        if (!result.ok || !Array.isArray(result.data)) return;
        const signature = JSON.stringify(result.data);
        if (signature === last) return;
        last = signature;
        shortcut.hidden = !result.data.length;
        shortcut.textContent = 'Слова от преподавателя · ' + result.data.length;
        for (const {section,list} of panels) {
          section.hidden = result.data.length === 0;
          list.replaceChildren(...result.data.map(word => {
            const row = document.createElement('li');
            row.textContent = word.en + ' — ' + word.ru;
            if ('speechSynthesis' in window) {
              const play = document.createElement('button');
              play.type = 'button';
              play.className = 'gostudy-word-play';
              play.textContent = '🔊';
              play.setAttribute('aria-label', 'Прослушать ' + word.en);
              play.onclick = () => {
                speechSynthesis.cancel();
                const voice = new SpeechSynthesisUtterance(word.en);
                voice.lang = 'en-GB';
                speechSynthesis.speak(voice);
              };
              row.append(' ',play);
            }
            return row;
          }));
        }
      } catch {
        // The existing list stays visible during a network interruption.
      } finally { setTimeout(refresh, 5000); }
    };
    refresh();
  }

  function wordItems(target, words, pronounce = false) {
    const entries = Array.isArray(words) ? words.filter(word => word && typeof word.en === 'string' && typeof word.ru === 'string') : [];
    target.replaceChildren(...entries.map(word => {
      const item = document.createElement('li');
      item.textContent = word.en + ' — ' + word.ru;
      if (pronounce && 'speechSynthesis' in window) {
        const play = document.createElement('button');
        play.className = 'gostudy-word-play';
        play.type = 'button';
        play.textContent = '🔊';
        play.setAttribute('aria-label','Прослушать '+word.en);
        play.onclick = () => {
          speechSynthesis.cancel();
          const voice = new SpeechSynthesisUtterance(word.en);
          voice.lang = 'en-GB';
          speechSynthesis.speak(voice);
        };
        item.append(' ',play);
      }
      return item;
    }));
    if (!entries.length) {
      const item = document.createElement('li');
      item.textContent = 'Пока пусто.';
      target.append(item);
    }
    return entries.length;
  }

  function answerText(value) {
    return Array.isArray(value) ? value.join(' → ') :
      typeof value === 'object' ? JSON.stringify(value) :
      typeof value === 'boolean' ? (value ? 'Отмечено' : 'Снято') : String(value);
  }

  async function assignClassroomWord(course, student, en, ru) {
    const response = await request('/rest/v1/rpc/gostudy_' + course + '_assign_word', {
      method:'POST',body:{p_student:student,p_en:en,p_ru:ru},
    },await token());
    if (!response.ok || response.data !== true) throw new Error('Не удалось добавить слово. Проверьте доступ и поля.');
  }

  function mountClassroom() {
    const page = classroomPages.get(documentPath.split('/').pop());
    const content = document.getElementById('content');
    if (!page || !content) return;
    const root = document.createElement('aside');
    root.className = 'gostudy-classroom';
    root.innerHTML = '<a class="gostudy-classroom-back" href="gostudy-teacher.html">← К ученикам</a><details><summary>Ученик</summary><div class="gostudy-classroom-panel"><p role="status"></p><h3>Ответы в этом разделе</h3><dl></dl><h3>Слова ученика</h3><ul></ul><h3>Назначенные слова</h3><ul></ul></div></details>';
    document.body.append(root);
    const back = root.querySelector('a');
    back.href = 'gostudy-teacher.html?selected='+encodeURIComponent(page.course+':'+classroomStudent);
    if (document.querySelector('.gostudy-cabinet-back')) back.remove();
    document.querySelector('.gostudy-room-sidebar .sections')?.before(root);
    const summary = root.querySelector('summary');
    const panelStatus = root.querySelector('[role="status"]');
    const answers = root.querySelector('dl');
    const [studentWords,assignedWords] = root.querySelectorAll('ul');
    const dictionary = document.getElementById('dictionary');
    const wordForm = dictionary?.querySelector('#wordForm');
    const dictionaryStatus = dictionary?.querySelector('#dictStatus');
    let dictionaryLists;
    let dictionaryCount;
    const originalCount = document.getElementById('wordCount');
    if (originalCount) {
      originalCount.hidden = true;
      dictionaryCount = document.createElement('span');
      originalCount.after(dictionaryCount);
    }
    if (dictionary) {
      dictionary.classList.add('gostudy-classroom-dictionary');
      dictionary.querySelector('.menu-top h2').textContent = 'Словарь ученика';
      const oldList = dictionary.querySelector('#wordList');
      if (oldList) oldList.hidden = true;
      const training = dictionary.querySelector('#trainWords');
      if (training) training.hidden = true;
      const exportWords = dictionary.querySelector('#exportWords');
      if (exportWords) exportWords.hidden = true;
      if (wordForm) {
        const submit = wordForm.querySelector('button[type="submit"]');
        if (submit) submit.textContent = 'Добавить ученику';
      }
      const sections = document.createElement('div');
      sections.className = 'gostudy-classroom-dictionary-lists';
      for (const title of ['Сохранил ученик','Слова от преподавателя']) {
        const section = document.createElement('section');
        section.className = 'gostudy-teacher-words';
        const heading = document.createElement('h3');
        heading.textContent = title;
        section.append(heading,document.createElement('ul'));
        sections.append(section);
      }
      dictionary.append(sections);
      dictionaryLists = sections.querySelectorAll('ul');
    }
    const sourceButton = document.getElementById('saveSelected');
    const popup = document.getElementById('translationPop');
    const send = document.createElement('button');
    send.className = 'gostudy-classroom-send';
    send.type = 'button';
    send.textContent = 'Добавить ученику';
    const sendStatus = document.createElement('p');
    sendStatus.className = 'gostudy-classroom-send-status';
    sendStatus.setAttribute('role','status');
    if (popup && sourceButton) {
      popup.classList.add('gostudy-classroom-translation');
      sourceButton.style.setProperty('display','none','important');
      const entry = sourceButton.closest('.translation-entry');
      if (entry) entry.style.setProperty('display','block','important');
      const translation = document.getElementById('selectedMeaning');
      if (translation) {
        translation.style.setProperty('width','100%','important');
        translation.style.setProperty('writing-mode','horizontal-tb','important');
      }
      popup.append(send,sendStatus);
    }
    let student;
    let signature = '';
    let busy = false;
    let sending = false;

    function inlineAnswers() {
      content.querySelectorAll('.gostudy-student-answer').forEach(node => node.remove());
      const progress = student?.progress?.find(row => row.key === page.key);
      const values = progress?.answers || {};
      const groups = new Map();
      const controls = content.querySelectorAll('[data-q],[data-answer],[data-can],.gap-options input[type="radio"]');
      for (const control of controls) {
        const group = control.closest('.question,.gap-options');
        const key = control.dataset.q ? 'q'+control.dataset.q.replace(':','-') : control.dataset.answer || control.dataset.can || (group?.classList.contains('gap-options') ? group.id : '');
        if (!key || !Object.hasOwn(values,key)) continue;
        const value = values[key];
        if (value === '' || value === null || value === undefined) continue;
        const saved = groups.get(key);
        const chosen = control.type === 'radio' && (String(value)===control.value || String(value)===control.closest('.option')?.querySelector('.option-text,span')?.textContent?.trim());
        if (saved && !chosen) continue;
        const optionText = chosen ? control.closest('.option')?.querySelector('.option-text,span')?.textContent?.trim() : '';
        groups.set(key,{anchor:group || control,label:group?.querySelector('p')?.textContent?.trim() || control.getAttribute('aria-label') || control.placeholder || 'Задание '+(groups.size+1), value:optionText || answerText(value)});
      }
      answers.replaceChildren();
      if (!groups.size) {
        const empty = document.createElement('dd');
        empty.textContent = 'В этом разделе пока нет ответов.';
        answers.append(empty);
      }
      for (const {anchor,label,value} of groups.values()) {
        const note = document.createElement('span');
        note.className = 'gostudy-student-answer';
        note.textContent = 'Ответ ученика: '+value;
        anchor.after(note);
        const name = document.createElement('dt');
        const result = document.createElement('dd');
        name.textContent = label;
        result.textContent = value;
        answers.append(name,result);
      }
    }

    function render() {
      const count = wordItems(studentWords,student?.words);
      const assigned = wordItems(assignedWords,student?.assigned);
      if (dictionaryLists) {
        wordItems(dictionaryLists[0],student?.words,true);
        wordItems(dictionaryLists[1],student?.assigned,true);
      }
      if (dictionaryCount) dictionaryCount.textContent = count+assigned;
      summary.textContent = student ? (student.label || 'Ученик') + ' · Слова: '+count : 'Ученик';
      inlineAnswers();
    }

    async function refresh() {
      if (busy || document.hidden) return;
      if (!session) {
        panelStatus.textContent = 'Войдите в кабинет преподавателя, чтобы открыть данные ученика.';
        return;
      }
      busy = true;
      try {
        const response = await request('/rest/v1/rpc/gostudy_' + page.course + '_teacher_view',{method:'POST',body:{}},await token());
        if (!response.ok || !Array.isArray(response.data)) throw new Error('Данные ученика временно недоступны.');
        const selected = response.data.find(row => row.id===classroomStudent);
        const next = JSON.stringify(selected ?? null);
        student = selected;
        if (signature !== next) {
          signature = next;
          render();
        }
        panelStatus.textContent = student ? '' : 'Этот ученик не привязан к вашему аккаунту для этого курса.';
      } catch (error) {
        panelStatus.textContent = error.message;
      } finally { busy = false; }
    }

    async function sendWord(en,ru,status) {
      if (sending || !status) return false;
      if (!session) {
        const login = document.createElement('a');
        login.href = root.querySelector('a').href;
        login.textContent = 'Войти в кабинет преподавателя';
        status.replaceChildren('Для отправки слова войдите в GoStudy. ',login);
        return false;
      }
      if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(classroomStudent)) {
        status.textContent = 'Откройте урок через список уроков выбранного ученика.';
        return false;
      }
      if (/[а-яё]/i.test(en) && /[a-z]/i.test(ru) && !/[а-яё]/i.test(ru)) [en,ru] = [ru,en];
      if (!en || !ru) {
        status.textContent = 'Введите слово и перевод.';
        return false;
      }
      sending = true;
      send.disabled = true;
      status.textContent = 'Добавляем…';
      try {
        await assignClassroomWord(page.course,classroomStudent,en,ru);
        status.textContent = 'Слово добавлено ученику.';
        refresh();
        return true;
      } catch (error) {
        status.textContent = error.message;
        return false;
      } finally {
        sending = false;
        send.disabled = false;
      }
    }
    send.addEventListener('click',() => {
      const en = document.getElementById('selectedWord')?.textContent.trim() || '';
      const ru = document.getElementById('selectedMeaning')?.value.trim() || '';
      sendWord(en,ru,sendStatus);
    });
    if (wordForm) wordForm.onsubmit = async event => {
      event.preventDefault();
      const en = wordForm.querySelector('#newWord')?.value.trim() || '';
      const ru = wordForm.querySelector('#newMeaning')?.value.trim() || '';
      if (await sendWord(en,ru,dictionaryStatus)) {
        wordForm.reset();
        dictionaryStatus.textContent = 'Слово добавлено ученику.';
      }
    };

    function retainClassroomLinks(rootElement) {
      for (const link of rootElement.querySelectorAll('a[href]')) {
        const url = new URL(link.href,location.href);
        if (url.origin !== location.origin) continue;
        const filename = url.pathname.split('/').pop();
        if (classroomPages.get(filename)?.course === page.course) {
          link.href = classroomLink(filename+url.hash,classroomStudent);
        } else if (filename === cabinetPage) {
          link.href = root.querySelector('a').href;
          link.textContent = '← К урокам ученика';
        }
      }
    }
    retainClassroomLinks(document);
    new MutationObserver(() => {
      retainClassroomLinks(content);
      inlineAnswers();
    }).observe(content,{childList:true});
    render();
    refresh();
    if (session) {
      const poll = setInterval(refresh,3500);
      window.addEventListener('pagehide',event => { if (!event.persisted) clearInterval(poll); });
      document.addEventListener('visibilitychange',refresh);
    }
  }

  function mountTeacher() {
    window.GoStudyTeacherAuth={token,request,userId:()=>session?.user?.id};
    const login = document.getElementById('teacher-login');
    const dashboard = document.getElementById('teacher-dashboard');
    const message = document.getElementById('teacher-status');
    const studentPicker = document.getElementById('teacher-student');
    const wordForm = document.getElementById('teacher-word');
    const answerList = document.getElementById('teacher-answers');
    const studentWords = document.getElementById('teacher-student-words');
    const assignedWords = document.getElementById('teacher-assigned-words');
    const lessonLabels = new Map([
      ['gostudy-art-b1-05-v1','Урок 5 · Can We Save the Past?'],
      ['gostudy-art-b1-05-homework-v1','Домашнее задание 5 · Can We Save the Past?'],
      ['gostudy-art-b1-06-v1','Урок 6 · Which Mural Belongs Here?'],
      ['gostudy-art-b1-06-homework-v1','Домашнее задание 6 · Which Mural Belongs Here?'],
      ['gostudy-travel-disruptions-b2-v1','Урок 1 · When the trip goes off plan'],
      ['gostudy-sports-b2-football-academies-04-v1','Урок 04 · Football Academies'],
      ['gostudy-sports-b2-football-academies-04-homework-v1',"Домашняя 04 · Academy Director's Report"],
      ['gostudy-travel-b2-02-v1','Урок 2 · The case of the missing suitcase'],
      ['gostudy-travel-b2-03-v1','Урок 3 · A Room That Wasn’t There'],
      ['gostudy-travel-b2-04-v1','Урок 4 · The Last Connection'],
      ['gostudy-country-house-a2-03-v1','Урок 3 · Before the Rain Comes'],
      ['gostudy-country-house-a2-03-homework-v1','Домашка 3 · Sunday at the Cottage'],
      ['gostudy-tiktok-a2-v1','Урок · One More Video?'],
      ['gostudy-tiktok-a2-homework-v1','Домашнее задание · TikTok A2'],
      ['gostudy-travel-a2plus-v1','Урок 1 · A weekend away'],
      ['gostudy-travel-a2plus-homework-v1','Домашка 1'],
      ['gostudy-travel-a2plus-02-v1','Урок 2 · A day out in York'],
      ['gostudy-travel-a2plus-02-homework-v1','Домашка 2'],
      ['gostudy-travel-a2plus-03-v1','Урок 3 · A day by the sea'],
      ['gostudy-travel-a2plus-03-homework-v1','Домашка 3'],
      ['gostudy-travel-a2plus-04-v1','Урок 4 · The train is late'],
      ['gostudy-travel-a2plus-04-homework-v1','Домашка 4'],
      ['gostudy-finance-b1-v1','Урок 1 · Money moves'],
      ['gostudy-finance-b1-homework-v1','Домашка 1 · Finance B1'],
      ['gostudy-finance-b1-02-v1','Урок 2 · Where did my money go?'],
      ['gostudy-finance-b1-02-homework-v1','Домашка 2 · Finance B1'],
      ['gostudy-feed-b2-v1','Урок 1 · Feed B2'],
      ['gostudy-feed-b2-02-v1','Урок 2 · Feed B2'],
      ['gostudy-feed-b2-02-homework-v1','Домашка 2 · Feed B2'],
      ['gostudy-feed-b2-03-v1','Урок 3 · Feed B2'],
      ['gostudy-feed-b2-03-homework-v1','Домашка 3 · Feed B2'],
      ['gostudy-feed-b2-04-v1','Урок 4 · A real photo, a false story'],
      ['gostudy-feed-b2-04-homework-v1','Домашка 4 · Feed B2'],
      ['gostudy-feed-b2-korean-wave-20261118-v1','Урок 5 · Korean Wave: Who Influences Whom?'],
      ['gostudy-first-sales-c1-v1','Урок 1 · Your First Sales Interview'],
      ['gostudy-first-sales-c1-homework-v1','Домашка 1 · First Sales C1'],
      ['gostudy-first-sales-c1-02-v1','Урок 2 · Your First Discovery Call'],
      ['gostudy-first-sales-c1-02-homework-v1','Домашка 2 · First Sales C1'],
      ['gostudy-pharma-c1-v1','Урок 1 · Beyond the launch'],
      ['gostudy-pharma-c1-02-v1','Урок 2 · From feedback to strategy'],
      ['gostudy-pharma-c1-02-homework-v1','Домашка 2 · Pharma C1'],
      ['gostudy-pharma-c1-03-v1','Урок 3 · Can AI Help Doctors Spot Cancer?'],
      ['gostudy-pharma-c1-03-homework-v1','Домашка 3 · Pharma C1'],
      ['gostudy-pharma-c1-ai-evidence-20261118-v1','Урок 4 · Can AI Really Invent New Medicines?'],
    ]);
    const lesson4Labels = {
      hwRead1:'Что делала Элла?', hwRead2:'Проблема с поездом в 10:45', hwRead3:'Почему решили подождать?',
      hwListen1:'Новое время отправления', hwListen2:'Номер платформы', hwListen3:'Место встречи',
      hwG1:'I … on the platform', hwG2:'The assistant … us', hwG3:'They … for the platform',
    };
    const finance2Labels = {hwRead1:'Какой платёж проверила Миа?',hwRead2:'Где она нашла название приложения?',hwRead3:'Зачем Миа связалась с поддержкой?',hwListen1:'Сумма списания',hwListen2:'Когда закончился пробный период?',hwListen3:'Что Сэм уже сделал?',hwG1:'I … the statement yesterday',hwG2:'They … yet',hwG3:'She … it last Friday',hwG4:'We … support'};
    const discoveryLabels = {
      'q1-0':'Вопрос о процессе напоминаний','q1-1':'Вопрос о масштабе проблемы','q1-2':'Кто принимает решение',
      'q2-0':'Что уже известно','q2-1':'Что уточнить про интеграцию','q0-0':'Аудио · первоначальная гипотеза',
      'q0-1':'Аудио · ежедневная проблема','q0-2':'Аудио · почему без прогноза','q0-3':'Аудио · следующий шаг',
      'q3-0':'Возражение · у нас уже есть календарь','q3-1':'Возражение · нет времени на демо',
      salesQuestion:'Вопрос для Джордана',salesObjection:'Ответ на возражение',salesCallNotes:'Заметки со звонка',salesDebrief:'Ответ на собеседовании',
    };
    const discoveryHomeworkLabels = {
      'q0-0':'Масштаб проблемы','q0-1':'Возражение о календаре','q0-2':'Следующий шаг',
      'q1-0':'Итог разговора','q1-1':'Конкретная договорённость',salesFollowUp:'Письмо после звонка',salesIntegration:'Что проверить перед интеграцией',
    };
    const pharmaThreeLabels = {"q0-0":"What does the speaker suggest before a wider launch?","q0-1":"Why might the Swedish results differ at this hospital?","q0-2":"Which outcomes does the speaker want to track?","q1-0":"What changed in the AI-supported group?","q1-1":"What does the 44% figure describe?","q1-2":"What could a hospital reasonably ask next?","q2-0":"What does 6.4 versus 5.0 per 1,000 show?","q2-1":"Which headline best fits the evidence?","pharmaPilot":"Решение о пробном запуске","pharmaHeadline":"Заголовок о результатах"};
    const pharmaThreeHomeworkLabels = {"q0-0":"What is the role of AI in the Swedish trial?","q0-1":"What can we say about 44%?","q0-2":"What would a sensible local pilot track?","q1-0":"Which line is suitable for a report?","q1-1":"A patient asks who reviews the scan. Which reply is clearest?"};
    const financeCourse = 'business_ai_finance';
    const generalB2 = 'general_english_b2';
    const placement = 'english_placement';
    const apartmentLesson = {
      number:2, title:'How to Book an Apartment', lesson:'alla-apartment-a2-02.html',
      lessonKey:'gostudy-alla-apartment-a2-20261129-v1',
      homework:'my-trip-to-vietnam-a2-homework.html', homeworkTitle:'My Trip to Vietnam',
      homeworkKey:'gostudy-vietnam-a2-homework-20261118-v1',
    };
    const financeLesson = 'business-ai-finance-b2-02.html';
    const legacyTeacherCourses = new Set(['art_b1','ielts_reading','sweden_a2']);
    const teacherCatalog = {...classroomCatalog,
      general_english_a1:{name:'General English · A1',lessons:[{number:1,title:'First Meetings',lesson:'general-english-a1-01.html',lessonKey:'gostudy-general-english-a1-01-v1'}]},
      engineering_c1:{name:'Engineering English · C1',lessons:[{number:1,title:'AI in wind turbines and satellites',lesson:'engineering-c1-01.html',lessonKey:'gostudy-engineering-c1-01-v1'}]},
      art_b1:{name:'Art & Mosaics · B1',lessons:[{title:'Small pieces, big ideas',lesson:'art-mosaics-b1.html',homework:'art-b1-homework.html'},{title:'Every picture has a story',lesson:'art-b1-02.html',homework:'art-b1-02-homework.html'},{title:'The Gallery Makeover',lesson:'art-b1-03.html',lessonKey:'gostudy-art-b1-03-v1',homework:'art-b1-03-homework.html',homeworkKey:'gostudy-art-b1-03-homework-v1'},{number:4,title:'The Story Behind the Mosaic',lesson:'art-b1-04.html',lessonKey:'gostudy-art-b1-04-v1',homework:'art-b1-04-homework.html',homeworkKey:'gostudy-art-b1-04-homework-v1'},{number:5,title:'Can We Save the Past?',lesson:'art-b1-05.html',lessonKey:'gostudy-art-b1-05-v1',homework:'art-b1-05-homework.html',homeworkKey:'gostudy-art-b1-05-homework-v1'},{number:6,title:'Which Mural Belongs Here?',lesson:'art-b1-06.html',lessonKey:'gostudy-art-b1-06-v1',homework:'art-b1-06-homework.html',homeworkKey:'gostudy-art-b1-06-homework-v1'},{number:7,title:'Up Close, From Far Away',lesson:'art-b1-07.html',lessonKey:'gostudy-art-b1-07-v1',homework:'art-b1-06-homework.html',homeworkKey:'gostudy-art-b1-06-homework-v1'}]},
      ielts_reading:{name:'IELTS Reading',lessons:[{title:'IELTS Reading · Lesson 1',lesson:'ielts-reading-01.html',homework:'ielts-reading-01-homework.html'},{number:4,title:'IELTS Academic Reading 04',lesson:'ielts-reading-04.html'}]},
      sweden_a2:{name:'Sweden · A2',lessons:[{number:2,title:'Your First Full Day in Stockholm',lesson:'sweden-a2-02-michael.html',lessonKey:'gostudy-sweden-a2-02-michael-v1',homework:'sweden-a2-02-michael-homework.html',homeworkKey:'gostudy-sweden-a2-02-michael-homework-v1'}]},
      [placement]:{name:'My Trip to Vietnam · A2',lessons:[{title:'English Placement Test',lesson:'english-placement.html'},{title:'My Trip to Vietnam',lesson:'my-trip-to-vietnam-a2.html',lessonKey:'gostudy-vietnam-a2-20261118-v1',homework:'my-trip-to-vietnam-a2-homework.html',homeworkKey:'gostudy-vietnam-a2-homework-20261118-v1'}]},
      [generalB2]:{name:'General English B2',lessons:[{title:'The Hidden Cost of Convenience',lesson:'general-english-b2-01.html',lessonKey:'gostudy-general-english-b2-01-v2',homework:'general-english-b2-01.html#homework'},{number:2,title:'Could a Favourite Holiday Destination Become Home?',lesson:'general-english-b2-02.html',lessonKey:'gostudy-general-english-b2-02-v1',homework:'general-english-b2-02-homework.html'}]},
      [financeCourse]:{
      name:'AI in Finance · B2',
      lessons:[{title:'AI in Finance · Lesson 2',lesson:financeLesson,homework:'business-ai-finance-b2-02-homework.html'}],
    }};
    const courses = new Map(Object.entries(teacherCatalog).filter(([id])=>activeCabinetCourses.has(id.replaceAll('_','-'))).map(([id,course]) => [id,course.name]));
    const withoutCourse = 'without_course';
    const addStudent = document.getElementById('teacher-add-student');
    const addStudentForm = addStudent?.querySelector('form');
    const addStudentStatus = document.getElementById('teacher-add-student-status');
    if (addStudentForm) {
      for (const [id,name] of courses) {
        if (id === 'engineering_c1' || id === financeCourse || id === generalB2 || id === placement || ['country_house','business_ai','general_english_b1','general_english_b1_stories'].includes(id)) continue;
        const option = document.createElement('option');
        option.value = id;
        option.textContent = name;
        addStudentForm.elements.course.append(option);
      }
      const button = addStudentForm.querySelector('button[type="submit"]');
      const courseSelect = addStudentForm.elements.course;
      const updateButton = () => {
        button.textContent = courseSelect.value ? 'Создать аккаунт и назначить курс' : 'Создать аккаунт';
      };
      courseSelect.addEventListener('change',updateButton);
      addStudentForm.addEventListener('submit',async event => {
        event.preventDefault();
        const displayName = addStudentForm.elements.displayName?.value.trim() || '';
        const email = addStudentForm.elements.email.value.trim();
        const password = addStudentForm.elements.password.value;
        const course = courseSelect.value || null;
        button.disabled = true;
        addStudentStatus.textContent = course ? 'Создаём аккаунт и назначаем курс…' : 'Создаём личный кабинет…';
        try {
          const result = await request('/functions/v1/gostudy-add-student',{method:'POST',body:{email,password,course,...(displayName ? {displayName} : {})}},await token());
          if (!result.ok || result.data?.ok !== true) throw new Error(result.data?.error || 'Не удалось добавить ученика.');
          addStudentForm.reset();
          updateButton();
          addStudentStatus.textContent = course
            ? 'Курс назначен. Ученику можно отправить общую ссылку на вход.'
            : 'Личный кабинет создан. Ученику можно отправить общую ссылку на вход.';
          loginsCheckedAt = 0;
          refresh();
        } catch(error) {
          addStudentStatus.textContent = error.message;
        } finally { button.disabled = false; }
      });
    }
    const rosterByCourse = new Map();
    let centralAssignments = new Map();
    let students = [];
    let studentEmails = new Map();
    let studentNames = new Map();
    let loginsCheckedAt = 0;
    let signature = '';
    let busy = false;
    let pollTimer;
    const studentSearch = document.getElementById('teacher-student-search');
    const studentList = document.getElementById('teacher-student-list');
    const profile = document.getElementById('teacher-profile');
    const profileContent = document.getElementById('teacher-profile-content');
    const profileEmpty = document.getElementById('teacher-profile-empty');
    const homeworkLink = document.getElementById('teacher-current-homework');
    const homeworkEmpty = document.getElementById('teacher-homework-empty');
    const homeworkAnswers = document.getElementById('teacher-homework-answers');
    const homeworkTitle = document.getElementById('teacher-homework-title');
    const cabinetSettings = new Map();
    let homeworkRenderId = 0;

    function loadCabinetSettings(path) {
      if (!cabinetSettings.has(path)) {
        const pending = fetch(path).then(response => {
          if (!response.ok) throw Error('Не удалось прочитать кабинет ученика.');
          return response.text();
        }).then(html => {
          const cabinet = new DOMParser().parseFromString(html, 'text/html');
          return json(cabinet.getElementById('cabinet-settings')?.textContent);
        }).catch(error => {
          cabinetSettings.delete(path);
          throw error;
        });
        cabinetSettings.set(path, pending);
      }
      return cabinetSettings.get(path);
    }

    function showHomework(selection, path, title) {
      if (studentPicker.value !== selection) return;
      const student = students.find(row => row.selection === selection);
      const href = student && path ? classroomLink(path, student.id) : null;
      const links = [homeworkLink, document.querySelector('[data-teacher-homework-link]')].filter(Boolean);
      for (const link of links) {
        if (href && link.getAttribute('href') !== href) link.href = href;
        if (!href) link.removeAttribute('href');
        link.hidden = !href;
      }
      if (homeworkTitle) {
        if (homeworkTitle.textContent !== (title || '')) homeworkTitle.textContent = title || '';
        homeworkTitle.hidden = !href || !title;
      }
      homeworkEmpty.textContent = 'Домашняя работа пока не назначена.';
      homeworkEmpty.hidden = !!href;
    }

    window.GoStudyTeacherAuth.showHomework = showHomework;
    const tabs = [...profile.querySelectorAll('[role="tab"]')];
    const roster = document.getElementById('teacher-roster');
    const mobilePicker = document.getElementById('teacher-mobile-picker');
    const rosterSheet = document.getElementById('teacher-roster-sheet');
    const narrow = matchMedia('(max-width: 760px)');
    const rosterAnchor = document.createComment('teacher roster');
    roster.before(rosterAnchor);

    mobilePicker.addEventListener('click', () => {
      rosterSheet.append(roster);
      rosterSheet.showModal();
      studentSearch.focus();
    });
    rosterSheet.addEventListener('close', () => {
      rosterAnchor.after(roster);
      if (narrow.matches) mobilePicker.focus();
    });
    rosterSheet.addEventListener('click', event => {
      if (event.target === rosterSheet) rosterSheet.close();
    });
    narrow.addEventListener('change', event => {
      if (!event.matches && rosterSheet.open) rosterSheet.close();
    });

    function selectTab(selected) {
      for (const tab of tabs) {
        const active = tab === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      }
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', event => {
        const nextIndex = {
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        }[event.key];
        if (nextIndex === undefined) return;
        event.preventDefault();
        selectTab(tabs[nextIndex]);
        tabs[nextIndex].focus();
      });
    });

    function activeCatalog(student) {
      const catalog = teacherCatalog[student.course];
      const central=student.centralAssignment;
      if(catalog&&central){
        const lessons=student.travelPlanAssigned ? [...catalog.lessons,travelPlanLesson] : catalog.lessons;
        const existing=lessons.find(lesson=>lesson.lesson.split(/[?#]/)[0]===central.lesson);
        const active={...existing,title:central.title,lesson:central.lesson,
          homework:central.homework,homeworkTitle:central.homeworkTitle};
        return {...catalog,lessons:[...lessons.filter(lesson=>lesson!==existing),active]};
      }
      if(catalog && student.course==='art_b1'){
        // A catalog release alone must not switch the teacher's classroom link.
        const entry=catalog.lessons.find(lesson=>lesson.lesson===student.artLessonPath)
          || catalog.lessons.find(lesson=>lesson.lesson==='art-b1-06.html');
        if(entry)return {...catalog,lessons:[...catalog.lessons.filter(lesson=>lesson!==entry),entry]};
      }
      const assigned = student.travelPlanAssigned ? travelPlanLesson : student.swedenLesson || student.placementLesson;
      return assigned ? {...catalog,lessons:[...catalog.lessons,assigned]} : catalog;
    }

    function rosterStudentLabel(student) {
      const storedName = (typeof student.displayName === 'string' && student.displayName.trim()) ||
        (typeof student.label === 'string' ? student.label.trim() : '');
      const email = typeof student.email === 'string' ? student.email.trim() : '';
      return storedName && storedName.toLowerCase() !== email.toLowerCase() &&
        !/^[^\s@]+@[^\s@]+$/.test(storedName) ? storedName : 'Ученик';
    }

    function renderStudentList() {
      if (!studentList) return;
      const query = studentSearch.value.trim().toLowerCase();
      studentList.replaceChildren();
      const count = document.getElementById('teacher-student-count');
      if (count) count.textContent = 'Количество учеников '+new Set(students.map(student=>student.id)).size;
      for (const student of students) {
        const email = typeof student.email === 'string' ? student.email.trim() : '';
        const label = rosterStudentLabel(student);
        const catalog = activeCatalog(student);
        const course = catalog?.name || 'Без курса';
        if (!(label+' '+email+' '+course).toLowerCase().includes(query)) continue;
        const row = document.createElement('div');
        row.className = 'teacher-student-row';
        const avatar = document.createElement('span');
        avatar.className = 'teacher-avatar';
        avatar.setAttribute('aria-hidden','true');
        avatar.textContent = label.slice(0,1).toUpperCase();
        const info = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = label;
        info.className = 'teacher-student-identity';
        info.append(name);
        if (email) {
          const subtitle = document.createElement('small');
          subtitle.className = 'teacher-student-email';
          subtitle.textContent = email;
          info.append(subtitle);
        }
        row.append(avatar,info);
        if (catalog) {
          const enter = document.createElement('a');
          enter.className = 'teacher-enter-class';
          enter.href = classroomLink(catalog.lessons.at(-1).lesson,student.id);
          enter.textContent = '→ Войти в класс';
          row.append(enter);
        } else {
          const noCourse = document.createElement('small');
          noCourse.className = 'teacher-student-no-course';
          noCourse.textContent = course;
          row.append(noCourse);
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'teacher-student-profile';
        button.setAttribute('aria-label','Карточка ученика · '+(label === 'Ученик' && email ? email : label));
        button.textContent = 'Открыть';
        button.dataset.selection = student.selection;
        button.setAttribute('aria-pressed', String(studentPicker.value === student.selection));
        button.onclick = () => {
          studentPicker.value = student.selection;
          selectTab(tabs[0]);
          renderStudent();
          if (rosterSheet.open) {
            rosterSheet.close();
          } else {
            const selected = [...studentList.querySelectorAll('button[data-selection]')]
              .find(item => item.dataset.selection === student.selection);
            selected?.focus({preventScroll:true});
          }
        };
        row.append(button);
        studentList.append(row);
      }
      if (!studentList.childElementCount) studentList.textContent = query ? 'Никого не нашли.' : 'Список пока пуст.';
    }
    if (studentSearch) studentSearch.oninput = renderStudentList;

    function renderStudent() {
      renderStudentList();
      const student = students.find(row => row.selection === studentPicker.value);
      document.getElementById('teacher-profile-name').textContent = student ? rosterStudentLabel(student) : 'Карточка ученика';
      mobilePicker.firstElementChild.textContent = student ? rosterStudentLabel(student) : 'Выбрать ученика';
      profileContent.hidden = !student;
      profileEmpty.hidden = !!student;
      wordForm.hidden = !student || student.course === withoutCourse || student.course === financeCourse || student.course === generalB2 || student.course === placement || ['travel_b2','art_b1','ielts_reading','sweden_a2','country_house','business_ai','general_english_b1','general_english_b1_stories','sports_b2','engineering_c1'].includes(student.course);
      wordItems(studentWords, student?.words);
      wordItems(assignedWords, student?.assigned);
      const classroom = document.getElementById('teacher-classroom');
      const catalog = student && activeCatalog(student);
      classroom.hidden = !catalog;
      const heading = document.getElementById('teacher-classroom-title');
      const lessonList = document.getElementById('teacher-classroom-lessons');
      heading.textContent = catalog ? 'Класс · '+catalog.name : '';
      lessonList.replaceChildren(...(catalog?.lessons.slice(-1) || []).map((lesson,index) => {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = classroomLink(lesson.lesson,student.id);
        link.textContent = 'Урок '+(lesson.number || catalog.lessons.length)+' · '+lesson.title;
        row.append(link);
        const homework = document.createElement('a');
        homework.dataset.teacherHomeworkLink = '';
        homework.textContent = 'Домашнее задание';
        homework.hidden = true;
        row.append(homework);
        return row;
      }));
      const active = catalog?.lessons.at(-1);
      const renderId = ++homeworkRenderId;
      const destination = student && destinations.get(student.course.replaceAll('_','-'));
      const hasLessonSelection = student?.course === financeCourse || student?.course === 'art_b1';
      const showDefault = () => showHomework(student?.selection || '', active?.homework, active?.homeworkTitle || active?.title);
      if (!destination || student.centralAssignment || student.travelPlanAssigned || student.swedenLesson || hasLessonSelection) {
        showDefault();
      } else {
        const selection = student.selection;
        showHomework(selection, null);
        homeworkEmpty.textContent = 'Проверяем домашнюю работу…';
        loadCabinetSettings(destination.path).then(settings => {
          if (homeworkRenderId !== renderId) return;
          if (!settings || typeof settings.homework !== 'string') return showDefault();
          showHomework(selection, settings.homework, settings.homeworkTitle || settings.title);
        }).catch(() => {
          if (homeworkRenderId === renderId && studentPicker.value === selection) homeworkEmpty.textContent = 'Не удалось проверить домашнюю работу. Обновите страницу.';
        });
      }
      const current = document.getElementById('teacher-current-lesson');
      if (current) {
        current.replaceChildren();
        if (active) {
          const label = document.createElement('p');
          label.textContent = 'Текущий урок';
          const title = document.createElement('h3');
          title.textContent = active.title;
          const actions = document.createElement('div');
          actions.className = 'home-actions';
          const link = document.createElement('a');
          link.href = classroomLink(active.lesson, student.id);
          link.textContent = 'Войти в класс';
          link.className = 'home-primary';
          actions.append(link);
          current.append(label,title,actions);
        }
      }
      answerList.replaceChildren();
      homeworkAnswers.replaceChildren();
      for (const [key,label] of lessonLabels) {
        const progress = student?.progress?.find(row => row.key === key);
        if (!progress) continue;
        const answers = Object.entries(progress.answers || {}).filter(([,value]) => value !== '' && value !== null);
        if (!answers.length) continue;
        const group = document.createElement('details');
        group.open = true;
        const title = document.createElement('summary');
        title.textContent = label + ' · ' + answers.length;
        const list = document.createElement('dl');
        for (const [id,value] of answers) {
          const question = document.createElement('dt');
          const answer = document.createElement('dd');
          question.textContent = (key==='gostudy-travel-a2plus-04-v1' && lesson4Labels[id]) || (key==='gostudy-finance-b1-02-v1' && finance2Labels[id]) || (key==='gostudy-first-sales-c1-02-v1' && discoveryLabels[id]) || (key==='gostudy-first-sales-c1-02-homework-v1' && discoveryHomeworkLabels[id]) || (key==='gostudy-pharma-c1-03-v1' && pharmaThreeLabels[id]) || (key==='gostudy-pharma-c1-03-homework-v1' && pharmaThreeHomeworkLabels[id]) || id;
          answer.textContent = answerText(value);
          list.append(question,answer);
        }
        group.append(title,list);
        const target = key.includes('homework') ? homeworkAnswers : answerList;
        target.append(group);
      }
      if (!homeworkAnswers.childElementCount) homeworkAnswers.textContent = student?.course === placement && active?.homework
        ? 'Ответы доступны на странице домашней работы.'
        : 'Пока нет сохранённых ответов.';
      if (!answerList.childElementCount) answerList.textContent = student?.course === placement
        ? 'Ответы доступны в общей комнате урока.'
        : student?.course === withoutCourse ? 'Курс пока не назначен.'
        : 'Ответы появятся, когда ученица войдёт и синхронизирует урок.';
    }
    function setSignedIn() {
      login.hidden = !!session;
      dashboard.hidden = !session;
    }
    async function refresh() {
      if (!session || busy || document.hidden) return;
      busy = true;
      try {
        const access = await token();
        const roles = await request('/rest/v1/rpc/gostudy_my_destinations',{method:'POST',body:{}},access);
        const destinations = roles.ok && Array.isArray(roles.data) ? roles.data : [];
        const canProvision = destinations.some(row => row.course === 'teacher');
        const assignedOnly = !canProvision && destinations.some(row => row.course === 'teacher-assigned');
        if (addStudent) addStudent.hidden = !canProvision;
        const lookupDirectory = async () => {
          if (!canProvision) {
            studentEmails.clear();
            studentNames.clear();
            rosterByCourse.delete(withoutCourse);
            loginsCheckedAt = 0;
            return;
          }
          if (Date.now() - loginsCheckedAt < 30_000) return;
          const readDirectory = rpc => request('/rest/v1/rpc/'+rpc,{method:'POST',body:{}},access);
          const response = await readDirectory('gostudy_teacher_student_directory');
          let accounts, without;
          if (response.ok && Array.isArray(response.data)) {
            accounts = response.data;
            without = accounts.filter(row=>row.without_course === true);
          } else if (response.status === 404) {
            // Older installations still have the two initial ownership-checked reads.
            const [oldAssigned,oldWithout] = await Promise.all([
              readDirectory('gostudy_teacher_student_emails'),readDirectory('gostudy_students_without_course'),
            ]);
            if (!oldAssigned.ok || !Array.isArray(oldAssigned.data) || !oldWithout.ok || !Array.isArray(oldWithout.data))
              throw new Error('Не удалось загрузить список учеников.');
            accounts = [...oldAssigned.data,...oldWithout.data];
            without = oldWithout.data;
          } else throw new Error('Не удалось загрузить список учеников.');
          studentEmails = new Map(accounts.map(row=>[row.id,row.email]));
          studentNames = new Map(accounts.filter(row=>typeof row.display_name === 'string').map(row=>[row.id,row.display_name]));
          rosterByCourse.set(withoutCourse,without.map(row=>({
            id:row.id,label:row.email,email:row.email,displayName:studentNames.get(row.id),
            course:withoutCourse,selection:withoutCourse+':'+row.id,
          })));
          loginsCheckedAt = Date.now();
        };
        const availableCourses = assignedOnly ? [[placement,courses.get(placement)]] : courses;
        const readCentralAssignments = async () => {
          if(!window.FluenviaAssignmentReader||!canProvision)return;
          // One RLS-protected batch read, not a separate request for every student.
          const query=new URLSearchParams({
            select:'lesson_path,title,homework_path,homework_title,label,aria_label,duration,gostudy_classroom_rooms!inner(student_id,course,teacher_id)',
            'gostudy_classroom_rooms.teacher_id':'eq.'+session.user.id
          });
          const response=await request('/rest/v1/gostudy_cabinet_assignments?'+query,{},access);
          if(!response.ok||!Array.isArray(response.data))throw Error('Не удалось загрузить назначения.');
          const next=new Map();
          for(const row of response.data){
            const room=row.gostudy_classroom_rooms;
            if(!room?.student_id||!room.course||room.teacher_id!==session.user.id)continue;
            const patch=window.FluenviaAssignmentReader.fixedPatch({...row,source:'cabinet_assignment'});
            const key=room.course.replaceAll('-','_')+':'+room.student_id;
            if(next.has(key))throw Error('Неоднозначное назначение.');
            next.set(key,patch);
          }
          centralAssignments=next;
        };
        const lookups = [lookupDirectory(),...(canProvision ? [readCentralAssignments()] : [])];
        const results = await Promise.allSettled([...lookups,...Array.from(availableCourses, async ([course,label]) => {
          if (course === financeCourse) {
            const response = await request('/rest/v1/gostudy_finance_room?select=student_id&teacher_id=eq.' + encodeURIComponent(session.user.id), {}, access);
            if (!response.ok || !Array.isArray(response.data)) throw new Error(label);
            rosterByCourse.set(course, response.data.map(row => ({
              id:row.student_id, label:'Михаил', course, selection:course+':'+row.student_id,
            })));
            return;
          }
          if (course === generalB2 || course === placement || course === 'sports_b2' || course === 'engineering_c1') {
            const query = new URLSearchParams({select:'student_id,student_label',course:'eq.'+course.replaceAll('_','-')});
            if (course === placement) query.set('student_id','neq.'+session.user.id);
            else query.set('teacher_id','eq.'+session.user.id);
            const response = await request('/rest/v1/gostudy_classroom_rooms?'+query, {}, access);
            if (!response.ok || !Array.isArray(response.data)) throw new Error(label);
            const published = course === placement && response.data.length
              ? await request('/rest/v1/gostudy_private_lessons?select=student_id&slug=eq.alla-apartment-a2-02&published=eq.true', {}, access).catch(() => null)
              : null;
            const apartmentStudent = published?.ok && published.data?.[0]?.student_id;
            rosterByCourse.set(course,response.data.map(row=>({
              id:row.student_id,label:row.student_label,course,selection:course+':'+row.student_id,
              placementLesson:row.student_id === apartmentStudent ? apartmentLesson : undefined,
            })));
            return;
          }
          const rpc = legacyTeacherCourses.has(course) ? 'gostudy_legacy_teacher_view' : 'gostudy_' + course + '_teacher_view';
          const body = legacyTeacherCourses.has(course) ? {p_course:course} : {};
          const response = await request('/rest/v1/rpc/'+rpc, {method:'POST',body}, access);
          if (!response.ok || !Array.isArray(response.data)) throw new Error(label);
          const travelPlan = course === 'travel_a2' && response.data.length
            ? await assignedTravelPlanStudents(access, {teacher_id:'eq.'+session.user.id}).catch(() => null)
            : null;
          let artAssignments;
          if (course === 'art_b1' && response.data.length) {
            const query = new URLSearchParams({select:'student_id,lesson_path',teacher_id:'eq.'+session.user.id});
            const selection = await request('/rest/v1/gostudy_art_lesson_selection?'+query, {}, access).catch(()=>null);
            if(selection?.ok && Array.isArray(selection.data)){
              artAssignments = new Map(selection.data.map(row=>[row.student_id,row.lesson_path]));
            }
          }
          let swedenAssignments;
          if (course === 'sweden_a2' && response.data.length) {
            const query = new URLSearchParams({select:'student_id,lesson_path',teacher_id:'eq.'+session.user.id});
            const selection = await request('/rest/v1/gostudy_sweden_lesson_selection?'+query, {}, access);
            if (selection.ok && Array.isArray(selection.data)) {
              swedenAssignments = new Set(selection.data.filter(row=>row.lesson_path === 'sweden-a2-03.html').map(row=>row.student_id));
            }
          }
          rosterByCourse.set(course, response.data.map(row => ({
            ...row,course,selection:course+':'+row.id,
            travelPlanAssigned:travelPlan?.has(row.id) || undefined,
            artLessonPath:artAssignments?.get(row.id),
            swedenLesson:swedenAssignments?.has(row.id) ? {
              number:3,title:'A Day Trip from Stockholm',lesson:'sweden-a2-03.html',homework:'sweden-a2-03-homework.html'
            } : undefined,
          })));
        })]);
        const roster = Array.from(courses.keys()).flatMap(course => (rosterByCourse.get(course) || []).map(row => ({...row,email:canProvision ? studentEmails.get(row.id) : undefined,displayName:canProvision ? studentNames.get(row.id) : undefined,centralAssignment:centralAssignments.get(row.selection)})));
        const assigned = new Set(roster.map(student=>student.id));
        if (canProvision) roster.push(...(rosterByCourse.get(withoutCourse) || []).filter(student=>!assigned.has(student.id)));
        const next = JSON.stringify(roster);
        if (signature !== next) {
          const selected = studentPicker.value || new URLSearchParams(location.search).get('selected');
          signature = next;
          students = roster;
          studentPicker.replaceChildren(...students.map(student => {
            const option = document.createElement('option');
            option.value = student.selection;
            option.textContent = rosterStudentLabel(student)+' · '+(courses.get(student.course) || 'Без курса');
            return option;
          }));
          if (students.some(student => student.selection === selected)) studentPicker.value = selected;
          renderStudent();
        }
        message.textContent = results.some(result => result.status === 'rejected') ? 'Часть данных пока недоступна.' : students.length ? 'Ответы обновляются автоматически.' : 'К этому аккаунту пока не привязаны ученики.';
      } catch(error) { message.textContent = error.message; }
      finally { busy = false; }
    }
    function startPolling() {
      clearInterval(pollTimer);
      refresh();
      pollTimer = setInterval(refresh, 3500);
    }
    login.addEventListener('submit', async event => {
      event.preventDefault();
      const button = login.querySelector('button');
      const password = login.elements.password.value;
      login.elements.password.value = '';
      button.disabled = true;
      message.textContent = 'Входим…';
      try {
        const result = await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:login.elements.email.value.trim(),password}});
        if (!result.ok) throw new Error('Не удалось войти. Проверьте почту и пароль.');
        const roles = await request('/rest/v1/rpc/gostudy_my_destinations',{method:'POST',body:{}},result.data.access_token);
        if (!roles.ok || !roles.data?.some(row=>row.course==='teacher' || row.course==='teacher-assigned')) throw Error('У аккаунта нет доступа к кабинету преподавателя.');
        saveSession(result.data,true);
        setSignedIn();
        startPolling();
      } catch(error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    });
    studentPicker.onchange = renderStudent;
    wordForm.addEventListener('submit', async event => {
      event.preventDefault();
      const button = wordForm.querySelector('button');
      const status = document.getElementById('teacher-word-status');
      button.disabled = true;
      try {
        const student = students.find(row => row.selection === studentPicker.value);
        if (!student || !courses.has(student.course)) throw new Error('Выберите ученика.');
        await assignClassroomWord(student.course,student.id,wordForm.elements.en.value.trim(),wordForm.elements.ru.value.trim());
        wordForm.reset();
        status.textContent = 'Слово добавлено.';
        refresh();
      } catch(error) { status.textContent = error.message; }
      finally { button.disabled = false; }
    });
    document.getElementById('teacher-signout').onclick = () => {
      localStorage.removeItem(teacherSessionKey);
      if (savedSession()?.user.id === session?.user.id) localStorage.removeItem(rememberedKey);
      storeTabSession(null);
      location.reload();
    };
    setSignedIn();
    if (session) startPolling();
  }

  function mountLessonHeader() {
    const oldHeader = document.querySelector('header');
    if (!oldHeader) return;
    // Some protected lessons (including B1 Stories) already ship the approved
    // shared header. Do not hide it and append a competing legacy header.
    if (oldHeader.classList.contains('gostudy-lesson-topbar')) return;
    const course = document.querySelector('meta[name=gostudy-course]').content;
    const bar = document.createElement('header');
    bar.className = 'gostudy-lesson-topbar';
    bar.innerHTML = '<span class="gostudy-lesson-logo"><span class="gostudy-lesson-mark" aria-hidden="true">G</span>GoStudy</span><a class="gostudy-cabinet-back">← В личный кабинет</a>';
    bar.querySelector('a').href = classroomStudent
      ? 'gostudy-teacher.html?selected='+encodeURIComponent(course.replaceAll('-','_')+':'+classroomStudent)
      : course === 'pharma-c1' ? 'student-pharma.html' : 'student-'+course+'.html';
    oldHeader.hidden = true;
    oldHeader.style.setProperty('display','none','important');
    oldHeader.before(bar);
    const shell = document.querySelector('.shell');
    if (!shell || document.querySelector('.room > .sheet')) return;
    const content = shell.matches('main') ? shell : shell.querySelector('main');
    if (!content) return;
    document.body.classList.add('color-workbook', 'gostudy-adapted-lesson');
    const ui = window.GoStudyClassroomUI;
    const courseLabel = classroomCatalog[course.replaceAll('-','_')]?.name || course;
    const room = ui.createRoom(shell, courseLabel);
    room.classList.add('gostudy-shared-room');
    const sidebar = room.querySelector('.side');
    const step = ui.createStep(room.querySelector('.sheet'));
    step.content.append(shell);
    const menu = content.querySelector('.lesson-bar');
    if (menu) menu.hidden = true;
    const goal = content.querySelector('#goal');
    if (goal) goal.classList.add('instruction');
    const nav = document.querySelector('#lessonMenu #nav');
    const staticSections = [...content.querySelectorAll(':scope > section.card')];
    const sections = sidebar.querySelector('.sections');
    function updateSections() {
      const original = [...(nav?.querySelectorAll('button') || [])];
      const items = nav ? original : staticSections;
      const current = Math.max(0, original.findIndex(item => item.classList.contains('active')));
      step.update(courseLabel, current, items.length);
      const titles = items.map((item,index) => nav
        ? [...item.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('').trim() || item.textContent
        : item.querySelector('h2')?.textContent || 'Section '+(index+1));
      ui.renderSections(sections, titles, current, index => {
        if (nav) items[index].click();
        else {
          step.update(courseLabel, index, items.length);
          sections.querySelector('[aria-current]')?.removeAttribute('aria-current');
          sections.querySelectorAll('button')[index].setAttribute('aria-current','step');
          items[index].scrollIntoView({block:'start'});
        }
      });
    }
    updateSections();
    if (nav) new MutationObserver(updateSections).observe(nav,{childList:true,subtree:true});
    for (const selector of ['.glass-lesson-tools', '.glass-translation']) {
      const tool = document.querySelector(selector);
      if (tool) sections.before(tool);
    }
  }

  if (document.body?.hasAttribute('data-preserve-workbook-progress')) {
    const cabinet = currentPage.startsWith('student-') && !teacherContext && classroomStudent === null;
    if (!cabinet) {
      window.GoStudyV1Progress = {
        ready: session && classroomStudent === null ? synchronize().catch(() => {}) : Promise.resolve(),
      };
      return;
    }
    const studentId = session?.user?.id;
    let synced = false, recovery = null;
    const ready = session && classroomStudent === null ? synchronize({entryRead: cabinet}).then(() => {synced = true;}).catch(report) : Promise.resolve();
    // The cabinet is free to render when the verified assignment is ready.
    // Retry only the read on recovery, never replay an uncertain write.
    if (cabinet && studentId) {
      const recover = () => {
        if (synced || recovery || session?.user?.id !== studentId) return;
        recovery = ready.then(() => synced ? true : hydrateCabinetProgress(studentId))
          .then(ok=>{synced=ok;}).finally(()=>{recovery=null;});
      };
      window.addEventListener('online', recover);
      window.addEventListener('focus', recover);
    }
    window.GoStudyV1Progress = {ready};
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('dictionary') || document.getElementById('translationPop')) {
      const vocabularyStyles = document.createElement('link');
      vocabularyStyles.rel = 'stylesheet';
      vocabularyStyles.href = 'assets/gostudy-classroom.css?v=4';
      document.head.append(vocabularyStyles);
    }
    if (document.querySelector('meta[name=gostudy-current-lesson]')) mountLessonHeader();
    if (storiesLesson) mountStoriesWorkbook();
    else if (document.getElementById('lesson-data')) {
      if (classroomStudent === null) mountLesson();
      if (session) token().then(access => request('/rest/v1/rpc/gostudy_my_destinations',{method:'POST',body:{}},access)).then(response => {
        if (response.ok && Array.isArray(response.data) && response.data.some(row => row.course === 'teacher')) {
          document.querySelector('.sections').hidden = false;
          document.dispatchEvent(new Event('gostudy-teacher-confirmed'));
          const back = document.querySelector('.gostudy-cabinet-back');
          if (back && classroomStudent && workbookCourse) back.href = 'gostudy-teacher.html?selected='+encodeURIComponent(workbookCourse.replaceAll('-','_')+':'+classroomStudent);
        }
      }).catch(() => {});
    }
    else if (document.getElementById('teacher-login')) mountTeacher();
    else if (document.getElementById('unified-login')) mountUnifiedAccount();
    else if (document.getElementById('cloud-login')) mountAccount();
    else if (travelB2Cabinet) mountProtectedCabinet(document.getElementById('travel-b2-cabinet'),'travel-b2','Travel B2');
    else if (storiesCabinet) mountProtectedCabinet(document.getElementById('general-b1-cabinet'),storiesCourse,'General English B1');
    else if (generalB1Cabinet) mountProtectedCabinet(document.getElementById('general-b1-cabinet'),generalB1Course,'General English B1');
    else if (document.getElementById('tiktok-cabinet')) mountProtectedCabinet(document.getElementById('tiktok-cabinet'),'tiktok-a2','TikTok A2');
    else if (classroomStudent !== null) mountClassroom();
    else {
      mountStudentHome(); mountLesson(); mountTeacherWords();
      if (currentPage === 'student-travel-a2.html') mountAssignedTravelPlan().catch(() => {});
    }
  });
})();
