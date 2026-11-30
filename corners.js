// Screen corners (Joe, 30 Nov): full-bleed pictures aren't rounded themselves; the corners of the screen mask them.
// A dark quarter-round sits in each screen corner and shows only while a picture or film is underneath it.
(() => {
  const R = '1.1rem', INK = '#0b0b0b', pos = [['top', 'left', '100% 100%'], ['top', 'right', '0 100%'], ['bottom', 'left', '100% 0'], ['bottom', 'right', '0 0']];
  const cs = pos.map(([v, h, at]) => { const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true');
    d.style.cssText = `position:fixed;${v}:0;${h}:0;width:${R};height:${R};z-index:55;pointer-events:none;opacity:0;background:radial-gradient(circle at ${at},transparent calc(${R} - .5px),${INK} ${R})`;
    document.body.appendChild(d); return d; });
  const isPic = n => !!(n && n.closest && n.closest('img,video,picture,canvas,#hero,.fwp-in,.shot'));
  let raf = 0;
  const check = () => { raf = 0; const w = innerWidth, h = innerHeight, k = 3;
    const root = document.documentElement; root.classList.add('pe-probe');   // pictures are often click-through, so let them be hit for the check
    const hits = [[k, k], [w - k, k], [k, h - k], [w - k, h - k]].map(([x, y]) => isPic(document.elementFromPoint(x, y)));
    root.classList.remove('pe-probe');
    hits.forEach((on, i) => { cs[i].style.opacity = on ? '1' : '0'; }); };
  const ask = () => { if (!raf) raf = requestAnimationFrame(check); };
  document.addEventListener('scroll', ask, { capture: true, passive: true });
  addEventListener('resize', ask); addEventListener('load', ask);
  setInterval(ask, 400);   // catches moves that don't come from a scroll (intro animations, films loading)
  ask();
})();
