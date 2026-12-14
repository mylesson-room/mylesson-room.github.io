/* Public presentation metadata keyed by the canonical lesson path, never by student.
 * Assignments and access control remain with the existing authenticated classroom code.
 * Keep cover assets local; an unlisted or unavailable cover uses the CSS gradient.
 */
(() => {
  'use strict';
  const covers=Object.freeze({
    'art-b1-08.html': 'assets/wave.webp',
    'general-english-b1-stories-03.html': 'assets/market-street.webp',
    'irina-hotel-a2-07.html': 'assets/irina07-lobby.webp',
    'pharma-c1-ai-accountability.html': 'assets/decision-meeting.webp',
    'irina-hotel-a2-06.html': 'assets/irina-hotel-stay-cover.svg',
    'alla-apartment-a2-02.html': 'assets/alla-apartment-a2-cover.svg',
    'business-ai-finance-b2-02.html': 'assets/fluenvia-michael-finance.jpg',
    // NEW is a visual variant of the same lesson, not a different topic.
    'business-ai-finance-b2-02-new.html': 'assets/fluenvia-michael-finance.jpg',
    'business-ai-finance-b2-03.html': 'assets/finance-b1-02-cover.jpg',
    'business-ai-finance-b2-04.html': 'assets/fluenvia-train-refund-cover.webp',
    'business-ai-b2c1-03.html': 'assets/business-ai-bad-decision-cover.svg',
    // Verified existing lesson artwork. Reuse assets only for matching topics.
    'art-b1-07.html': 'assets/art07-gallery.webp',
    'art-b1-06.html': 'assets/art-b1-06-mural-proposals.jpg',
    'feed-b2-beyond-tourist-trail.html': 'assets/beyond-tourist-trail-cover.svg',
    'positive-thinking-a2.html': 'assets/positive-thinking-cover.svg',
    'travel-a2-change-of-plan.html': 'assets/travel-change-of-plan-cover.svg',
    'ielts-reading-04.html': 'assets/ielts-after-dark-cover.svg',
    'sweden-a2-02.html': 'assets/sweden-stockholm-first-day-cover.svg',
    'sweden-a2-02-michael.html': 'assets/sweden-stockholm-first-day-cover.svg',
    'sweden-a2-03.html': 'assets/sweden-stockholm-day-trip-cover.svg',
    'general-english-b1-stories-01.html': 'assets/gostudy-b1-would-you-live-here.svg',
    'general-english-b1-stories-02.html': 'assets/gostudy-b1-everyday-customs.svg',
    'travel-a2-everyday-customs.html': 'assets/gostudy-b1-everyday-customs.svg',
    'general-english-b1-01.html': 'assets/gostudy-weekend-cinema.jpg',
    'country-house-travel-a2-05.html': 'assets/travel-lake-local.svg',
    'tiktok-a2.html': 'assets/feed-visual.webp',
    'finance-b1-exchange-rate.html': 'assets/finance-b1-240-alert-1.webp',
    'finance-b1-business-models.html': 'assets/fluenvia-finance-b1-receipts.webp',
    'first-sales-c1-03.html': 'assets/first-sales-c1-02-cover.jpg',
    'general-english-a1-01.html': 'assets/fluenvia-a1-1a-welcome.webp',
    'pharma-ai-evidence-c1-20261118.html': 'assets/pharma-c1-03-cover.jpg',
  });
  const card=document.querySelector('.fluenvia-cabinet-v2 .lesson-card-link');
  if(!card)return;
  function render(){
    let key='';
    try{
      const url=new URL(card.dataset.assignmentPath||card.getAttribute('href')||'',document.baseURI);
      if(url.origin===location.origin)key=url.pathname.split('/').pop();
    }catch{}
    const cover=Object.hasOwn(covers,key)?covers[key]:null;
    if(cover){
      const url=new URL(cover,document.baseURI);
      card.style.setProperty('--fluenvia-lesson-cover','url('+JSON.stringify(url.href)+')');
      card.dataset.coverLesson=key;
    }else{
      card.style.removeProperty('--fluenvia-lesson-cover');
      delete card.dataset.coverLesson;
    }
  }
  render();
  // All existing course assignment adapters already update this exact href.
  // Observe only this attribute, rather than introducing another assignment store or network poll.
  new MutationObserver(render).observe(card,{attributes:true,attributeFilter:['href','data-assignment-path']});
})();
