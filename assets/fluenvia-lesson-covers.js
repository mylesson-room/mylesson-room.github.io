/* Public presentation metadata keyed by the canonical lesson path, never by student.
 * Assignments and access control remain with the existing authenticated classroom code.
 * Keep cover assets local; an unlisted or unavailable cover uses the CSS gradient.
 */
(() => {
  'use strict';
  const covers=Object.freeze({
    'business-ai-finance-b2-02.html': 'assets/fluenvia-michael-finance.jpg',
    // NEW is a visual variant of the same lesson, not a different topic.
    'business-ai-finance-b2-02-new.html': 'assets/fluenvia-michael-finance.jpg',
    'business-ai-finance-b2-03.html': 'assets/finance-b1-02-cover.jpg',
  });
  const card=document.querySelector('.fluenvia-cabinet-v2 .lesson-card-link');
  if(!card)return;
  function render(){
    let key='';
    try{
      const url=new URL(card.getAttribute('href')||'',document.baseURI);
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
  new MutationObserver(render).observe(card,{attributes:true,attributeFilter:['href']});
})();
