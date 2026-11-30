/* Avg and Joe sit at the top on desktop. When the footer comes in (html.foot-in, set by footer.js / main.js) they
   leave with the notch, up off the screen on its timing, then rise from below into the footer's bottom corners.
   Going back up reverses it: down off the bottom, then back in from the top with the notch.
   Only the CSS `translate` y is used, so it never fights Home's intro (which uses translate x for the opening gap). */
(() => {
  const logos = [...document.querySelectorAll('.logo')], root = document.documentElement;
  if (!logos.length) return;
  const MQ = matchMedia('(min-width: 761px)'), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = RM ? 0 : 600, EASE = 'cubic-bezier(.65,0,.35,1)';   // the notch's own move
  const xOf = el => (el.style.translate || '0px').split(' ')[0] || '0px';
  const yNow = el => parseFloat((el.style.translate || '0px 0px').split(' ')[1]) || 0;
  const setY = (el, y, anim, ms = T) => { el.style.transition = anim ? `translate ${ms}ms ${EASE}, opacity .3s ease` : 'none'; el.style.translate = `${xOf(el)} ${y.toFixed(1)}px`; };
  let state = false, run = 0;
  const go = down => {
    if (down === state) return; state = down; const my = ++run;
    logos.forEach(el => {
      const H = innerHeight, top = el.getBoundingClientRect().top - yNow(el), h = el.offsetHeight;
      const bottom = H - 2 * top - h;                                   // the bottom corner mirrors the top one
      const away = down ? -(top + h + 24) : (H - top + 24);             // leave by the top on the way down, by the bottom on the way back
      const enter = down ? (H - top + 24) : -(top + h + 24);            // and come in from the other edge
      const t1 = down ? T : Math.round(T * 0.4), t2 = down ? T : Math.round(T * 0.55);   // back up to the top is quicker (Joe, 30 Nov)
      setY(el, away, true, t1);
      setTimeout(() => { if (my !== run) return; setY(el, enter, false); el.offsetWidth; setY(el, down ? bottom : 0, true, t2); }, t1);
    });
  };
  const apply = () => go(MQ.matches && root.classList.contains('foot-in'));
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['class'] });
  MQ.addEventListener('change', () => { if (!MQ.matches) { state = false; logos.forEach(el => setY(el, 0, false)); } else apply(); });
  apply();
})();
