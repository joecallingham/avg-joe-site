/* Avg and Joe sit at the top on desktop and leave with the notch: when the footer comes in (html.foot-in, set by
   footer.js / main.js) they slide up off the screen on the notch's own timing, and come back down with it.
   Only the CSS `translate` y is used, so it never fights Home's intro (which uses translate x for the opening gap). */
(() => {
  const logos = [...document.querySelectorAll('.logo')], root = document.documentElement;
  if (!logos.length) return;
  const MQ = matchMedia('(min-width: 761px)');
  const xOf = el => (el.style.translate || '0px').split(' ')[0] || '0px';
  const apply = () => {
    const out = MQ.matches && root.classList.contains('foot-in');
    logos.forEach(el => {
      const r = el.getBoundingClientRect(), cur = parseFloat((el.style.translate || '0px 0px').split(' ')[1]) || 0;
      const y = out ? -(r.top - cur + r.height + 24) : 0;
      el.style.transition = 'translate .6s cubic-bezier(.65,0,.35,1), opacity .3s ease';   // the notch's own move
      el.style.translate = `${xOf(el)} ${y.toFixed(1)}px`;
    });
  };
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['class'] });
  MQ.addEventListener('change', apply);
  apply();
})();
