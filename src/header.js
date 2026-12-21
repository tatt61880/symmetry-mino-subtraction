(function () {
  'use strict';

  const header = document.querySelector('header');
  const title = document.getElementById('page-title');

  // 折り返しや文字の拡大時にも、フォーカス先がヘッダーに隠れないようにする。
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  }).observe(header);

  function updateTitleLink() {
    title.toggleAttribute('href', window.scrollY > 0);
  }
  updateTitleLink();
  window.addEventListener('scroll', updateTitleLink);
  window.addEventListener('pageshow', updateTitleLink);
  title.addEventListener('click', (event) => {
    if (!title.hasAttribute('href') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.scrollTo({ top: 0 });
  });
})();
