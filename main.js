/* Avg Joe — scroll-driven. Lenis glides the real page scroll (same settings as sumojoestudio.com)
   and the scroll position plays one timeline 1:1, forwards and backwards. No locking: it's continuous.
   Sections: 0 logo · 1 sentence · 2 full image · 3 big sentence · 4… services wheel · end: work */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'none';       // moves follow the scroll 1:1

  // feel — tweak these
  // touch devices get their own, more even pace and their own native scrolling
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  // Phones: lay everything out against one stable height (the screen with the browser bars hidden),
  // so the bars sliding in and out while you scroll never move anything.
  const vhProbe = document.createElement('div');
  vhProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100lvh;pointer-events:none;visibility:hidden';
  document.documentElement.appendChild(vhProbe);
  const VH = () => TOUCH ? Math.max(vhProbe.offsetHeight, innerHeight) : innerHeight;
  // ...but centre things on the area you can see with the bars showing (the small viewport)
  const svProbe = document.createElement('div');
  svProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;pointer-events:none;visibility:hidden';
  document.documentElement.appendChild(svProbe);
  const SVH = () => TOUCH ? Math.min(svProbe.offsetHeight || innerHeight, VH()) : innerHeight;
  const UNIT = TOUCH ? 1 : 1.2;   // desktop back to the pace before 25 Nov evening; screens of scrolling per section (higher = slower)
  const CROP = 0.5;          // how much the frame crops (vs scales) mid-move: 0 = only scales, 1 = only crops; none at the ends
  // scroll lengths (in sections) for the first three moves, which need a slower pace than the rest
  // screens of scrolling each intro move takes; ?tune on the address opens a panel to set them live (saved in this browser only)
  const TN = TOUCH ? { part: 0.7, expand: 0.42, rise: 0.58, retract: 0.7, wheelIn: 0.8, swipe: 1.2, glide: 0.07 }
                   : { part: 1.5, expand: 1.6, rise: 0.9, retract: 1.6, wheelIn: 0.6, swipe: 1.2, glide: 0.07 };
  const TUNE = /[?&]tune\b/.test(location.search);
  const TN0 = { ...TN };
  if (TUNE) try { Object.assign(TN, JSON.parse(localStorage.getItem('avgTune' + (TOUCH ? 'Touch' : 'Desk')) || '{}')); } catch (e) {}
  const EXPAND = TOUCH ? 0.42 : 0.64;   // timeline split of the open section: the image expand, then Avg and Joe settling (their scroll lengths are TN.expand and TN.rise)
  const HOLD = 0;            // screens of scrolling where nothing moves once the image has settled into the big sentence
  const WS = 0.2;            // screens of scrolling per word on the wheel (matched to the page's scroll speed)
  const SWAP_EVERY = 85;     // px of scrolling between typeface changes in the rotation words
  const TRACK = 0.05;        // rotation words: tracking -50

  // Each face is scaled so its lowercase (o, x, n) is exactly as tall as Nuckle's: measured from the font files
  const SIZE = { avebury: 0.919, campground: 1.665, 'gilroy-heavy': 1.136, kelsi: 0.687, postoni: 1.289,
    'iowan-black': 1.148, 'iowan-black-italic': 1.164, 'snell-black': 1.521 };
  const ROT = ['avebury', 'campground', 'gilroy-heavy', 'kelsi', 'postoni', 'iowan-black', 'iowan-black-italic', 'snell-black'];

  // Services on the wheel, each with the work that pops in beside it.
  // x/y are % of the screen, w is rem, ar is width/height. href is ready for case-study links.
  const SERVICES = [
    { name: 'AI Production',   desc: "We art direct every frame, then AI handles the production, so your imagery and film keep up with how often you post.", works: [] },
    { name: 'Art Direction',   desc: "We set the look of every shoot, campaign and drop, so each frame feels like it came from the same hand.", works: [] },
    { name: 'Branding',        desc: "We find what makes you you, then shape it into a name, a mark and a voice people remember.", works: [] },
    { name: 'Design',          desc: "We curate every typeface, colour and grid around your brand, then build it into a design system that grows with you.", works: [] },
    { name: 'Digital',         desc: "Websites and apps that move nicely, load fast and feel easy on any screen.", works: [] },
    { name: 'Packaging',       desc: "Packs that earn their spot on the shelf, from structure and print to the moment they're opened.", works: [] },
    { name: 'Strategy',        desc: "We dig into your audience and your market first, so every creative call has a reason behind it.", works: [] },
    { name: 'Visual Identity', desc: "Logo, type, colour and imagery pulled into one kit your team can use without us.", works: [] },
  ];

  const el = {
    avg: $('#logo-avg'), joe: $('#logo-joe'), line: $('#s-line'), slot1: $('#slot1'), hero: $('#hero'),
    more: $('#more'), big: $('#s-big'), slot2: $('#slot2'), wheel: $('#s-wheel'), wbg: $('#wheel-bg'), list: $('#wheel-list'),
    works: $('#works'), cases: $('#s-cases'), veil: $('#veil'), say: $('.say'),
    notch: $('.notch'),
  };

  const more = el.more;
  const SPIN = 1 / WS;                // wheel speed: words per screen of scrolling, used everywhere
  const wp = { v: -SPIN };
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
  const cssPx = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) * rem();

  /* ---------- letters that rotate through typefaces ---------- */
  // Each letter sits in a fixed, zero-height box (its resting width), so nothing outside the word ever moves.
  // When a letter changes face, the letters slide sideways to re-space the word around it.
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
      this.ls = [...this.text].map(ch => {
        const s = document.createElement('span');
        s.className = 'cy'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
        node.appendChild(s); return s;
      });
    }
    font(s, f) { s.style.fontFamily = f ? `"r-${f}"` : ''; s.style.fontSize = SIZE[f] ? SIZE[f] + 'em' : ''; }
    measure() {
      const r = rem();
      this.fs = parseFloat(getComputedStyle(this.el).fontSize);
      this.box = [...this.text].map((ch, i) => Math.max(1, advance(ch, this.final[i], this.fs) - TRACK * this.fs));
      this.ls.forEach((s, i) => { s.style.width = (this.box[i] / r).toFixed(3) + 'rem'; this.font(s, this.cur[i]); });
      this.layout(false);
    }
    layout(animate = true) {          // centre the letters (at their current faces) inside the word's fixed width
      const adv = [...this.text].map((ch, i) => advance(ch, this.cur[i], this.fs) - TRACK * this.fs);
      const total = this.box.reduce((a, b) => a + b, 0), used = adv.reduce((a, b) => a + b, 0);
      let x = (total - used) / 2, bx = 0;
      this.ls.forEach((s, i) => {
        const dx = x + adv[i] / 2 - (bx + this.box[i] / 2);
        if (animate && !RM) gsap.to(s, { x: dx, duration: 0.45, ease: 'power3.out', overwrite: true });
        else gsap.set(s, { x: dx });
        x += adv[i]; bx += this.box[i];
      });
    }
    step() {                          // one letter (moving along the word) changes face
      const i = this.n++ % this.ls.length;
      let f; do { f = Math.random() < 0.15 ? '' : ROT[Math.floor(Math.random() * ROT.length)]; } while (f === this.cur[i]);
      this.cur[i] = f;
      this.font(this.ls[i], f);
      this.layout();
    }
  }
  const cy = { studio: new Cycler($('#cy-studio')), craft: new Cycler($('#cy-craft')), brand: $('#cy-brand') ? new Cycler($('#cy-brand')) : null };

  /* ---------- wheel ---------- */
  const STEP = 12, RADIUS = 37.5;     // degrees between words, rem from the pivot
  const WE = 4 + (SERVICES.length - 1) * WS;     // wheel end
  const END = WE + 1;                 // work section fully in
  const RESTS = [0, 1, 2, 3, ...SERVICES.map((_, i) => 4 + i * WS), END];   // used by the arrow keys

  const items = SERVICES.map((s, i) => {
    const li = document.createElement('li');
    li.textContent = s.name;
    li.addEventListener('click', () => { const t = tl.time(); if (t > 3.6 && t < WE + 0.4) goTo(4 + i * WS); });
    el.list.appendChild(li);
    return li;
  });
  const cards = SERVICES.map(s => s.works.map(w => {
    const a = document.createElement('a');
    a.className = 'work'; a.href = w.href;
    a.style.cssText = `left:${w.x}%;top:${w.y}%;width:${w.w}rem`;
    a.innerHTML = `<div class="ph" style="aspect-ratio:${w.ar}"><img src="img/${w.img}.jpg" alt=""></div><span>View Case Study ↘</span>`;
    a.setAttribute('aria-label', `${s.name}: view case study`);
    el.works.appendChild(a);
    return a;
  }));
  function layoutWheel() {
    const r = rem() / 16;
    items.forEach((li, i) => {
      const d = i - wp.v, ad = Math.abs(d);
      li.style.transform = `rotate(${(d * STEP).toFixed(3)}deg) translate(${RADIUS}rem,-50%)`;
      li.style.filter = ad < 0.3 ? 'none' : `blur(${Math.min(16, (ad - 0.3) * 5.5 * r).toFixed(2)}px)`;
      li.style.opacity = ad > 4.6 ? 0 : Math.max(0.12, 1 - ad * 0.22).toFixed(3);
    });
  }
  /* a short line about each capability, beside the wheel; it swaps word by word as each one comes into focus */
  const descEl = document.createElement('p');
  descEl.id = 'wheel-desc'; descEl.setAttribute('aria-live', 'polite');
  el.wheel.appendChild(descEl);
  let descTl = null;
  function showDesc(i) {
    if (descTl) descTl.kill();
    const out = descEl.children.length ? descEl.children : null;
    descTl = gsap.timeline();
    if (out) descTl.to(out, { autoAlpha: 0, y: '-0.4em', duration: RM ? 0.01 : 0.18, ease: 'power2.in', stagger: RM ? 0 : 0.004 });
    descTl.add(() => {
      descEl.textContent = '';
      if (i < 0) return;
      SERVICES[i].desc.split(' ').forEach((w, k, all) => {
        const s = document.createElement('span'); s.className = 'dw'; s.textContent = w;
        descEl.appendChild(s); if (k < all.length - 1) descEl.appendChild(document.createTextNode(' '));
      });
      gsap.fromTo(descEl.children, { autoAlpha: 0, y: '0.7em' },
        { autoAlpha: 1, y: 0, duration: RM ? 0.01 : 0.5, ease: 'power3.out', stagger: RM ? 0 : 0.018 });
    });
  }
  function showWorks(i) {
    showDesc(i);
    cards.forEach((set, k) => {
      if (k === i) {
        gsap.fromTo(set, { autoAlpha: 0, scale: 0.7, y: 24 },
          { autoAlpha: 1, scale: 1, y: 0, duration: RM ? 0.01 : 0.6, ease: 'back.out(1.7)', stagger: 0.07, overwrite: true });
      } else {
        gsap.to(set, { autoAlpha: 0, scale: 0.8, y: -12, duration: RM ? 0.01 : 0.22, ease: 'power2.in', overwrite: true });
      }
    });
    items.forEach((li, k) => li.setAttribute('aria-current', k === i ? 'true' : 'false'));
  }

  /* ---------- nav: stays on Studio ---------- */
  // The middle button talks: its words change with where you are (and with what you hover).
  // the middle of the notch always books a call now (hovering it says "Pick a time")
  const SAYS = { top: 'Scroll down', big: 'Book a Call', wheel: 'Book a Call', pick: 'Book a Call', work: 'Book a Call', end: 'Book a Call', soon: 'Book a Call', play: 'Pick a time', beat: 'Book a Call', info: 'Book a Call' };
  let saying = 'Studio', sayTl = null, hoverSay = null;
  function say(text) {
    { const c = document.documentElement.classList; if (c.contains('bk-on')) text = c.contains('navtop') && c.contains('bk-dirty') ? 'Send ↘' : 'Close'; }   // while the form is open, the middle button closes it (?top: sends it once they've typed)
    if (text === saying) return;
    saying = text;
    if (sayTl) sayTl.kill();
    if (RM) { el.say.textContent = text; return; }
    sayTl = gsap.timeline()
      .to(el.say, { yPercent: -70, autoAlpha: 0, duration: 0.16, ease: 'power2.in' })
      .add(() => { el.say.textContent = text; navLetters(el.say); })
      .fromTo(el.say, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.32, ease: 'power3.out' });
  }
  function navState() {
    const t = tl ? tl.time() : 0;
    const past = cur - endPx - room;
    const where = past > VH() * 0.4 ? 'end' : t >= WE + 0.5 ? 'work' : t >= 3.6 ? 'wheel' : t >= 2.6 ? 'big' : 'top';
    const down = where === 'top' && !beatOpen && cur <= 2;   // before any scrolling the middle button says Scroll down; Book call as soon as they scroll
    say(beatOpen ? SAYS.beat : down ? 'Scroll down' : SAYS[hoverSay && (hoverSay !== 'pick' || where === 'wheel') ? hoverSay : where === 'top' ? 'big' : where]);
    if (downOn !== down) { downOn = down; document.documentElement.classList.toggle('nb-down', down); el.say.parentNode.setAttribute('aria-label', down ? 'Scroll down' : 'Book a call'); }
    if (workBtn._on !== (where === 'work')) { workBtn._on = where === 'work'; workBtn.classList.toggle('on', workBtn._on); }
  }
  let downOn = null;
  const workBtn = $('.nb[data-k="work"]');
  function setNav() { navState(); }

  /* ---------- the timeline ---------- */
  let tl, geo = null;
  const heroImg = $('#hero video');
  heroImg.src = (TOUCH || innerWidth < 760) ? heroImg.dataset.srcPhone : heroImg.dataset.src;   // phones: lighter film   // the Out-of-Office film (was the mushroom image)
  function measure() {
    const vw = innerWidth, vh = VH(), r = rem();
    document.documentElement.style.setProperty('--vhs', vh + 'px');
    const vs = SVH(); document.documentElement.style.setProperty('--vsm', vs + 'px');
    el.slot1.style.removeProperty('--w'); gsap.set(el.slot1, { clearProps: '--w' });
    gsap.set([el.avg, el.joe, el.line, el.big, ...$$('.big .ln'), more], { clearProps: 'transform' });
    const rect = n => { const b = n.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; };
    el.slot1.style.setProperty('--w', 0); const s0 = rect(el.slot1);
    el.slot1.style.setProperty('--w', 1); const s1 = rect(el.slot1);
    el.slot1.style.setProperty('--w', 0);
    const s2 = rect(el.slot2);

    const wa = el.avg.offsetWidth, wj = el.joe.offsetWidth, h = el.avg.offsetHeight;
    const pad = cssPx('--pad'), gap = 0.36 * r, fr = cssPx('--frame');
    // line Joe's baseline up with Avg's (different faces sit differently in their boxes)
    const base = n => { const m = document.createElement('i'); m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; n.appendChild(m); const y = m.offsetTop; m.remove(); return y; };
    const jy = base(el.avg) - base(el.joe);
    const phone = matchMedia('(max-width:760px)').matches;
    const mid = (vs - h) / 2, low = pad * 0.95;   // Avg Joe live at the top on every screen (desktop too since 30 Nov); logos.js takes them to the bottom for the footer
    const ax0 = (vw - (wa + gap + wj)) / 2;
    return {
      vh, vw, wa, wj, gap, r, full: vw, fullH: vh,
      avg: [{ x: ax0, y: mid }, { x: pad, y: mid }, { x: pad, y: low }],
      joe: [{ x: ax0 + wa + gap, y: mid + jy }, { x: vw - pad - wj, y: mid + jy }, { x: vw - pad - wj, y: low + jy }],
      hero: [s1, s1, { x: 0, y: 0, width: vw, height: vh }, s2, { ...s2, y: s2.y - vh }],
      bigFs: parseFloat(getComputedStyle($('.big')).fontSize),
    };
  }

  function build() {
    const keep = tl ? tl.time() : 0;
    if (tl) tl.kill();
    const P = measure(), vh = P.vh;
    heroImg.style.width = P.full + 'px'; heroImg.style.height = P.fullH + 'px';
    const lines = $$('.big .ln');
    // starting state
    gsap.set(el.avg, P.avg[0]); gsap.set(el.joe, P.joe[0]); gsap.set(el.hero, P.hero[0]);
    gsap.set(el.line, { x: 0, y: 0, scale: 1, autoAlpha: 1, color: '#0b0b0b' });   // dark on the off-white start (white again once the film fills the screen)
    gsap.set(el.slot1, { '--w': 1 });   // the sentence starts in its final position
    gsap.set(el.big, { autoAlpha: 0, y: 0 });
    gsap.set(lines, { autoAlpha: 0, y: P.bigFs * 0.45 });
    gsap.set(el.wheel, { y: 0, autoAlpha: 0 });
    gsap.set(el.cases, { y: vh, visibility: 'visible' });
    gsap.set(el.wbg, { opacity: 0 });
    wp.v = -SPIN;

    tl = gsap.timeline({ paused: true, defaults: { ease: EASE, duration: 1 } });
    const ft = (t, from, to, at, extra = {}) => tl.fromTo(t, from, { ...to, immediateRender: false, ...extra }, at);

    // 0 → 1: Avg Joe part to the edges; the gap between them uncovers the image first, then the words
    ft(el.avg, P.avg[0], P.avg[1], 0); ft(el.joe, P.joe[0], P.joe[1], 0);

    // 1 → 2: the image opens to fill the frame while the sentence closes up over it;
    //        then Avg (leading) and Joe drop to the bottom
    ft(el.hero, P.hero[1], P.hero[2], 1, { duration: EXPAND });
    ft(el.line, { color: '#0b0b0b' }, { color: '#ffffff' }, 1.1, { duration: 0.25 });
    const dropDur = 0.96 - (EXPAND + 0.02);                          // the rest of the section after the image opens
    ft(el.avg, P.avg[1], P.avg[2], 1 + EXPAND + 0.02, { duration: dropDur });    // only once the image is fully open; linear, so it moves 1:1 with the scroll
    ft(el.joe, P.joe[1], P.joe[2], 1 + EXPAND + 0.05, { duration: dropDur - 0.01 });
    ft(el.slot1, { '--w': 1 }, { '--w': 0 }, 1, { duration: EXPAND });   // the sentence closes up while the image expands
    tl.set(el.big, { autoAlpha: 1 }, 1.99);

    // 2 → 3: the frame crops in to its place in the big sentence; the small sentence stays put and fades,
    //        while the big sentence animates in line by line (the frame crops in; the image doesn't shrink)
    ft(el.hero, P.hero[2], P.hero[3], 2);
    // the small sentence stays put at the same size and fades out as the frame crops in past it
    ft(el.line, { autoAlpha: 1 }, { autoAlpha: 0 }, 2.3, { duration: 0.38, ease: 'power1.in' });
    lines.forEach((ln, i) => ft(ln, { autoAlpha: 0, y: P.bigFs * 0.45 }, { autoAlpha: 1, y: 0 }, 2.1 + i * 0.18, { duration: 0.55, ease: 'power2.out' }));
    // "Find out more" sits well clear under the sentence and travels at its own pace: it rises in from further down,
    // settles as the sentence does, then trails and fades as the sentence leaves, so the two never move as one block
    const lastLn = lines[lines.length - 1].getBoundingClientRect();
    // (the lines are parked 0.45em low at this point, so take that back off)
    more.style.top = (lastLn.bottom - P.bigFs * 0.45 + P.bigFs * (matchMedia('(max-width:760px)').matches ? 1.2 : 0.9)) + 'px';
    gsap.set(more, { xPercent: -50, y: vh * 0.55, autoAlpha: 0 });
    ft(more, { y: vh * 0.55 }, { y: 0 }, 2.35, { duration: 0.65 });
    ft(more, { autoAlpha: 0 }, { autoAlpha: 1 }, 2.55, { duration: 0.35 });

    // 3 → 4: everything but the logo and nav moves up, the wheel comes in spinning
    const LAG = 0.05;   // each line leaves slightly after the one above starts (Joe, 30 Nov)
    const LD = [0.78, 0.87, 0.96];   // each line leaves at its own speed (the top one fastest), blurring as it goes (Joe, 30 Nov)
    lines.forEach((ln, i) => { ft(ln, { y: 0 }, { y: -vh }, 3 + i * LAG, { duration: LD[i] || 1 }); ft(ln, { filter: 'blur(0px)' }, { filter: 'blur(14px)' }, 3 + i * LAG, { duration: (LD[i] || 1) * 0.8, ease: 'none' }); });
    ft(more, { y: 0 }, { y: -vh * 0.55 }, 3);                         // trails behind the sentence on the way out (the gap opens up)...
    ft(more, { autoAlpha: 1 }, { autoAlpha: 0 }, 3.12, { duration: 0.3 });   // ...and fades before the wheel settles in
    ft(el.hero, P.hero[3], P.hero[4], 3 + LAG, { duration: LD[1] });
    ft(el.hero, { filter: 'blur(0px)' }, { filter: 'blur(14px)' }, 3 + LAG, { duration: LD[1] * 0.8, ease: 'none' });                     // the picture sits in the second line, so it leaves with it
    ft(el.wheel, { autoAlpha: 0 }, { autoAlpha: 1 }, 3, { duration: 0.3 });   // the wheel doesn't slide in: it's in place and just rotates in
    ft(wp, { v: -SPIN }, { v: 0 }, 3);                               // spins in at the same speed
    ft(el.wbg, { opacity: 0 }, { opacity: 1 }, 3.2, { duration: 0.8 });

    // 4 → WE: the wheel turns, one word per WS
    ft(wp, { v: 0 }, { v: SERVICES.length - 1 }, 4, { duration: WE - 4 });

    // WE → END: the work comes up
    ft(wp, { v: SERVICES.length - 1 }, { v: SERVICES.length - 1 + SPIN }, WE);   // keeps spinning as it leaves
    ft(el.wheel, { autoAlpha: 1 }, { autoAlpha: 0 }, WE + 0.05, { duration: 0.4 });
    ft(el.wbg, { opacity: 1 }, { opacity: 0 }, WE, { duration: 0.75, ease: 'sine.inOut' });
    ft(el.cases, { y: vh }, { y: 0 }, WE);

    geo = P;
    tl.eventCallback('onUpdate', onTime);
    tl.time(keep, false); onTime();
  }

  // Each style write costs the browser work, so only write when a value actually changes.
  const lastStyle = new WeakMap();
  function put(node, prop, val) {
    let m = lastStyle.get(node); if (!m) lastStyle.set(node, m = {});
    if (m[prop] === val) return;
    m[prop] = val;
    if (prop.startsWith('--')) node.style.setProperty(prop, val); else node.style[prop] = val;
  }
  let shown = -2, lastWheelV = null;
  function onTime() {
    const t = tl.time();
    document.documentElement.classList.toggle('nav-wait', t < 1 + EXPAND - 0.02);
    document.documentElement.classList.remove('big-light');
    document.documentElement.classList.toggle('intro-light', t < 1 + EXPAND + 0.06);   // off-white until the film fills the screen, then black (Joe, 30 Nov)   // off-white from "blending craft & AI" through the categories; it switches while the film fills the screen (Joe, 2 Dec)   // the notch only comes in once the opening picture has filled the frame (Joe, 30 Nov)
    if (wp.v !== lastWheelV) { lastWheelV = wp.v; layoutWheel(); }        // the wheel only redraws when it turns
    // The frame's size and position come straight from the timeline (no measuring the page).
    const w = gsap.getProperty(el.hero, 'width'), h = gsap.getProperty(el.hero, 'height');
    const hx = gsap.getProperty(el.hero, 'x'), hy = gsap.getProperty(el.hero, 'y');
    // The film scales with its frame part of the way (CROP) and the frame crops the rest; strongest mid-move,
    // nothing at either end. It's moved with a GPU transform only (never resized), which keeps scrolling smooth.
    const pIn = gsap.utils.clamp(0, 1, (t - 1) / EXPAND), pOut = gsap.utils.clamp(0, 1, t - 2);
    const crop = CROP * (t < 2 ? Math.sin(Math.PI * pIn) : Math.sin(Math.PI * pOut));
    const iw = w + (geo.full - w) * crop, ih = h + (geo.fullH - h) * crop;
    const s = Math.max(iw / geo.full, ih / geo.fullH);
    const tx = (w - geo.full * s) / 2, ty = (h - geo.fullH * s) / 2;
    put(heroImg, 'transform', `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${s.toFixed(4)})`);
    if (t < 1) {
      // As Avg and Joe part, the gap between them uncovers the image first, then the words outward from it.
      const pad = geo.gap * 1.6, vw = geo.vw;
      const gl = gsap.getProperty(el.avg, 'x') + geo.wa + pad;      // gap left edge (viewport x)
      const gr = gsap.getProperty(el.joe, 'x') - pad;               // gap right edge
      const hb = { left: hx, top: hy, right: hx + w, bottom: hy + h };
      if (gr <= gl) {
        put(heroImg, 'clipPath', 'inset(0 0 0 100%)');
        put(el.line, '--l', vw / 2 + 'px'); put(el.line, '--r', vw / 2 + 'px');
        put(el.line, '--t', hb.top.toFixed(1) + 'px'); put(el.line, '--b', (geo.vh - hb.bottom).toFixed(1) + 'px');
      } else {
        // vertically, the reveal starts as the image's own band and grows to the whole sentence once the gap passes the image
        const q = gsap.utils.clamp(0, 1, (hb.left - gl) / (geo.vw * 0.18)), band = 1 - q;
        put(el.line, '--t', (hb.top * band - geo.vh * 2 * q).toFixed(1) + 'px');
        put(el.line, '--b', ((geo.vh - hb.bottom) * band - geo.vh * 2 * q).toFixed(1) + 'px');
        // the gap, in the film's own (unscaled) coordinates
        const Ls = Math.max(0, gl - hb.left), Rs = Math.max(0, hb.right - gr);
        const L = (Ls - tx) / s, R = (tx + geo.full * s - (w - Rs)) / s;
        put(heroImg, 'clipPath', `inset(0 ${Math.max(0, R).toFixed(1)}px 0 ${Math.max(0, L).toFixed(1)}px)`);
        const tl_ = Math.min(gl, hb.left), tr_ = Math.max(gr, hb.right);   // words start at the image's edges
        put(el.line, '--l', Math.max(0, tl_).toFixed(1) + 'px');
        put(el.line, '--r', Math.max(0, vw - tr_).toFixed(1) + 'px');
      }
    } else {
      put(el.line, '--l', '0px'); put(el.line, '--r', '0px'); put(el.line, '--t', '-200%'); put(el.line, '--b', '-200%');
      put(heroImg, 'clipPath', 'none');
    }
    // the frame's corners round off gradually as it moves away from filling the screen
    const fullness = Math.min(1, w / geo.full);
    put(el.hero, 'borderRadius', (Math.round(Math.min(0.16 * Math.min(w, h), (1 - fullness) * 1.8 * geo.r) * 2) / 2) + 'px');
    // work pops in beside whichever word is in focus
    const wv = Math.round(wp.v);
    const wi = t > 3.6 && wv >= 0 && wv <= SERVICES.length - 1 ? wv : -1;
    if (wi !== shown) { shown = wi; showWorks(wi); }
  }

  /* ---------- intro: at the top, Avg and Joe open on their own to show an icon or image ---------- */
  // Loops until you scroll; then they close up and the scroll sequence takes over. Back at the top, it starts again.
  const introItems = $$('#intro > *');
  const gapState = { s: 0 };          // how far each of Avg / Joe is pushed out (px); separate from the scroll timeline
  const yOf = n => (n.style.translate || '0px 0px').split(' ')[1] || '0px';   // keep logos.js's footer move (translate y) intact
  const applyGap = () => { el.avg.style.translate = `${(-gapState.s).toFixed(2)}px ${yOf(el.avg)}`; el.joe.style.translate = `${gapState.s.toFixed(2)}px ${yOf(el.joe)}`; };
  let introTl = null, introWait = 0;
  /* the open/close ease measured from Joe's AVG_JOE.mp4: cubic-bezier(.35,.05,.1,1) over 1s (fits the video within ~1px);
     closing is the same curve played backwards */
  const bezier = (x1, y1, x2, y2) => x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let k = 0; k < 24; k++) { t = (lo + hi) / 2; const bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3; if (bx < x) lo = t; else hi = t; }
    return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3;
  };
  const EASE_OPEN = bezier(0.35, 0.05, 0.1, 1), EASE_CLOSE = bezier(0.9, 0, 0.65, 0.95), OPEN_T = 1.0, DARK_AT = 0.34;
  function introStart() {
    if (RM || introTl) return;
    const r = rem();
    gsap.set(introItems, { xPercent: -50, yPercent: -50 });
    introTl = gsap.timeline({ repeat: -1, delay: 0.5 });
    document.documentElement.classList.add('intro-run');
    introItems.forEach((it, i) => {
      const half = it.getBoundingClientRect().width / 2 + 0.85 * r, o = 'open' + i;
      introTl
        .addLabel(o)
        .to(gapState, { s: half, duration: OPEN_T, ease: EASE_OPEN, onUpdate: applyGap }, o)
        .call(() => introDark(true), null, o + '+=' + DARK_AT)                // black comes in ~63% of the way open, as in the video...
        .fromTo(it, { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: 'power2.out' }, o + '+=0.3')
        .to(it, { autoAlpha: 0, scale: 0.92, duration: 0.35, ease: 'power2.in' }, o + '+=' + (OPEN_T + 1.5))
        .to(gapState, { s: 0, duration: OPEN_T, ease: EASE_CLOSE, onUpdate: applyGap }, o + '+=' + (OPEN_T + 1.6))
        .call(() => introDark(false), null, o + '+=' + (OPEN_T + 1.6 + OPEN_T - DARK_AT))   // ...and leaves at the mirrored point on the way back
        .to({}, { duration: 0.45 });
    });
  }
  const introDark = on => document.documentElement.classList.toggle('intro-dark', on);
  function introStop() {
    clearTimeout(introWait);
    if (!introTl) return;
    introTl.kill(); introTl = null;
    introDark(false); document.documentElement.classList.remove('intro-run');
    gsap.to(introItems, { autoAlpha: 0, scale: 0.92, duration: 0.25, ease: 'power2.in', overwrite: true });
    gsap.to(gapState, { s: 0, duration: 0.45, ease: 'power3.out', onUpdate: applyGap, overwrite: true });
  }
  function introCheck() {             // called on every scroll update
    if (cur > 2) { introStop(); return; }
    if (introTl) return;
    clearTimeout(introWait);
    introWait = setTimeout(() => { if (cur <= 2) introStart(); }, 1200);
  }

  /* ---------- smooth scroll: Lenis (same settings as sumojoestudio.com) ---------- */
  const lenis = new Lenis({
    // wheel and trackpad (desktop): the smooth glide from before 25 Nov evening, lerp 0.055. Touch: Lenis drives it at its standard feel (no custom speeds),
    // so the iPhone Safari bar sliding in and out can't make it stick. Lenis also runs the glides for the buttons.
    smoothWheel: !TOUCH, lerp: 0.055, wheelMultiplier: 1, syncTouch: true, syncTouchLerp: TN.glide, touchInertiaExponent: 1.7, touchMultiplier: TN.swipe, autoRaf: false,   // touch feel Joe set on his iPhone (25 Nov)
  });
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const spacer = $('#scroll-space');
  const foot = $('#foot');
  let room = 0, sroom = 0, held = 0, footExtra = 0, unit = 1, endPx = 0, maxPx = 0, cur = 0, ready = false, veiling = false, brandOn = false, travel = 0;
  // scroll position <-> timeline time; section 1->2 is OPEN_LEN screens long, every other section one screen
  // knots of [timeline time, screens scrolled]: section 1-2 is OPEN_LEN long, and there is a HOLD at 3 (a pause on the big sentence)
  const KNOTS = () => { const a = TN.part, x = a + TN.expand, b = x + TN.rise, c = b + TN.retract, d = c + HOLD; const e = d + TN.wheelIn, f = e + WE - 4; return [[0, 0], [1, a], [1 + EXPAND, x], [2, b], [3, c], [3, d], [4, e], [WE, f], [END, f + (END - WE) * (TOUCH ? 0.8 : 1)]]; };   // the steps into and out of the wheel are short (shorter still on phones), so no long empty gaps   // the big sentence -> wheel step is 0.6 of a screen, so there's no long empty gap between them
  const pxOf = t => { const k = KNOTS(); for (let i = 1; i < k.length; i++) { const [t0, s0] = k[i - 1], [t1, s1] = k[i]; if (t <= t1 && t1 > t0) return unit * (s0 + (t - t0) / (t1 - t0) * (s1 - s0)); } const [tl1, sl1] = k[k.length - 1]; return unit * (sl1 + t - tl1); };
  const tOf = px => { const s = px / unit, k = KNOTS(); for (let i = 1; i < k.length; i++) { const [t0, s0] = k[i - 1], [t1, s1] = k[i]; if (s <= s1) return s1 > s0 ? t0 + (s - s0) / (s1 - s0) * (t1 - t0) : t1; } const [tl1, sl1] = k[k.length - 1]; return tl1 + s - sl1; };
  function metrics() {
    const t = unit > 1 ? Math.min(tOf(cur), END) : 0, past = Math.max(0, cur - endPx);
    unit = VH() * UNIT;
    endPx = pxOf(END);
    // a see-through tail after the last case study, so it scrolls all the way up under the held Case Studies bar before the
    // title and bar move off; the footer shows through the tail, exactly as when the section slid up
    const tail = $('.cases-tail'), mk = null, cbar = $('.cases-over > .sec-title'), bkh = $('.bk-home');
    let T = 0; held = 0;
    if (tail && cbar) { tail.style.height = '0px'; const pinned = (parseFloat(getComputedStyle(cbar).top) || 0) + cbar.offsetHeight - 1; held = pinned; T = Math.max(0, Math.round(el.cases.clientHeight - (bkh && el.cases.contains(bkh) ? bkh.offsetHeight : 0) - pinned)); const lc = [...el.cases.querySelectorAll('article.case')].pop(); if (lc) T += Math.max(0, Math.round(lc.getBoundingClientRect().bottom - tail.getBoundingClientRect().top));   // the last case study's box runs past the tail's start: add that, so all of it clears the bar
      tail.style.height = T + 'px'; }
    room = Math.max(0, el.cases.scrollHeight - el.cases.clientHeight - T);
    sroom = room + T;
    // phones: the footer can be taller than the screen you can see, so leave room to scroll the rest of it into view
    footExtra = foot ? Math.max(0, Math.max(...[...foot.children].map(c => c.offsetTop + c.offsetHeight)) - SVH()) : 0;
    maxPx = endPx + sroom + Math.max(VH() - T, held + 2) + footExtra;   // after the tail: far enough that the held title and bar leave the screen completely   // + one screen so the work slides up off
    spacer.style.height = (maxPx + VH()) + 'px';   // the tallest the screen gets, so the end is reachable with the browser bars showing or hidden
    lenis.resize();
    const to = t < END ? pxOf(t) : endPx + past;
    lenis.scrollTo(to, { immediate: true, force: true });
    cur = to;
  }
  let lastSt = -1;
  function render() {
    const t = Math.min(tOf(cur), END);
    if (Math.abs(t - tl.time()) > 1e-5) tl.time(t);
    const past = Math.max(0, cur - endPx);
    const st = Math.min(past, sroom);
    if (Math.abs(lastSt - st) > 0.5) { el.cases.scrollTop = st; lastSt = st; }
    if (cur >= endPx) put(el.cases, 'transform', `translate3d(0,${(-(past - st)).toFixed(1)}px,0)`);      // after the last case study, the whole section slides up off screen
    if (foot) {
      const up = Math.max(0, past - room), p = Math.min(1, up / VH());
      foot.style.visibility = up > 1 ? 'visible' : 'hidden';   // ...uncovering the footer behind it
      const rest = Math.min(footExtra, Math.max(0, up - VH()));   // then the rest of a tall footer scrolls up into view
      foot.style.setProperty('--fy', (0.75 * (1 - p) * VH() - rest).toFixed(1) + 'px');   // its contents rise into place a little behind the work (as on Malvah)
      document.documentElement.classList.toggle('cases-off', up > 0);   // the work is solid while it slides off, so the footer never shows through it
    }
    document.documentElement.classList.toggle('foot-in', past > room + VH() * 0.35);   // and the notch drops away
    navState();
  }
  lenis.on('scroll', l => {
    const prev = cur;
    cur = l.animatedScroll;
    if (!ready) return;
    scrollTick(cur - prev, l.velocity);
    render();
    introCheck();
    // rotation words only change while you're scrolling
    if (RM || veiling) return;
    travel = Math.min(travel + Math.abs(cur - prev), SWAP_EVERY * 2);
    while (travel >= SWAP_EVERY) {
      travel -= SWAP_EVERY;
      const t = tl.time();
      if (t > 0.05 && t < 2.5) cy.studio.step();
      if (t > 2.15 && t < 3.7) cy.craft.step();
      if (brandOn && cy.brand) cy.brand.step();
    }
  });
  // the work cards pop in on their own clock, so keep their cut-outs current while they animate

  const inOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function goTo(t) { lenis.scrollTo(Math.min(maxPx, pxOf(t)), { duration: 1.1, easing: inOut }); }
  function jumpTo(t) {                // nav + logo: a soft cut instead of replaying everything
    if (veiling) return;
    veiling = true;
    gsap.timeline()
      .to(el.veil, { opacity: 1, duration: RM ? 0.01 : 0.45, ease: 'power2.inOut' })
      .add(() => { lenis.scrollTo(pxOf(t), { immediate: true, force: true }); cur = pxOf(t); render(); })
      .to(el.veil, { opacity: 0, duration: RM ? 0.01 : 0.6, ease: 'power2.inOut' })
      .add(() => { veiling = false; });
  }

  // G toggles the grid overlay (for checking alignment)
  const typing = e => e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');   // keys typed into the form are the visitor's words, not shortcuts
  addEventListener('keydown', e => { if (beatOpen || typing(e)) return; if ((e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey && !e.altKey) $('#grid-ov').classList.toggle('on'); });
  addEventListener('keydown', e => {
    if (beatOpen || typing(e)) return;
    const down = ['ArrowDown', 'PageDown', ' '].includes(e.key), up = ['ArrowUp', 'PageUp'].includes(e.key);
    if (!down && !up) return;
    e.preventDefault();
    const pos = lenis.targetScroll;
    if (pos > endPx + 1 || (down && pos >= endPx - 1)) {       // work section: smooth page-by-page
      const to = down ? Math.min(maxPx, pos + innerHeight * 0.8) : Math.max(endPx, pos - innerHeight * 0.8);
      lenis.scrollTo(to, { duration: 1 });
      return;
    }
    const f = tOf(pos);
    const next = down ? RESTS.find(s => s > f + 0.01) : [...RESTS].reverse().find(s => s < f - 0.01);
    if (next !== undefined) goTo(next);
  });

  addEventListener('avgbook', e => { if (e.detail) lenis.stop(); else lenis.start(); navState(); });
  addEventListener('avgbookdirty', navState);
  const goDown = () => { const f = tOf(lenis.targetScroll), next = f < 1.99 ? 2 : RESTS.find(s => s > Math.max(2, f) + 0.01); if (next !== undefined) goTo(next); };   // to the open film, then the big sentence
  $$('.nb').forEach(a => a.addEventListener('click', e => {
    if (a.dataset.k === 'info' || a.dataset.k === 'work') return;   // Work and Info go to their pages
    e.preventDefault();
    if (a.dataset.k === 'home') { if (window.AvgBook && document.documentElement.classList.contains('bk-on')) AvgBook.close && AvgBook.close(); goTo(0); return; }   // Studio: back to the top
    if (a.dataset.k === 'book') { window.AvgBook && AvgBook.open(a); return; }
    if (a.dataset.k === 'studio' && document.documentElement.classList.contains('bk-on')) { window.AvgBook && AvgBook.open(a); return; }   // form open: the button reads Close (or Send) and does that, even at the very top
    if (a.dataset.k === 'studio' && downOn) { goDown(); return; }
    if (a.dataset.k === 'studio' && window.AvgBook) AvgBook.open(a);   // the middle button books a call
  }));
  const hov = (n, key) => { n.addEventListener('mouseenter', () => { hoverSay = key; navState(); }); n.addEventListener('mouseleave', () => { hoverSay = null; navState(); }); };
  /* nav buttons: on hover their letters run through the rotation faces. Each letter keeps the box of its Nuckle width,
     and the new face is centred in it, so the word and the other buttons never move. */
  function navLetters(node) {
    const t = node.textContent;
    node.textContent = '';
    t.split(' ').forEach((word, k) => {         // each word stays in one piece so it can't break mid-word
      if (k) node.appendChild(document.createTextNode(' '));
      const w = document.createElement('span'); w.className = 'hw';
      [...word].forEach(ch => {
        const s = document.createElement('span');
        s.textContent = ch;
        if (/\p{L}/u.test(ch)) s.className = 'hl';
        w.appendChild(s);
      });
      node.appendChild(w);
    });
    // width from the font itself (not the screen), so a hidden or scaled-down card still gets the right boxes; in rem (each letter's own font-size changes as it swaps faces)
    const cs = getComputedStyle(node), r = rem(), fs = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0;
    node.querySelectorAll('.hl').forEach(s => { s.style.width = ((advance(s.textContent, '', fs) + ls) / r).toFixed(4) + 'rem'; });
  }
  function rotateOnHover(trigger, label) {      // label() returns the element whose letters change
    let timer = 0;
    const tick = () => {
      const ls = [...label().querySelectorAll('.hl')];
      if (!ls.length) return;
      const s = ls[Math.floor(Math.random() * ls.length)];
      let f; do { f = ROT[Math.floor(Math.random() * ROT.length)]; } while (f === s.dataset.f);
      s.dataset.f = f; s.style.fontFamily = '"r-' + f + '"'; s.style.fontSize = (SIZE[f] || 1) + 'em';
    };
    const reset = () => label().querySelectorAll('.hl').forEach(s => { s.style.fontFamily = ''; s.style.fontSize = ''; delete s.dataset.f; });
    trigger.addEventListener('mouseenter', () => { if (RM || TOUCH) return; clearInterval(timer); tick(); timer = setInterval(tick, 90); });
    trigger.addEventListener('mouseleave', () => { clearInterval(timer); reset(); });
  }
  const navLabel = a => a.querySelector('.say') || a.querySelector('.nbt');
  $$('.nb').forEach(a => {
    if (!a.querySelector('.say')) {
      const word = a.textContent.trim();
      if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', word);
      const sp = document.createElement('span'); sp.className = 'nbt'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = word;
      a.textContent = ''; a.appendChild(sp);
    }
    rotateOnHover(a, () => navLabel(a));
  });
  document.fonts.ready.then(() => $$('.nb').forEach(a => navLetters(navLabel(a))));
  const csLinks = [...$$('.fw-link, .more, .more-pill').map(a => [a, a]), ...$$('.work').map(a => [a, a.querySelector('span')])];
  csLinks.forEach(([trigger, lab]) => { if (!lab.getAttribute('aria-label') && trigger === lab) lab.setAttribute('aria-label', lab.textContent.trim()); rotateOnHover(trigger, () => lab); });
  document.fonts.ready.then(() => csLinks.forEach(([, lab]) => navLetters(lab)));
  hov($('.nb[data-k="info"]'), 'info');
  hov($('.nb[data-k="studio"]'), 'play');
  $$('.work').forEach(n => hov(n, 'pick'));
  $$('.logo').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jumpTo(0); }));
  $$('a[href^="#case-"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const t = $(a.getAttribute('href'));
    if (t) lenis.scrollTo(endPx + t.offsetTop, { duration: 1.2, easing: inOut });
  }));
  $$('a[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

  // work section: reveal as it comes into view; "brand" only turns while it's on screen
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in'); io.unobserve(en.target);
  }), { threshold: 0.15 });
  // Case-study copy is split into its actual lines (re-split on resize) so each line slides up on its own.
  const heads = $$('.case h2');
  function splitLines(h) {
    const wasIn = !!h.querySelector('.line-rv.in');
    h.querySelectorAll('.line-rv').forEach(l => { io.unobserve(l); l.replaceWith(...l.childNodes); });
    h.querySelectorAll('.wd').forEach(w => w.replaceWith(w.textContent));
    h.normalize();
    const units = [];
    [...h.childNodes].forEach(n => {
      if (n.nodeType !== 3) { units.push(n); return; }
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        const s = document.createElement('span'); s.className = 'wd'; s.textContent = p;
        frag.appendChild(s); units.push(s);
      });
      n.replaceWith(frag);
    });
    const fs = parseFloat(getComputedStyle(h).fontSize);
    const lineOf = new Map(); let li = -1, lastTop = -1e9;
    units.forEach(u => { const top = u.getBoundingClientRect().top; if (top > lastTop + fs * 0.5) { li++; lastTop = top; } lineOf.set(u, li); });
    const lines = Array.from({ length: li + 1 }, () => { const s = document.createElement('span'); s.className = 'line-rv rv'; return s; });
    let curLine = 0;
    [...h.childNodes].forEach(n => { if (lineOf.has(n)) curLine = lineOf.get(n); lines[curLine].appendChild(n); });
    lines.forEach((l, i) => { l.style.transitionDelay = (i * 0.09).toFixed(2) + 's'; h.appendChild(l); if (wasIn) l.classList.add('in'); });
    return lines;
  }
  // lozenges and images slide and fade up too; siblings (each lozenge, each image) follow one after another
  $$('.rv').forEach(n => {
    const sibs = [...n.parentElement.children].filter(c => c.classList.contains('rv'));
    const i = sibs.indexOf(n);
    if (i > 0) n.style.transitionDelay = (i * (n.tagName === 'IMG' ? 0.14 : 0.07)).toFixed(2) + 's';
  });
  let revealing = false;
  const startReveal = () => { revealing = true; $$('.rv:not(.in)').forEach(n => io.observe(n)); };   // only once the work section is below the screen
  function resplit() { heads.forEach(h => splitLines(h).forEach(l => { if (revealing && !l.classList.contains('in')) io.observe(l); })); }
  cy.brand && new IntersectionObserver(es => es.forEach(en => { brandOn = en.isIntersecting; })).observe(cy.brand.el);
  $$('#s-cases img').forEach(i => i.addEventListener('load', () => ready && metrics()));

  /* ---------- the drum machine (from the Sumo Joe Studio site), brought up by Studio ---------- */
  // Loaded only the first time it's opened, so it costs nothing until then.
  let beatOpen = false, beatLoading = false;
  function loadBeat(cb) {
    if (window.AvgBeat) return cb();
    addEventListener('avgbeat-ready', cb, { once: true });
    if (beatLoading) return;
    beatLoading = true;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'beat/beat.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'beat/beat.js'; s.async = true; document.body.appendChild(s);
  }
  addEventListener('avgbeat', e => {
    beatOpen = !!e.detail;
    if (beatOpen) lenis.stop(); else lenis.start();     // the page stays put while you play
    $('.nb[data-k="studio"]').setAttribute('aria-expanded', String(beatOpen));
    navState();
  });

  /* ---------- sound: the same interface sounds as sumojoestudio.com, synthesised (no files) ---------- */
  // Browsers only allow sound after a click or tap, so it starts with your first one.
  let actx = null, master = null, hoverAt = 0, tickAt = 0, tickTravel = 0, lastHover = null;
  function audio() {
    if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination); }
    if (actx.state !== 'running') actx.resume();
    return actx;
  }
  function blip(f0, f1, dur, vol, type = 'sine') {
    if (!actx || actx.state !== 'running') return;
    const t = actx.currentTime + 0.002, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(1e-4, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function crackle() {
    if (!actx || actx.state !== 'running') return;
    const t = actx.currentTime + 0.002, n = Math.ceil(0.012 * actx.sampleRate), b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    src.buffer = b; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 1.2; g.gain.value = 0.25;
    src.connect(f).connect(g).connect(master); src.start(t);
  }
  const clickable = n => (n instanceof Element && !n.closest('.sp') ? n.closest('a, button, [role=button], #wheel-list li') : null);
  document.addEventListener('pointerdown', e => {
    audio();
    if (clickable(e.target)) { blip(1500, 700, 0.045, 0.16, 'triangle'); crackle(); }          // click: a short "tock"
  });
  let movedAt = 0; document.addEventListener('pointermove', () => { movedAt = performance.now(); }, { passive: true });
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || performance.now() - movedAt > 120) return;   // only when the mouse itself moves, not when the page scrolls a link under a still cursor
    const c = clickable(e.target);
    if (c && c !== lastHover && actx && performance.now() - hoverAt > 70) { hoverAt = performance.now(); blip(2600, 2200, 0.018, 0.035); }   // hover: a tiny tick
    lastHover = c;
  });
  function scrollTick(delta, velocity) {          // scroll: a soft tick every 160px, brighter when you scroll faster
    if (!actx) return;
    tickTravel += Math.abs(delta);
    if (tickTravel < 160) return;
    tickTravel = 0;
    const now = performance.now();
    if (now - tickAt < 70) return;
    tickAt = now;
    const a = Math.min(1, Math.abs(velocity) / 60);
    blip(520 + 520 * a, 420 + 420 * a, 0.03, 0.03 + 0.03 * a, 'triangle');
  }

  /* ---------- start ---------- */
  let rz, lastW = innerWidth, lastVH = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (!ready) return;
      if (TOUCH && innerWidth === lastW) {
        // just the browser bars sliding in or out: the layout uses a stable height, so only the notch follows.
        // (If that stable height itself ever changes, re-place everything once, keeping the scroll position.)
        if (VH() !== lastVH) { lastVH = VH(); build(); }
        render(); return;
      }
      lastW = innerWidth;
      advCache.clear(); Object.values(cy).forEach(c => c && c.measure());
      resplit(); build(); metrics(); render(); setNav('studio');
    }, TOUCH ? 60 : 120);
  });

  const loaded = Promise.all([
    document.fonts.ready,
    ...ROT.map(f => document.fonts.load(`1em "r-${f}"`, 'studiocraftbn').catch(() => {})),
    document.fonts.load('500 1em Nuckle'), document.fonts.load('300 1em Riccione'), document.fonts.load('1em snell', '&'),
  ]);
  Promise.race([loaded, new Promise(r => setTimeout(r, 2500))]).then(() => {
    Object.values(cy).forEach(c => c && c.measure());
    resplit();
    build(); metrics(); setNav('studio'); ready = true; render(); lastVH = VH();
    // start the film (autoplay alone isn't always honoured); keep it playing if the browser pauses it
    heroImg.muted = true; heroImg.playsInline = true;
    const playFilm = () => { if (heroImg.paused) heroImg.play().catch(() => {}); };
    playFilm(); heroImg.addEventListener('canplay', playFilm, { once: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) playFilm(); });
    addEventListener('pointerdown', playFilm, { once: true }); addEventListener('wheel', playFilm, { once: true, passive: true });
    requestAnimationFrame(() => requestAnimationFrame(startReveal));
    gsap.fromTo('.logo', { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: RM ? 0.01 : 1.2, ease: 'power2.out', stagger: 0.12, clearProps: 'filter' });
    if (cur <= 2) gsap.delayedCall(RM ? 0 : 1.1, () => { if (cur <= 2) introStart(); });
  });

  // for testing in the console
  window.__avg = {
    goTo, jumpTo, RESTS, lenis, cy, get intro() { return !!introTl; }, get gap() { return gapState.s; },
    get t() { return tl && tl.time(); }, get target() { return tOf(lenis.targetScroll); }, pxOf: t => pxOf(t),
  };
  if (TUNE) {
    window.__avgTune = { TN, TN0, key: 'avgTune' + (TOUCH ? 'Touch' : 'Desk'),
      apply() { lenis.options.touchMultiplier = TN.swipe; lenis.options.syncTouchLerp = TN.glide; metrics(); render(); } };
    const sc = document.createElement('script'); sc.src = '/tune.js?v=20261127e'; document.head.appendChild(sc);
  }
})();

