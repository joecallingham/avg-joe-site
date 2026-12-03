// 3 Dec (Joe): section titles hold under Avg / Joe while the section's top line carries on up; the cream cap above each title reaches from the title
// up to its section's top edge (capped at the top of the screen), so the line rides up and off with the section
(() => {
  const els = [...document.querySelectorAll('section > .sec-title, .cnp-head')]; if (!els.length) return;
  let raf = 0;
  const upd = () => { raf = 0; for (const h of els) { const sec = h.parentElement, ht = h.getBoundingClientRect().top;
    const cap = Math.max(1, Math.min(ht - sec.getBoundingClientRect().top + 1, ht + 1)); h.style.setProperty('--capH', cap.toFixed(1) + 'px'); } };
  const ask = () => { if (!raf) raf = requestAnimationFrame(upd); };
  document.addEventListener('scroll', ask, { passive: true, capture: true }); addEventListener('resize', ask);
  let hooked = false; const hook = () => { const l = (window.__avg || window.__page || {}).lenis; if (hooked || !l) return; hooked = true; l.on('scroll', ask); };
  hook(); setTimeout(hook, 0); setTimeout(hook, 1500); setTimeout(ask, 300); ask();
})();
