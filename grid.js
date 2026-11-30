/* Site grid (2 Dec, Joe): 6 equal columns (pairs make the 3 main ones) and equal rows, 8 to a screen height.
   The sizes live in style.css as --cols, --col, --rows, --row. Press G (or add ?grid to the address) to see the grid over any page; ?nogrid hides it. */
(() => {
  const K = 'avgGrid', q = location.search;
  try { if (/[?&]grid\b/.test(q)) sessionStorage[K] = 1; if (/[?&]nogrid\b/.test(q)) sessionStorage.removeItem(K); } catch (e) {}
  let el = null;
  const draw = () => {
    if (el) return;
    el = document.createElement('div'); el.className = 'grid-ov'; el.setAttribute('aria-hidden', 'true');
    const cs = getComputedStyle(document.documentElement), cols = parseInt(cs.getPropertyValue('--cols')) || 6, rows = parseInt(cs.getPropertyValue('--rows')) || 8;
    for (let i = 1; i < cols; i++) { const l = document.createElement('i'); l.className = 'gv' + (i % 2 ? '' : ' gv-main'); l.style.left = (i * 100 / cols) + '%'; el.appendChild(l); }
    for (let i = 1; i < rows; i++) { const l = document.createElement('i'); l.className = 'gh'; l.style.top = (i * 100 / rows) + '%'; el.appendChild(l); }
    document.body.appendChild(el);
  };
  const set = on => { if (on) draw(); if (el) el.hidden = !on; try { on ? sessionStorage[K] = 1 : sessionStorage.removeItem(K); } catch (e) {} };
  addEventListener('keydown', e => { if ((e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea|select/i.test(e.target.tagName) && !e.target.isContentEditable) set(!(el && !el.hidden)); });
  let on = false; try { on = !!sessionStorage[K]; } catch (e) {}
  if (on) (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', () => set(true)) : set(true));
})();