// the screen window (Joe, 30 Nov): pictures are clipped to a rounded window 4px in from the screen edges, so the frame stays put and they move within it
window.__winClip = (el, rightPx = 4) => { const r = el.getBoundingClientRect(), H = innerHeight;
  if (r.bottom < -10 || r.top > H + 10) return;
  const t = Math.max(0, 4 - r.top), b = Math.max(0, r.bottom - (H - 4)), l = Math.max(0, 4 - r.left), rr = Math.max(0, r.right - (innerWidth - rightPx));
  el.style.clipPath = `inset(${t.toFixed(1)}px ${rr.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round 18px)`; };
// Home Case Studies (1 Dec, Joe): the Featured Work movement. The film fills the screen while "Case Studies" and View more rise to the middle; then the frame
// crops in from the right to three columns, uncovering the right column; then the pictures scroll up with no gaps. The copy changes line by line as each
// picture reaches the middle (up going forwards, down going back), the list lights the current study and View more's link follows
(() => {
  const sec = document.querySelector('.cs4'); if (!sec) return;
  const head = sec.querySelector('.cs4-head'), title = sec.querySelector('.cs4-title'), more = sec.querySelector('.cs4-more'), lead = sec.querySelector('.cs4-lead'), film = lead.querySelector('.fwp-in'), fm = film.querySelector('video'),
    pics = [...sec.querySelectorAll('.cs4-pic')], panel = sec.querySelector('.cs4-panel'), pbg = sec.querySelector('.cs4-pbg'), fwNo = document.querySelector('.fw7-no'), ov = document.querySelector('.fw7-ov'), cols = [...sec.querySelectorAll('.cs4-cols i')], txts = [...sec.querySelectorAll('.cs4-txt')], navs = [...sec.querySelectorAll('.cs4-nav a')],
    scroller = document.getElementById('s-cases'), PH = matchMedia('(max-width:760px)');
  let raf = 0, cur = 0, h = 0, cropLen = 1, rise1 = 1, pre = 0, P1 = 0, X = 1, box = null, preOn = -1;
  const preEl = sec.querySelector('.cs4-pre'), pps = [...sec.querySelectorAll('.cs4-pp')], pnavs = [...document.querySelectorAll('#pj-nav a')], c1s = sec.querySelector('.cs4-pre-c1 .cs4-pre-stack');
  const plight = p => { if (p !== preOn) { preOn = p; pnavs.forEach((a, i) => a.classList.toggle('on', i === p)); } };
  pps.forEach(el => el.addEventListener('pointerenter', () => plight(+el.dataset.p || 0)));   // hovering a project lights its name
  const split = t => {   // each line of the copy in its own mask, so it can slide on its own
    t.querySelectorAll('.cs4-no, h2').forEach(el => {
      if (!el.dataset.src) el.dataset.src = el.textContent.trim();
      el.innerHTML = el.dataset.src.split(/\s+/).map(w => `<span class="cw">${w}</span>`).join(' ');
      const lines = []; let top = null;
      el.querySelectorAll('.cw').forEach(w => { if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; } lines[lines.length - 1].push(w.textContent); });
      el.innerHTML = lines.map(l => `<span class="cs4-ln"><span class="cs4-li">${l.join(' ')}</span></span>`).join('');
    });
    t.querySelectorAll('.cs4-li').forEach((li, i) => li.style.setProperty('--i', i));
  };
  const show = (t, from) => { t.classList.remove('in', 'out-up', 'out-down'); t.classList.add(from); t.offsetWidth; t.classList.remove(from); t.classList.add('in'); };
  const pin = () => {
    const H = innerHeight; h = head.getBoundingClientRect().height; sec.style.setProperty('--fwt', h.toFixed(2) + 'px');
    cropLen = H * 0.7;
    rise1 = Math.max(1, H - h - (parseFloat(getComputedStyle(head).top) || 0));   // the title rides up to the middle
    lead.style.height = (H + (PH.matches ? rise1 : Math.max(rise1, rise1 * 0.75 + H * 0.5) + H * 0.05)) + 'px';   // the crop starts while the title is still rising, over half a screen: no long hold (Joe, 2 Dec)
    // the projects before the case studies (desktop): the film arrives last in the middle column, settles, then opens up to fill the screen
    if (preEl && !PH.matches) {
      const W = innerWidth, g = 12, st2 = preEl.querySelector('.cs4-pre-c2 .cs4-pre-stack');
      box = { x: W / 3 + g / 2, y: H * 0.095, w: W / 3 - g, h: H * 0.81 };
      P1 = st2.offsetHeight + g; X = H * 0.8; pre = P1 + X;
      sec.style.setProperty('--pre', pre + 'px'); sec.style.setProperty('--pre-top', box.y + 'px');
      sec.style.setProperty('--c1-off', (H * 0.35) + 'px');
    } else { pre = 0; sec.style.setProperty('--pre', '0px'); }
    lead.style.height = (parseFloat(lead.style.height) + pre) + 'px';
    txts.forEach(split); tick();
  };
  const tick = () => {
    raf = 0;
    const H = innerHeight, W = innerWidth, sRaw = -lead.getBoundingClientRect().top, s = sRaw - pre, rise = rise1;
    if (pre && sRaw < pre) {   // the film as a box in the middle column, rising with the projects, then opening to the full screen
      const e2 = sRaw < P1 ? 0 : (x => x * x * (3 - 2 * x))(Math.min(1, (sRaw - P1) / X));
      const y0 = box.y + Math.max(0, P1 - sRaw), x = box.x * (1 - e2), y = y0 * (1 - e2), w = box.w + (W - box.w) * e2, hh = box.h + (H - box.h) * e2;
      film.style.top = y.toFixed(1) + 'px'; film.style.width = w.toFixed(1) + 'px'; film.style.height = hh.toFixed(1) + 'px'; film.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      let best = -1, on = 0; pps.forEach(el => { const r = el.getBoundingClientRect(), a = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)); if (a > best) { best = a; on = +el.dataset.p || 0; } });
      if (sRaw > P1 - H * 0.3) on = 0;   // the film (Bison) once it arrives
      if (!preEl.matches(':hover')) plight(on);
      c1s.style.transform = `translate3d(0,${(Math.max(0, sRaw + H) * 0.16).toFixed(1)}px,0)`;   // the left column drifts a little slower than the middle one
    }
    document.documentElement.classList.toggle('pj-past', !pre || sRaw > P1 + X * 0.25);   // the project list leaves as the film opens up
    if (pre && sRaw >= pre && film.style.width) { film.style.top = film.style.width = film.style.height = film.style.transform = ''; }
    const sm0 = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const e = PH.matches ? 1 : sm0((s - rise * 0.75) / (H * 0.5));
    panel.style.setProperty('--hl-y', '0px'); panel.style.setProperty('--hl-o', '1');
    // the film's frame crops in from the right, uncovering the cream half; the number and list are uncovered with it (Joe, 2 Dec)
    film.style.clipPath = PH.matches ? '' : `inset(0px ${(e * W / 3).toFixed(1)}px 0px 0px round 28px)`;   // no border, larger corners to match the notch (Joe, 30 Nov)   // the film keeps its own rounded frame and crops to the copy column...
    if (ov) ov.classList.toggle('frame-off', !PH.matches && lead.getBoundingClientRect().top <= 0);   // once the film fills the screen the case studies carry their own corners
    if (ov) ov.style.setProperty('--fr', PH.matches ? '4px' : (4 + e * W / 3).toFixed(1) + 'px');   // ...and the frame's right edge comes across with it
    { const R = document.documentElement, done = lead.getBoundingClientRect().top < H * 0.5;
      R.classList.toggle('fw7-done', done); R.classList.toggle('cs4-lit2', e > 0.98);
      if (done && fwNo) fwNo.textContent = String(cur + 1).padStart(2, '0'); }   // the held number follows the case study
    panel.style.clipPath = PH.matches ? '' : `inset(0 0 0 ${((1 - e) * 100).toFixed(3)}%)`;
    panel.classList.toggle('lit', e > 0.45); document.documentElement.classList.toggle('cs4-lit', W * (1 - e / 3) < more.getBoundingClientRect().left + 4);   // View more turns dark once the cream is behind it   // the headline turns dark once the cream is behind it   // the cream column rises from below over the film's right third (Joe, 2 Dec)
    const fr = film.getBoundingClientRect(), edge = fr.left + fr.width * (1 - e / 3), mr = more.getBoundingClientRect(), tr = title.getBoundingClientRect(), ty = tr.top + tr.height / 2;
    const up = PH.matches || e > 0.995; panel.classList.toggle('shown', up); more.classList.toggle('shown', up);   // once the cream column is fully up, its text (and View more) fades up slowly
    more.classList.toggle('pic-ink', edge > mr.left && fr.top < ty && fr.bottom > ty);   // white while the film is behind it
    title.classList.toggle('on-cream', !pics.some(el => { const r = (el === lead ? film : el).getBoundingClientRect(); return r.top < ty && r.bottom > ty; }));
    // parallax: each picture's content moves slower than its frame (it carries 30vh of spare picture above), so the pictures pass with depth
    pics.forEach(el => { const r = (el === lead ? film : el).getBoundingClientRect(), m = el === lead ? fm : el.querySelector('img');
      if (!m || r.bottom < -50 || r.top > H + 50) return;
      const y = el === lead ? Math.min(H, Math.max(0, -r.top)) * 0.3 : Math.min(2 * H, Math.max(0, H - r.top)) * 0.15;
      m.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; });
    // between studies (Joe, 2 Dec): the study's colour sweeps up over the copy, the copy changes underneath, then the colour pulls away upwards while the
    // next study's colour rises from below to the middle. Scrubbed by the next picture coming up the screen
    let k = 0, q = 0;
    for (let i = 1; i < pics.length; i++) { const t = pics[i].getBoundingClientRect().top, qi = Math.min(1, Math.max(0, (H * 0.55 - t) / (H * 0.55))); if (qi >= 1) k = i; else if (qi > 0) { k = i - 1; q = qi; break; } else break; }
    // the outgoing colour rises and slims as it goes (its bottom edge climbs faster than its top) until it vanishes at the top; the next rises from below
    const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, g = sm(q), c = sm((q - 0.35) / 0.65);
    cols.forEach((l, i) => { let top = 100, bot = 0;
      if (i === k) { top = 50 * (1 - g); const edge = top + 50 * Math.pow(1 - g, 1.6); bot = 100 - edge; }
      else if (i === k + 1 && q > 0) { top = 100 - 50 * c; }
      l.style.clipPath = `inset(${top.toFixed(2)}% 0 ${Math.max(0, bot).toFixed(2)}% 0)`; });
    // the copy fades out as the colour passes and the next study's fades in
    const idx = Math.min(txts.length - 1, k + (q >= 0.45 ? 1 : 0)), op = q < 0.45 ? 1 - sm(q / 0.4) : sm((q - 0.45) / 0.4);
    txts.forEach((t, i) => { t.style.opacity = i === idx ? op.toFixed(3) : '0'; });
    if (idx !== cur) { txts.forEach((t, i) => { t.classList.remove('out-up', 'out-down'); t.classList.toggle('in', i === idx); }); cur = idx;
      navs.forEach((l, i) => l.classList.toggle('on', i === idx)); }
  };
  // a gentle lock (Joe, 2 Dec): when the scroll comes to rest near a study's picture, glide it into place full screen
  let idleT = 0, snapping = false;
  const snap = () => {
    return;   // off (Joe, 2 Dec): the projects scroll freely, no settling
    const L = window.__avg && __avg.lenis; if (!L || snapping || PH.matches) return;
    if (Math.abs(L.velocity || 0) > 1.2) return;
    const H = innerHeight; let best = null;
    pics.forEach(el => { if (el === lead && film.style.width) return; const r = (el === lead ? lead : el).getBoundingClientRect(), top = el === lead ? r.bottom - H : r.top;
      if (Math.abs(top) < H * 0.42 && Math.abs(top) > 2 && (!best || Math.abs(top) < Math.abs(best))) best = top; });
    if (best === null) return;
    snapping = true; L.scrollTo(L.scroll + best, { duration: 0.75, easing: x => 1 - Math.pow(1 - x, 3), onComplete: () => { snapping = false; } });
    setTimeout(() => { snapping = false; }, 1000);
  };
  let hooked = false;
  const hook = () => { if (hooked || !window.__avg || !__avg.lenis) return; hooked = true; __avg.lenis.on('scroll', () => { cancelAnimationFrame(raf); raf = 0; tick(); }); };   // same frame as the scroll, not one behind
  const ask = () => { hook(); if (!hooked && !raf) raf = requestAnimationFrame(tick);
    if (snapping || !window.__avg) return;
    const v = Math.abs(__avg.lenis.velocity || 0);   // the smooth scroll trails on with tiny moves for a while, so act once it has slowed right down
    if (v > 1.2) { clearTimeout(idleT); idleT = 0; } else if (!idleT) idleT = setTimeout(() => { idleT = 0; snap(); }, 90); };
  addEventListener('scroll', ask, { passive: true });
  scroller && scroller.addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', pin); document.fonts && document.fonts.ready.then(pin);
  pin(); setTimeout(hook, 0); setTimeout(hook, 1500);
})();


