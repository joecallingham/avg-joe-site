/* Avg and Joe sit at the top on desktop. When the footer arrives they slide up off the screen, then rise from below
   into the bottom corners; going back up reverses it. Only the CSS `translate` y is used, so it never fights the
   intro's own transforms on Home (which uses translate x for the opening gap). */
(() => {
  const logos = [...document.querySelectorAll('.logo')], foot = document.getElementById('foot');
  if (!logos.length || !foot) return;
  const MQ = matchMedia('(min-width: 761px)'), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = RM ? 0 : 420;
  let down = false, busy = 0, want = false;
  const xOf = el => (el.style.translate || '0px').split(' ')[0] || '0px';
  const setY = (el, y, anim) => {
    el.style.transition = anim ? `translate ${T}ms cubic-bezier(.65,0,.35,1), opacity .3s ease` : 'none';
    el.style.translate = `${xOf(el)} ${y.toFixed(1)}px`;
  };
  const baseTop = el => el.getBoundingClientRect().top - (parseFloat((el.style.translate || '0px 0px').split(' ')[1]) || 0);
  const go = to => {
    if (busy) { want = to; return; }
    down = to; busy = 1;
    const H = innerHeight, pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--frame')) * 16 || 10;
    logos.forEach((el, i) => {
      const top = baseTop(el), h = el.offsetHeight, bottomY = H - top - h - (top) ;   // the bottom corner mirrors the top one
      const outY = to ? -(top + h + 24) : (H - top + 24);        // leave by the top on the way down, by the bottom on the way back
      const inY = to ? (H - top + 24) : -(top + h + 24);         // and come in from the opposite edge
      const endY = to ? bottomY : 0;
      setTimeout(() => {
        setY(el, outY, true);
        setTimeout(() => { setY(el, inY, false); el.offsetWidth; setY(el, endY, true); }, T);
      }, i * 60);
    });
    setTimeout(() => { busy = 0; if (want !== down) go(want); }, 2 * T + 120);
  };
  const check = () => {
    if (!MQ.matches) { if (down) { down = false; logos.forEach(el => setY(el, 0, false)); } return; }
    const hit = document.elementFromPoint(innerWidth * 0.3, innerHeight * 0.55), on = !!(hit && hit.closest('#foot'));   // the footer really is on screen there (Home keeps it behind the work until the end)
    want = on; if (on !== down) go(on);
  };
  let raf = 0; const q = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; check(); }); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q);
  setInterval(check, 400);   // Home moves the footer with its own timeline, not the page scroll, so check now and then too
  check();
})();
