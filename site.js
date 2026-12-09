/* Avg Joe — shared behaviour for the Swiss redesign (home, work, information).
   Smooth scroll, the film-opening hero, the smear on big type, reveals, parallax, the footer revealed from
   underneath (which also drives html.foot-in for logos.js), page transitions and the Book a call sheet. */
(() => {
  const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = matchMedia('(max-width: 760px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- clock (UK time) ---------- */
  const clocks = $$('.clock');
  const tick = () => {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const t = p.find(x => x.type === 'hour').value + ':' + p.find(x => x.type === 'minute').value;
    clocks.forEach(c => { c.textContent = t; c.dateTime = t; });
  };
  tick(); setInterval(tick, 20000);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    } else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  $$('a[href="#main"].to-top, a[href="#top"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); lenis ? lenis.scrollTo(0, { duration: 1.8 }) : window.scrollTo(0, 0); }));

  /* ---------- split letters (for the hover slide) ---------- */
  const split = el => {
    if (el.dataset.split) return; el.dataset.split = 1;
    const txt = el.textContent;
    const esc = c => c.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const chars = txt.trim().split(/\s+/).map(w => `<span class="wd">${[...w].map(c => `<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ');
    if (el.matches('a,button')) { el.setAttribute('aria-label', txt.trim()); el.innerHTML = `<span aria-hidden="true">${chars}</span>`; }
    else el.innerHTML = `<span class="sr">${txt}</span><span aria-hidden="true">${chars}</span>`;
  };
  const slide = el => {
    if (RM || !window.gsap) return;
    const chars = $$('.ch', el); if (!chars.length) return;
    gsap.killTweensOf(chars);
    gsap.fromTo(chars, { xPercent: 0, filter: 'blur(0px)' }, {
      keyframes: [{ xPercent: 55, filter: 'blur(7px)', duration: .16, ease: 'power2.in' }, { xPercent: 0, filter: 'blur(0px)', duration: .7, ease: 'expo.out' }],
      stagger: { each: .022, from: 'end' }, overwrite: true,
    });
  };
  $$('.smear').forEach(el => {
    split(el);
    const host = el.closest('li') || el;
    host.addEventListener('mouseenter', () => slide(el));
    el.addEventListener('focus', () => slide(el));
  });

  /* ---------- reveals ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .01 });
  const heroLines = $('.hero [data-lines], .mono-in');
  $$('[data-lines], [data-rise], .rv, .cl-run').forEach(el => { if (el !== heroLines && !el.closest('.hero-foot, .hero')) io.observe(el); });
  // the first screen comes in as the transition sheet lifts
  setTimeout(() => $$('.hero [data-lines], .hero [data-rise], [data-first]').forEach(el => el.classList.add('in')), RM ? 0 : 520);

  /* ---------- parallax inside frames (uses `translate`, so it never fights the reveal's scale) ---------- */
  /* information: the held picture changes to the step crossing the middle of the screen */
  const stepFr = $('.steps-fr');
  if (stepFr) {
    const pics = $$('img', stepFr), steps = $$('.steps-list>li');
    const stepIO = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const i = steps.indexOf(e.target);
      const prev = pics.find(p => p.classList.contains('on'));
      if (!pics[i] || prev === pics[i]) return;
      pics.forEach(p => p.classList.remove('was'));
      if (prev) { prev.classList.remove('on'); prev.classList.add('was'); }
      pics[i].classList.add('on');
    }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(li => stepIO.observe(li));
  }

  /* muted loops play only while on screen, and never under reduced motion */
  if (!RM) $$('video[data-loop]').forEach(v => new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }).observe(v.parentElement));
  const pars = $$('.par>img, .par>video');

  /* ---------- hero: the film opens between "Extra" and "ordinary." ---------- */
  const h1 = $('.hero h1'), hero = $('.hero'), film = $('.hero-film'), slot = $('.hero .slot'), wE = $('.w-extra'), wO = $('.w-ord'), hFoot = $('.hero-foot');
  const vid = film && $('video', film);
  let heroP = 0;
  const pin = $('.hero-pin');
  let sb = null;
  const measureSlot = () => {
    if (!slot || !pin) return;
    const s = slot.getBoundingClientRect(), y = hero.getBoundingClientRect().top, W = innerWidth, H = pin.offsetHeight;
    sb = [s.top - y, W - s.right, H - (s.bottom - y), s.left];
  };
  if (vid) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause(); }).observe(film);
    vid.addEventListener('playing', () => vid.style.opacity = 1, { once: true });
    vid.style.opacity = 0; vid.style.transition = 'opacity .6s ease';
  }
  const heroFrame = () => {
    if (!hero || !slot || RM || !sb) return;
    const r = hero.getBoundingClientRect(), run = r.height - innerHeight;
    heroP = clamp(-r.top / run);
    const e = heroP < .5 ? 4 * heroP ** 3 : 1 - Math.pow(-2 * heroP + 2, 3) / 2;   // in-out cubic
    const q = clamp((heroP - .12) / .88), eq = q < .5 ? 4 * q ** 3 : 1 - Math.pow(-2 * q + 2, 3) / 2, k = 1 - eq;
    ['--ct', '--cr', '--cb', '--cl'].forEach((v, i) => film.style.setProperty(v, (sb[i] * k).toFixed(1) + 'px'));
    const fade = clamp(1 - heroP * 3.4).toFixed(3);
    if (h1) h1.style.opacity = fade;
    if (hFoot) hFoot.style.opacity = fade;
  };
  if (film && RM) film.style.clipPath = 'none';

  /* ---------- home: names passing a held square ---------- */
  const run = $('.works-run'), names = run && $('.names', run), frame = run && $('.works-frame', run);
  let inv = null, cur = -1;
  const fa = run && $('.wf-a', run), fb = run && $('.wf-b', run), frameImgs = frame ? $$('img', frame) : [];
  const lastLi = names && $$('li', names).pop();
  if (names) {
    inv = names.cloneNode(true); inv.classList.add('names-inv'); inv.setAttribute('aria-hidden', 'true');
    $$('a', inv).forEach(a => { a.tabIndex = -1; a.removeAttribute('aria-label'); });
    run.append(inv);
    const il = $$('li', inv);
    $$('li', names).forEach((l, k) => l.addEventListener('mouseenter', () => slide($('a', il[k]))));
  }
  const setCur = i => {
    if (i === cur || i < 0) return; cur = i;
    const lis = $$('li', names), ilis = $$('li', inv);
    lis.forEach((l, k) => l.classList.toggle('cur', k === i)); ilis.forEach((l, k) => l.classList.toggle('cur', k === i));
    frameImgs.forEach((im, k) => im.classList.toggle('on', k === i));
    if (fa) { fa.textContent = lis[i].dataset.a; fb.textContent = lis[i].dataset.b; }
  };
  const worksFrame = () => {
    if (!names) return;
    const lis = $$('li', names), mid = innerHeight / 2;
    let best = 0, bd = 1e9;
    lis.forEach((l, k) => { const r = l.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = k; } });
    setCur(best);
    const f = frame.getBoundingClientRect(), n = inv.getBoundingClientRect();
    if (lastLi) { const lb = lastLi.getBoundingClientRect(); frame.style.opacity = clamp((lb.bottom - innerHeight * .28) / (innerHeight * .22)).toFixed(3); }
    inv.style.clipPath = `inset(${(f.top - n.top).toFixed(1)}px ${(n.right - f.right).toFixed(1)}px ${(n.bottom - f.bottom).toFixed(1)}px ${(f.left - n.left).toFixed(1)}px)`;
  };

  /* ---------- footer: its contents rise out from under the page's edge (a curtain, in flow) ---------- */
  const foot = $('#foot'), ftIn = foot && $('.ft-in', foot);
  const sizeFoot = () => {};
  const footFrame = () => {
    if (!foot) return;
    const r = foot.getBoundingClientRect(), H = innerHeight;
    root.classList.toggle('foot-in', r.top < H * .62);
    if (r.top > H) return;
    const shown = clamp((H - r.top) / Math.min(H, r.height));
    if (ftIn && !RM) ftIn.style.setProperty('--fy', ((1 - shown) * .4 * r.height).toFixed(1) + 'px');
  };

  /* ---------- header ink: light over dark fields ---------- */
  const darks = $$('[data-dark]').filter(d => d !== film);
  const inkFrame = () => {
    const y = 28;
    let dark = darks.some(d => { const r = d.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
    if (hero && heroP > .92 && hero.getBoundingClientRect().bottom > y) dark = true;
    root.classList.toggle('on-dark', dark);
  };

  /* ---------- the smear: big type drags when the page moves fast ---------- */
  let lastY = scrollY, sx = 0;
  const smearFrame = () => {
    const v = lenis ? lenis.velocity : (scrollY - lastY); lastY = scrollY;
    const target = RM ? 0 : clamp(v * .12, -6, 6);
    sx = lerp(sx, target, .2);
    if (Math.abs(sx) < .05) sx = 0;
    root.classList.toggle('moving', sx !== 0);
    root.style.setProperty('--sx', sx.toFixed(2) + 'px');
  };

  /* ---------- one frame loop ---------- */
  const frameAll = () => {
    heroFrame(); worksFrame(); footFrame(); inkFrame(); smearFrame();
    if (!RM) for (const im of pars) {
      const r = im.parentElement.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
      im.style.translate = `0 ${(-p * 15.25).toFixed(2)}%`;
    }
    hook && hook();
  };
  let hook = null; window.AJ = { onFrame: f => hook = f, lenis, $, $$, split, slide };
  const loop = () => { frameAll(); requestAnimationFrame(loop); };
  // keep Lenis in step with scrolls it didn't make (scrollbar drags, anchors, find-in-page, keyboard)
  addEventListener('scroll', () => {
    if (lenis) {
      const d = Math.abs(scrollY - lenis.animatedScroll), lim = lenis.isScrolling ? Math.abs(lenis.velocity) * 3 + 80 : 2;
      if (d > lim) lenis.scrollTo(scrollY, { immediate: true, force: true });
    }
    frameAll();
  }, { passive: true });
  const measure = () => { measureSlot(); sizeFoot(); };
  addEventListener('resize', measure);
  document.fonts && document.fonts.ready.then(measure);
  addEventListener('load', measure);
  measure(); requestAnimationFrame(loop);

  /* ---------- work: the index (red row, a picture that follows the pointer, filters) ---------- */
  const ix = $('.ix-t');
  if (ix) {
    const rows = $$('tbody tr', ix), peek = $('.ix-peek'), pim = peek && $('img', peek);
    let px = innerWidth / 2, py = innerHeight / 2, tx = px, ty = py, on = false;
    rows.forEach(r => {
      const a = $('a', r);
      r.addEventListener('click', e => { if (a && !e.target.closest('a')) a.click(); });
      r.addEventListener('mouseenter', () => { if (pim) { if (pim.getAttribute('src') !== r.dataset.img) pim.src = r.dataset.img; peek.classList.add('on'); on = true; } });
      r.addEventListener('mouseleave', () => { peek && peek.classList.remove('on'); on = false; });
    });
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    const follow = () => {
      if (peek) { px = lerp(px, tx, .16); py = lerp(py, ty, .16); const w = peek.offsetWidth, h = peek.offsetHeight;
        const x = Math.min(innerWidth - w - 16, px + 28), y = clamp(py - h / 2, 16, innerHeight - h - 16);
        peek.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${((tx - px) * .03).toFixed(2)}deg)`; }
      requestAnimationFrame(follow);
    };
    if (!RM) requestAnimationFrame(follow);
    const btns = $$('.ix-filter button'), none = $('.ix-none');
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      const f = b.dataset.f; let n = 0;
      rows.forEach(r => { const show = f === 'all' || r.dataset.f.split(' ').includes(f); r.classList.toggle('off', !show); if (show) n++; });
      if (none) none.hidden = n > 0;
      const sup = $('.ix-n'); if (sup) sup.textContent = n;
      if (!RM && window.gsap) gsap.fromTo(rows.filter(r => !r.classList.contains('off')), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, stagger: .04, ease: 'expo.out' });
    }));
  }

  /* ---------- page transitions: an ink sheet with the next page's name ---------- */
  const pt = $('.pt');
  const NAMES = { '/': 'Avg Joe', '/work/': 'Index', '/information/': 'Studio', '/work/bison/': 'Bison', '/work/figtree/': 'Figtree' };
  Object.assign(NAMES, { '/new/': 'Avg Joe', '/new/work/': 'Index', '/new/information/': 'Studio' });
  if (pt) pt.addEventListener('animationend', e => { if (e.animationName === 'pt-in') pt.style.visibility = 'hidden'; });
  if (pt && !RM) {
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.protocol === 'mailto:') return;
      if (url.pathname === location.pathname) return;
      e.preventDefault();
      $('b', pt).textContent = NAMES[url.pathname] || 'Avg Joe';
      pt.style.visibility = 'visible'; pt.classList.remove('leave'); void pt.offsetWidth; pt.classList.add('leave');
      let gone = false; const go = () => { if (!gone) { gone = true; location.href = url.href; } };
      pt.addEventListener('animationend', function f(ev) { if (ev.animationName === 'pt-out') { pt.removeEventListener('animationend', f); requestAnimationFrame(() => requestAnimationFrame(go)); } });
      setTimeout(go, 900);
    });
    addEventListener('pageshow', e => { if (e.persisted) { pt.style.visibility = 'visible'; pt.classList.remove('leave'); pt.style.animation = 'none'; void pt.offsetWidth; pt.style.animation = ''; } });
  }

  /* ---------- Book a call: a red sheet with one sentence to fill in ---------- */
  const TO = 'letschat@joecallingham.com';
  const bk = document.createElement('div');
  bk.className = 'bk'; bk.id = 'book'; bk.setAttribute('role', 'dialog'); bk.setAttribute('aria-modal', 'true'); bk.setAttribute('aria-labelledby', 'bk-h'); bk.dataset.lenisPrevent = '';
  bk.innerHTML = `
    <div class="bk-top"><h2 id="bk-h" class="t-small">Book a call</h2><button type="button" class="bk-x ul">Close</button></div>
    <form class="bk-form" novalidate>
      <p class="bk-say">Y’alright? I’m <label class="bk-in"><span class="sr">Your name</span><input name="name" autocomplete="name" required maxlength="100" placeholder="your name"></label>.
        I’m free <label class="bk-in"><span class="sr">When you’re free</span><input name="when" required maxlength="120" placeholder="Tuesday pm"></label>.
        Reach me on <label class="bk-in"><span class="sr">Email or phone number</span><input name="contact" autocomplete="email" required maxlength="120" placeholder="email or phone"></label>.</p>
      <input class="bk-hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="bk-foot"><p class="bk-err" role="alert"></p><button type="submit" class="btn">Send <svg class="arw" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 3v5.5H3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button></div>
    </form>
    <div class="bk-done" hidden><h2>Thanks.</h2><p class="bk-done-txt"></p></div>`;
  document.body.append(bk);
  let opener = null;
  const open = btn => {
    opener = btn; bk.classList.remove('shut'); root.classList.add('bk-open'); lenis && lenis.stop();
    setTimeout(() => $('input', bk).focus({ preventScroll: true }), 500);
  };
  const close = () => {
    bk.classList.add('shut'); root.classList.remove('bk-open'); lenis && lenis.start();
    opener && opener.focus({ preventScroll: true });
  };
  $$('[data-book]').forEach(b => b.addEventListener('click', () => open(b)));
  $('.bk-x', bk).addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('bk-open')) close(); });
  const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s), isPhone = s => (s.match(/\d/g) || []).length >= 7 && !/[^\d\s+()-]/.test(s);
  $('.bk-form', bk).addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target, err = $('.bk-err', form), go = $('button[type=submit]', form), inputs = $$('.bk-in input', form);
    const f = new FormData(form), v = k => String(f.get(k) || '').trim();
    const name = v('name'), when = v('when'), contact = v('contact'), okC = isEmail(contact) || isPhone(contact);
    const miss = [!name && 'your name', !when && 'when you’re free', !okC && 'an email or number'].filter(Boolean);
    inputs.forEach(i => i.classList.toggle('bad', (i.name === 'name' && !name) || (i.name === 'when' && !when) || (i.name === 'contact' && !okC)));
    if (miss.length) { err.textContent = 'Add ' + miss.join(' and ').replace(/ and (?=.* and )/, ', ') + '.'; $('.bad', form)?.focus(); return; }
    go.disabled = true; go.firstChild.textContent = 'Sending ';
    let emailed = false;
    try { const r = await fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, when, contact, company: f.get('company') }) }); emailed = r.ok; } catch (_) {}
    if (!emailed) {
      const body = `Hi Joe,\n\nMy name is ${name}. I'm free ${when}, and you can reach me on ${contact}.\n`;
      location.href = `mailto:${TO}?subject=${encodeURIComponent('Book a call: ' + name)}&body=${encodeURIComponent(body)}`;
    }
    form.hidden = true; const d = $('.bk-done', bk); d.hidden = false;
    $('.bk-done-txt', d).textContent = emailed ? `Joe will be in touch on ${contact} to fix a time.` : 'Your email app has opened with the details: hit send and Joe will be in touch.';
  });
})();