// Home Featured Work (30 Nov, Joe): one framed screen showing one project at a time; dots and arrows at the foot switch it (the number and the list follow)
(() => {
  const pics = [...document.querySelectorAll('.fw7-pic')], no = document.querySelector('.fw7-no'), navs = [...document.querySelectorAll('.fw7-nav a')],
    dots = [...document.querySelectorAll('.fw7-dots button')], prev = document.querySelector('.fw7-prev'), next = document.querySelector('.fw7-next');
  if (!pics.length) return;
  let cur = 0;
  const set = n => { cur = (n + pics.length) % pics.length;
    pics.forEach((el, i) => el.classList.toggle('on', i === cur)); dots.forEach((d, i) => d.classList.toggle('on', i === cur));
    navs.forEach((a, i) => a.classList.toggle('on', i === cur));
    if (!document.documentElement.classList.contains('fw7-done')) no.textContent = String(cur + 1).padStart(2, '0');
    const v = pics[cur].querySelector('video'); if (v && v.paused) v.play().catch(() => {}); };
  prev && prev.addEventListener('click', () => set(cur - 1));
  next && next.addEventListener('click', () => set(cur + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => set(i)));
  navs.forEach((a, i) => a.addEventListener('pointerenter', () => set(i)));   // hovering a project in the list shows it too
  addEventListener('keydown', e => { if (document.documentElement.classList.contains('fw7-done')) return; const r = document.querySelector('.fw7').getBoundingClientRect();
    if (r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5) return; if (e.key === 'ArrowRight') set(cur + 1); if (e.key === 'ArrowLeft') set(cur - 1); });
  set(0);
})();
