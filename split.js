/* The split pages (11 Dec): "Book a call" in a tile opens the notch's form, the same as the notch's own button. */
document.querySelectorAll('[data-book]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (window.AvgBook) AvgBook.open(a); }));

/* A list page's title runs edge to edge inside the frame, like the template's "Case studies": its size is worked out from its own width. */
(() => {
  const t = document.querySelector('.head:not(.cs) .head-title'); if (!t) return;
  const fit = () => {
    t.style.fontSize = '100px';
    const r = document.createRange(); r.selectNodeContents(t);
    const w = r.getBoundingClientRect().width, room = t.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(t.parentElement).paddingLeft);
    if (w) t.style.fontSize = (100 * room / w).toFixed(2) + 'px';
  };
  (document.fonts ? document.fonts.load('500 1em Nuckle').then(fit, fit) : Promise.resolve()).then(fit);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 100); });
  fit();
})();
