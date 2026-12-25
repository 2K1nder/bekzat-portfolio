/* The ordinary resume: fills the page from site-data.js, draws the charts, loads the GPA-16 viewer when it is needed. */
(function () {
  'use strict';
  const doc = document, { apply, wireCopy, icon } = window.SiteRender, $ = (s, r) => (r || doc).querySelector(s), $$ = (s, r) => [...(r || doc).querySelectorAll(s)];
  apply(doc, window.SITE_DATA, window.RESULTS); wireCopy(doc);
  doc.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); });
  // the address of a section opens it at once; smooth scrolling is switched on afterwards, for the menu
  let goal = null; try { goal = location.hash.length > 1 && doc.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* broken address */ }
  if (goal) { const jump = () => { goal.scrollIntoView({ behavior: 'instant' }); return scrollY; }; let y = jump(); const again = () => { if (Math.abs(scrollY - y) < 3) y = jump(); }; addEventListener('load', again); if (doc.fonts) doc.fonts.ready.then(again); }
  addEventListener('load', () => setTimeout(() => doc.documentElement.classList.add('is-ready'), 300));

  /* section menu */
  const links = $$('.nav a[href^="#"]'), sections = links.map(a => $(a.getAttribute('href'))); let queued = false;
  function mark() { queued = false; const line = innerHeight * .32; let now = -1; sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < line) now = i; }); if (innerHeight + scrollY >= doc.documentElement.scrollHeight - 4) now = sections.length - 1; links.forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true }); mark();

  /* things that start when they come close to the screen */
  const near = (el, start) => { if (!('IntersectionObserver' in window)) { start(); return; } const o = new IntersectionObserver(q => { if (q.some(e => e.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '500px 0px' }); o.observe(el); };
  $$('[data-chart]').forEach(c => near(c, () => { try { window.SiteCharts.mount(c); } catch (e) { c.remove(); console.warn('Chart is off:', e.message); } }));

  /* GPA-16 viewer */
  const script = src => new Promise((ok, no) => { const s = doc.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => no(Error('cannot load ' + src)); doc.head.append(s); });
  const SYSTEMS = [[-1, 'Whole unit'], [2, 'Gas turbine engine'], [3, 'Power turbine and exhaust'], [4, 'Compressor'], [5, 'Gas piping'], [6, 'Air intake'], [7, 'Oil system'], [8, 'Controls and fire protection'], [0, 'Frame and access']];
  const make = (cls, inner, label) => { const b = doc.createElement('button'); b.type = 'button'; if (cls) b.className = cls; b.innerHTML = inner; if (label) { b.setAttribute('aria-label', label); b.title = label; } return b; };
  async function viewer(host) {
    const note = doc.createElement('p'); note.className = 'viewer__note'; note.setAttribute('role', 'status'); note.textContent = 'Loading the 3D model'; host.append(note);
    try {
      if (!('DecompressionStream' in window) || !doc.createElement('canvas').getContext('webgl2')) throw Error('no WebGL 2');
      await Promise.all(['assets/vendor/three.min.js', 'assets/data/gpa16-data.js', 'assets/js/gpa-viewer.js'].map(script)); const v = await window.GpaViewer.mount(host); window.GPA16_DATA = null; window.__gpa = v; host.classList.add('is-live'); note.remove();
      const tools = doc.createElement('div'), left = doc.createElement('div'), right = doc.createElement('div'); tools.className = 'viewer__tools';
      const shell = make('', `${icon('box')}<span>Open enclosure</span>`), wire = make('', `${icon('mesh')}<span>Wireframe</span>`), minus = make('is-square', icon('minus'), 'Zoom out'), plus = make('is-square', icon('plus'), 'Zoom in'), reset = make('is-square', icon('reset'), 'Reset the view'), full = make('is-square', icon('full'), 'Full screen');
      left.append(shell, wire); right.append(minus, plus, reset); if (host.requestFullscreen) right.append(full); tools.append(left, right); host.append(tools);
      const list = doc.createElement('div'); list.className = 'systems'; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Highlight a system'); const p = doc.createElement('p'); p.textContent = 'Highlight'; list.append(p); const chips = SYSTEMS.map(([id, name]) => { const b = make('', name); b.addEventListener('click', () => v.pick(v.state.pick === id ? -1 : id)); list.append(b); return [id, b]; }); host.after(list);
      shell.addEventListener('click', () => v.setOpen(!v.state.open)); wire.addEventListener('click', () => v.setWire(!v.state.wire)); minus.addEventListener('click', () => v.zoomBy(1 / 1.25)); plus.addEventListener('click', () => v.zoomBy(1.25)); reset.addEventListener('click', () => v.reset()); full.addEventListener('click', () => { if (doc.fullscreenElement) doc.exitFullscreen(); else host.requestFullscreen(); });
      const sync = s => { shell.setAttribute('aria-pressed', s.open); shell.lastElementChild.textContent = s.open ? 'Close enclosure' : 'Open enclosure'; wire.setAttribute('aria-pressed', s.wire); chips.forEach(([id, b]) => b.setAttribute('aria-pressed', s.pick === id)); }; v.on(sync); sync(v.state);
    } catch (e) { host.classList.add('is-off'); note.textContent = '3D is not available in this browser. The pictures below show the model.'; console.warn('Viewer is off:', e.message); }
  }
  const box = $('[data-viewer]');
  if (box) { if (navigator.connection && navigator.connection.saveData) { const b = make('viewer__note', 'Load the 3D model'); b.addEventListener('click', () => { b.remove(); viewer(box); }); box.append(b); } else near(box, () => viewer(box)); }
})();
