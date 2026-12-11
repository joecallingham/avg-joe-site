/* Avg Joe home (11 Dec, Joe: "look exactly like this with the split half screen", after the Edward Hugo template).
   1. The intro, kept from the scroll-driven home (main.js): Avg and Joe part to show the film inside the sentence, then the
      film opens out to fill the frame while Avg and Joe rise to the top. The scroll plays it 1:1 while .intro-pin holds;
      a fresh open glides through it on its own. It ends on the film inside the black frame.
   2. Then the pin lets go and the page scrolls normally: the framed film goes up and the split rows follow (home.css). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOUCH = matchMedia('(pointer: coarse)').matches;

  // screens of scrolling for each intro move (main.js's TN), and the split of the opening move: the film opening, then Avg and Joe landing
  const TN = TOUCH ? { part: 0.7, expand: 0.42, rise: 0.58 } : { part: 1.5, expand: 1.6, rise: 0.9 };
  const UNIT = TOUCH ? 1 : 1.2;
  const EXPAND = TOUCH ? 0.42 : 0.64;
  const CROP = 0.5;          // how much the frame crops (vs scales) mid-move
  const SWAP_EVERY = 85;     // px of scrolling between typeface changes in the rotation words
  const TRACK = 0.05;

  const el = { avg: $('#logo-avg'), joe: $('#logo-joe'), line: $('#s-line'), slot1: $('#slot1'), hero: $('#hero'), intro: $('.intro'), pin: $('.intro-pin') };
  const heroImg = $('#hero video');
  heroImg.src = (TOUCH || innerWidth < 760) ? heroImg.dataset.srcPhone : heroImg.dataset.src;
  const rem = () => parseFloat(getComputedStyle(root).fontSize);
  const cssPx = n => parseFloat(getComputedStyle(root).getPropertyValue(n)) * rem();

  /* ---------- letters that rotate through typefaces (from main.js) ---------- */
  const SIZE = { avebury: 0.919, campground: 1.665, 'gilroy-heavy': 1.136, kelsi: 0.687, postoni: 1.289, 'iowan-black': 1.148, 'iowan-black-italic': 1.164, 'snell-black': 1.521 };
  const ROT = Object.keys(SIZE);
  const meter = document.createElement('span');
  meter.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;letter-spacing:0;line-height:1';
  document.body.appendChild(meter);
  const advCache = new Map();
  function advance(ch, face, fs) {
    const key = `${face}|${ch}|${fs}`;
    if (!advCache.has(key)) {
      meter.style.fontFamily = face ? `"r-${face}"` : '"Nuckle"';
      meter.style.fontSize = fs * (SIZE[face] || 1) + 'px';
      meter.textContent = ch;
      advCache.set(key, meter.getBoundingClientRect().width);
    }
    return advCache.get(key);
  }
  class Cycler {
    constructor(node) {
      this.el = node; this.n = 0;
      this.text = node.textContent.trim();
      this.final = (node.dataset.final || '').split(',');
      this.cur = [...this.text].map((_, i) => this.final[i] || '');
      node.textContent = ''; node.setAttribute('role', 'text'); node.setAttribute('aria-label', this.text);
      this.ls = [...this.text].map(ch => { const s = document.createElement('span'); s.className = 'cy'; s.textContent = ch; s.setAttribute('aria-hidden', 'true'); node.appendChild(s); return s; });
    }
    font(s, f) { s.style.fontFamily = f ? `"r-${f}"` : ''; s.style.fontSize = SIZE[f] ? SIZE[f] + 'em' : ''; }
    measure() {
      const r = rem();
      this.fs = parseFloat(getComputedStyle(this.el).fontSize);
      this.box = [...this.text].map((ch, i) => Math.max(1, advance(ch, this.final[i], this.fs) - TRACK * this.fs));
      this.ls.forEach((s, i) => { s.style.width = (this.box[i] / r).toFixed(3) + 'rem'; this.font(s, this.cur[i]); });
      this.layout(false);
    }
    layout(animate = true) {
      const adv = [...this.text].map((ch, i) => advance(ch, this.cur[i], this.fs) - TRACK * this.fs);
      const total = this.box.reduce((a, b) => a + b, 0), used = adv.reduce((a, b) => a + b, 0);
      let x = (total - used) / 2, bx = 0;
      this.ls.forEach((s, i) => {
        const dx = x + adv[i] / 2 - (bx + this.box[i] / 2);
        if (animate && !RM) gsap.to(s, { x: dx, duration: 0.45, ease: 'power3.out', overwrite: true }); else gsap.set(s, { x: dx });
        x += adv[i]; bx += this.box[i];
      });
    }
    step() {
      const i = this.n++ % this.ls.length;
      let f; do { f = Math.random() < 0.15 ? '' : ROT[Math.floor(Math.random() * ROT.length)]; } while (f === this.cur[i]);
      this.cur[i] = f; this.font(this.ls[i], f); this.layout();
    }
  }
  const cy = { studio: new Cycler($('#cy-studio')), craft: new Cycler($('#cy-craft')) };

  /* ---------- the intro timeline ---------- */
  let tl = null, geo = null, unit = 1, introPx = 0;
  const lastStyle = new WeakMap();
  function put(node, prop, val) {
    let m = lastStyle.get(node); if (!m) lastStyle.set(node, m = {});
    if (m[prop] === val) return; m[prop] = val;
    if (prop.startsWith('--')) node.style.setProperty(prop, val); else node.style[prop] = val;
  }
  // scroll <-> time: 0→1 Avg and Joe part, 1→1+EXPAND the film opens, →2 Avg and Joe settle
  const KNOTS = () => { const a = TN.part, x = a + TN.expand, b = x + TN.rise; return [[0, 0], [1, a], [1 + EXPAND, x], [2, b]]; };
  const pxOf = t => { const k = KNOTS(); for (let i = 1; i < k.length; i++) { const [t0, s0] = k[i - 1], [t1, s1] = k[i]; if (t <= t1) return unit * (s0 + (t - t0) / (t1 - t0) * (s1 - s0)); } return unit * k[k.length - 1][1]; };
  const tOf = px => { const s = px / unit, k = KNOTS(); for (let i = 1; i < k.length; i++) { const [t0, s0] = k[i - 1], [t1, s1] = k[i]; if (s <= s1) return t0 + (s - s0) / (s1 - s0) * (t1 - t0); } return 2; };

  function measure() {
    const vw = innerWidth, vh = el.pin.offsetHeight, r = rem();
    root.style.setProperty('--vsm', vh + 'px');
    gsap.set([el.avg, el.joe], { clearProps: 'transform' });
    const pin = el.pin.getBoundingClientRect();
    const rect = n => { const b = n.getBoundingClientRect(); return { x: b.left - pin.left, y: b.top - pin.top, width: b.width, height: b.height }; };
    el.slot1.style.setProperty('--w', 1); const s1 = rect(el.slot1);
    const wa = el.avg.offsetWidth, wj = el.joe.offsetWidth, h = el.avg.offsetHeight;
    const pad = cssPx('--pad'), gap = 0.36 * r, fr = cssPx('--frame');
    const base = n => { const m = document.createElement('i'); m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; n.appendChild(m); const y = m.offsetTop; m.remove(); return y; };
    const jy = base(el.avg) - base(el.joe);
    const mid = (vh - h) / 2, low = pad * 0.95;
    const ax0 = (vw - (wa + gap + wj)) / 2;
    return {
      vh, vw, wa, wj, gap, r, full: vw, fullH: vh, fr,
      avg: [{ x: ax0, y: mid }, { x: pad, y: mid }, { x: pad, y: low }],
      joe: [{ x: ax0 + wa + gap, y: mid + jy }, { x: vw - pad - wj, y: mid + jy }, { x: vw - pad - wj, y: low + jy }],
      // the film ends inside the frame, the black showing all round it (the template's border)
      hero: [s1, { x: fr, y: fr, width: vw - 2 * fr, height: vh - 2 * fr }],
    };
  }

  function build() {
    const keep = tl ? tl.time() : 0;
    if (tl) tl.kill();
    const P = measure();
    unit = P.vh * UNIT;
    introPx = pxOf(2);
    el.intro.style.height = (introPx + P.vh) + 'px';   // the pin holds for the length of the intro, then scrolls away
    if (window.__lenis) __lenis.resize();
    heroImg.style.width = P.full + 'px'; heroImg.style.height = P.fullH + 'px';
    gsap.set(el.avg, P.avg[0]); gsap.set(el.joe, P.joe[0]); gsap.set(el.hero, P.hero[0]);
    gsap.set(el.slot1, { '--w': 1 });
    tl = gsap.timeline({ paused: true, defaults: { ease: 'none', duration: 1 } });
    const ft = (t, from, to, at, extra = {}) => tl.fromTo(t, from, { ...to, immediateRender: false, ...extra }, at);
    ft(el.avg, P.avg[0], P.avg[1], 0); ft(el.joe, P.joe[0], P.joe[1], 0);
    ft(el.hero, P.hero[0], P.hero[1], 1, { duration: EXPAND });
    ft(el.avg, P.avg[1], P.avg[2], 1, { duration: EXPAND });
    ft(el.joe, P.joe[1], P.joe[2], 1, { duration: EXPAND });
    ft(el.slot1, { '--w': 1 }, { '--w': 0 }, 1, { duration: EXPAND });
    tl.to({}, { duration: 1 - EXPAND }, 1 + EXPAND);   // runs to 2
    geo = P;
    tl.eventCallback('onUpdate', onTime);
    tl.time(keep, false); onTime();
  }

  function onTime() {
    const t = tl.time();
    root.classList.toggle('nav-wait', t < 1 + EXPAND - 0.02);   // the notch comes in as the film fills the frame
    const w = gsap.getProperty(el.hero, 'width'), h = gsap.getProperty(el.hero, 'height');
    const hx = gsap.getProperty(el.hero, 'x'), hy = gsap.getProperty(el.hero, 'y');
    const pIn = gsap.utils.clamp(0, 1, (t - 1) / EXPAND);
    const crop = t < 2 ? CROP * Math.sin(Math.PI * pIn) : 0;
    const iw = w + (geo.full - w) * crop, ih = h + (geo.fullH - h) * crop;
    const s = Math.max(iw / geo.full, ih / geo.fullH);
    const tx = (w - geo.full * s) / 2, ty = (h - geo.fullH * s) / 2;
    put(heroImg, 'transform', `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${s.toFixed(4)})`);
    if (t < 1) {
      // as Avg and Joe part, the gap between them uncovers the film first, then the words outward from it
      const pad = geo.gap * 1.6, vw = geo.vw;
      const gl = gsap.getProperty(el.avg, 'x') + geo.wa + pad, gr = gsap.getProperty(el.joe, 'x') - pad;
      const hb = { left: hx, top: hy, right: hx + w, bottom: hy + h };
      if (gr <= gl) {
        put(heroImg, 'clipPath', 'inset(0 0 0 100%)');
        put(el.line, '--l', vw / 2 + 'px'); put(el.line, '--r', vw / 2 + 'px');
        put(el.line, '--t', hb.top.toFixed(1) + 'px'); put(el.line, '--b', (geo.vh - hb.bottom).toFixed(1) + 'px');
      } else {
        const q = gsap.utils.clamp(0, 1, (hb.left - gl) / (geo.vw * 0.18)), band = 1 - q;
        put(el.line, '--t', (hb.top * band - geo.vh * 2 * q).toFixed(1) + 'px');
        put(el.line, '--b', ((geo.vh - hb.bottom) * band - geo.vh * 2 * q).toFixed(1) + 'px');
        const Ls = Math.max(0, gl - hb.left), Rs = Math.max(0, hb.right - gr);
        const L = (Ls - tx) / s, R = (tx + geo.full * s - (w - Rs)) / s;
        put(heroImg, 'clipPath', `inset(0 ${Math.max(0, R).toFixed(1)}px 0 ${Math.max(0, L).toFixed(1)}px)`);
        put(el.line, '--l', Math.max(0, Math.min(gl, hb.left)).toFixed(1) + 'px');
        put(el.line, '--r', Math.max(0, vw - Math.max(gr, hb.right)).toFixed(1) + 'px');
      }
    } else {
      put(el.line, '--l', '0px'); put(el.line, '--r', '0px'); put(el.line, '--t', '-200%'); put(el.line, '--b', '-200%');
      put(heroImg, 'clipPath', 'none');
    }
    // the corners round off as the film moves away from filling the frame, and sit square once it does
    const fullness = Math.min(1, w / (geo.full - 2 * geo.fr));
    put(el.hero, 'borderRadius', (Math.round(Math.min(0.16 * Math.min(w, h), (1 - fullness) * 1.8 * cssPx('--r-hero')) * 2) / 2) + 'px');
  }

  /* ---------- smooth scroll ---------- */
  const lenis = new Lenis({ smoothWheel: !TOUCH, lerp: 0.055, wheelMultiplier: 1, syncTouch: true, syncTouchLerp: 0.07, touchInertiaExponent: 1.7, touchMultiplier: 1.2, autoRaf: false });
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;

  let cur = 0, ready = false, travel = 0, craftOn = false;
  const render = () => { const t = Math.min(2, tOf(Math.max(0, cur))); if (Math.abs(t - tl.time()) > 1e-5) tl.time(t); };
  lenis.on('scroll', l => {
    const prev = cur; cur = l.animatedScroll;
    if (!ready) return;
    render();
    if (Math.abs(cur - prev) > 2) autoIntro = autoIntro && gliding;   // a scroll of their own ends the glide's hold on the page
    if (RM) return;
    travel = Math.min(travel + Math.abs(cur - prev), SWAP_EVERY * 2);
    while (travel >= SWAP_EVERY) { travel -= SWAP_EVERY; if (cur < introPx + 40) cy.studio.step(); if (craftOn) cy.craft.step(); }
  });
  new IntersectionObserver(([e]) => { craftOn = e.isIntersecting; }).observe($('#cy-craft'));

  // the intro plays on a fresh open or a refresh; coming back from another page of the site opens straight on the framed film
  const NAVT = (performance.getEntriesByType('navigation')[0] || {}).type;
  const FROM_SITE = (() => { try { return new URL(document.referrer).origin === location.origin; } catch (_) { return false; } })();
  const SKIP_INTRO = NAVT === 'back_forward' || (FROM_SITE && NAVT !== 'reload');
  let autoIntro = !SKIP_INTRO, gliding = false;
  try { history.scrollRestoration = 'manual'; } catch (_) {}

  // the logo goes back to the start of the film (not the very top, which would replay the intro)
  $$('.logo').forEach(a => a.addEventListener('click', e => { e.preventDefault(); lenis.scrollTo(introPx, { duration: 1.2 }); }));
  // "Book a call" in the tiles opens the notch's form
  $$('[data-book]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (window.AvgBook) AvgBook.open(a); }));

  /* ---------- the tiles' films: load when near, play only while on screen ---------- */
  const vids = $$('.tile video');
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.muted = true; v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }), { rootMargin: '25% 0px' });
  vids.forEach(v => io.observe(v));

  /* ---------- start ---------- */
  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (TOUCH && innerWidth === lastW) return;   // phones: the browser bars sliding don't re-lay the intro
    lastW = innerWidth;
    Object.values(cy).forEach(c => c.measure());
    build(); render();
  });
  const loaded = Promise.all([document.fonts.ready, ...ROT.map(f => document.fonts.load(`1em "r-${f}"`, 'studiocraft').catch(() => {})),
    document.fonts.load('500 1em Nuckle'), document.fonts.load('300 1em Riccione')]);
  Promise.race([loaded, new Promise(r => setTimeout(r, 2500))]).then(() => {
    Object.values(cy).forEach(c => c.measure());
    build();
    cur = SKIP_INTRO ? introPx : 0;
    lenis.scrollTo(cur, { immediate: true, force: true });
    ready = true; render();
    heroImg.muted = true; heroImg.playsInline = true;
    const playFilm = () => { if (heroImg.paused) heroImg.play().catch(() => {}); };
    playFilm(); heroImg.addEventListener('canplay', playFilm, { once: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) playFilm(); });
    addEventListener('pointerdown', playFilm, { once: true });
    gsap.fromTo('.logo', { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: RM ? 0.01 : 1.2, ease: 'power2.out', stagger: 0.12, clearProps: 'filter' });
    // a moment on Avg Joe, then one smooth, slow glide out to the framed film
    if (autoIntro) gsap.delayedCall(RM ? 0 : 0.9, () => {
      if (!autoIntro || cur > 2) return;
      gliding = true;
      lenis.scrollTo(introPx, { duration: RM ? 0.01 : 3.4, easing: x => -(Math.cos(Math.PI * x) - 1) / 2, onComplete: () => { gliding = false; autoIntro = false; } });
    });
  });
})();
