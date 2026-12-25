/* The interactive page: routes, panels, keyboard, touch, and the link between the text and the 3D scene.
   Levels: home -> zone (#experience) -> stop (#experience/siemens-plc). Every level has its own address. */
(function () {
  'use strict';
  const D = window.SITE_DATA, { icon, esc, txt, on } = window.SiteRender, doc = document, body = doc.body, $ = (s, r) => (r || doc).querySelector(s);
  window.SiteRender.apply(doc, D); window.SiteRender.wireCopy(doc);
  const E = { scene: $('.scene'), still: $('.still'), intro: $('.intro'), flags: $('.flags'), panel: $('.panel'), plates: $('.plates'), bar: $('.bar'), back: $('.bar__back'), motion: $('.motion'), contact: $('#contact'), live: $('#live'), wire: $('.wire'), keys: $('.keys') };
  const zones = D.zones, stops = zones.flatMap((z, zi) => z.stops.map((s, si) => ({ ...s, zone: zi, index: si, hash: `#${z.id}/${s.id}` })));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let S = null, state = { level: 'home', zone: -1, stop: -1 }, moving = !calm.matches, tuning = 0, open = false, load = 100, line = { stop: false, weight: 15, tried: false }, booted = false;

  $('.bar__name').textContent = D.person.name; $('.contact__close').innerHTML = icon('close');
  if (!calm.matches) doc.documentElement.classList.add('is-drawn');

  /* ---------- addresses ---------- */
  const hashOf = s => (s.level === 'home' ? '#home' : s.level === 'zone' ? `#${zones[s.zone].id}` : stops[s.zone * 3 + s.stop].hash);
  function parse(hash) {
    let text = ''; try { text = decodeURIComponent(hash.replace(/^#/, '')); } catch { /* a broken address opens the first screen */ }
    const [z, s] = text.split('/'), zi = zones.findIndex(q => q.id === z); if (zi < 0) return { level: 'home', zone: -1, stop: -1 };
    const si = s ? zones[zi].stops.findIndex(q => q.id === s) : -1; return si < 0 ? { level: 'zone', zone: zi, stop: -1 } : { level: 'stop', zone: zi, stop: si };
  }
  const go = hash => { if (location.hash === hash || (hash === '#home' && !location.hash)) return; location.hash = hash; };
  const up = () => go(state.level === 'stop' ? `#${zones[state.zone].id}` : '#home');
  function neighbour(d) {
    if (state.level === 'stop') return stops[(state.zone * 3 + state.stop + d + 9) % 9].hash;
    if (state.level === 'zone') return `#${zones[(state.zone + d + 3) % 3].id}`;
    return `#${zones[d > 0 ? 0 : 2].id}`;
  }

  /* ---------- panel ---------- */
  const step = (d, word, label) => `<a href="${neighbour(d)}" data-step="${d}">${d < 0 ? icon('left') : ''}<span>${word}<span class="vh">: ${esc(label)}</span></span>${d > 0 ? icon('right') : ''}</a>`;
  const steps = at => { const n = state.level === 'stop', q = d => (n ? stops[(state.zone * 3 + state.stop + d + 9) % 9].title : zones[(state.zone + d + 3) % 3].name); return `<nav class="steps" aria-label="${n ? 'Other stops' : 'Other zones'}">${step(-1, 'Previous', q(-1))}<span class="steps__at">${at}</span>${step(1, 'Next', q(1))}</nav>`; };
  const button = (name, value, label, pressed) => `<button type="button" data-act="${name}" data-value="${value}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${label}</button>`;
  const CONTROL = {
    load: () => `<p class="control__name">Set the load of both units</p><div class="control__row">${[50, 100].map(v => button('load', v, `${v}% load`, load === v)).join('')}</div>`,
    tuning: () => { const M = window.ProcessModel, names = ['By hand', 'Chien–Hrones–Reswick', 'Ziegler–Nichols'], c = M && M.curves[tuning]; return `<p class="control__name">Compare the settings on the display</p><div class="control__row">${names.map((n, i) => button('tuning', i, n, tuning === i)).join('')}</div><p class="control__out" role="status">${c ? `Settling ${c.settling.toFixed(2)} s, overshoot ${c.overshoot < .05 ? 0 : c.overshoot.toFixed(1)}%. ${c.settling <= 3 && c.overshoot <= 5 ? 'Within the limits.' : 'Outside the limits.'}` : ''}</p>`; },
    shell: () => `<div class="control__row">${button('shell', open ? 0 : 1, open ? 'Close the enclosure' : 'Open the enclosure')}</div>`,
    heavy: () => { const h = line.weight > 25, text = !line.stop ? 'The line is running.' : h ? (line.tried ? 'Reset ignored: 26 kg is still on the scale.' : 'Line stopped at 26 kg.') : 'The weight is 15 kg. Press Reset to start the line.'; return `<p class="control__name">Weight on the scale</p><div class="control__row">${button('weight', 15, '15 kg', !h)}${button('weight', 26, '26 kg', h)}${button('reset', 1, 'Reset')}</div><p class="control__out${line.stop ? ' is-stop' : ''}" role="status">${text}</p>`; }
  };
  function drawPanel() {
    const p = E.panel; p.hidden = state.level === 'home'; if (p.hidden) { p.innerHTML = ''; return; }
    const z = zones[state.zone]; p.dataset.zone = z.number;
    if (state.level === 'zone') p.innerHTML = `<p class="panel__tag"><b>${esc(z.number)}</b>Zone</p><h2 aria-level="1" tabindex="-1">${esc(z.name)}</h2><p>${txt(z.line)}</p><ol class="stops">${z.stops.map(s => `<li><a href="#${z.id}/${s.id}"><b>${esc(s.tag)}</b>${esc(s.title)}${icon('right')}</a></li>`).join('')}</ol><p class="panel__links"><a class="link" href="${esc(z.link.href)}">${esc(z.link.label)}</a></p>${z.note ? `<p class="panel__note">${esc(z.note)}</p>` : ''}${steps(`${state.zone + 1} of 3`)}`;
    else {
      const s = z.stops[state.stop], people = on(D.learning).filter(l => (s.profiles || []).includes(l.id));
      p.innerHTML = `<p class="panel__tag"><b>${esc(s.tag)}</b>${esc(z.name)}</p><h2 aria-level="1" tabindex="-1">${txt(s.title)}</h2>${s.text.map(t => `<p>${txt(t)}</p>`).join('')}${s.control ? `<div class="control" data-control="${s.control}">${CONTROL[s.control]()}</div>` : ''}<p class="panel__links"><a class="link" href="${esc(s.link.href)}">${esc(s.link.label)}</a>${people.map(l => `<a class="link" href="${esc(l.url)}" target="_blank" rel="noopener">${icon(l.id)}${esc(l.label)}<span class="vh"> (opens in a new tab)</span></a>`).join('')}</p>${steps(`${state.zone * 3 + state.stop + 1} of 9`)}`;
    }
    p.scrollTop = 0; p.classList.remove('is-new'); void p.offsetWidth; p.classList.add('is-new');
  }
  function drawPlates() { const show = state.level === 'zone'; E.plates.hidden = !show; E.plates.innerHTML = show ? zones[state.zone].stops.map(s => `<a href="#${zones[state.zone].id}/${s.id}">${esc(s.title)}</a>`).join('') : ''; }
  function drawBack() { const to = state.level === 'stop' ? zones[state.zone].name : 'the whole plant'; E.back.href = state.level === 'stop' ? `#${zones[state.zone].id}` : '#home'; E.back.innerHTML = `${icon('up')}<span>Back<span class="vh"> to ${esc(to)}</span></span>`; }
  const key = k => `<kbd>${k}</kbd>`;
  function drawKeys() { E.keys.innerHTML = state.level === 'home' ? `Choose a zone or press ${key('→')}` : `${key('←')} ${key('→')} other zones, ${key('↓')} first stop, ${key('Esc')} back`; }
  const redrawControl = act => { const c = $('.control', E.panel); if (!c) return; const f = doc.activeElement && doc.activeElement.dataset ? [doc.activeElement.dataset.act, doc.activeElement.dataset.value] : null; c.innerHTML = CONTROL[c.dataset.control](); if (f && f[0]) (c.querySelector(`[data-act="${f[0]}"][data-value="${f[1]}"]`) || c.querySelector(`[data-act="${f[0]}"]`) || c.querySelector('button')).focus({ preventScroll: true }); void act; };

  E.panel.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const v = +b.dataset.value;
    if (b.dataset.act === 'load') { load = v; S && S.setLoad(v); }
    if (b.dataset.act === 'tuning') { tuning = v; S && S.setTuning(v); }
    if (b.dataset.act === 'shell') { open = !!v; S && S.setShell(open); }
    if (b.dataset.act === 'weight') { line.weight = v; line.tried = false; if (v > 25) line.stop = true; }
    if (b.dataset.act === 'reset') { if (line.weight > 25) line.tried = true; else line.stop = false; }
    if (/weight|reset/.test(b.dataset.act)) S && S.setLine(line.stop, line.weight);
    redrawControl();
  });

  /* ---------- a change of level ---------- */
  function show(next, focus) {
    state = next; body.dataset.level = next.level; if (next.level !== 'stop') { open = false; S && S.setShell(false); }
    drawPanel(); drawPlates(); drawBack(); drawKeys(); E.intro.inert = next.level !== 'home';
    doc.title = next.level === 'home' ? D.site.title : `${next.level === 'stop' ? zones[next.zone].stops[next.stop].title : zones[next.zone].name} | ${D.person.name}`;
    if (S) { if (next.level === 'stop') S.visited(next.zone * 3 + next.stop); view(moving); follow(); }
    else stills();
    if (focus) { const t = next.level === 'home' ? $(`.flags [data-zone="${lastZone}"]`) || $('.flags a') : $('h2', E.panel); if (t) t.focus({ preventScroll: true }); }
    if (next.level !== 'home') lastZone = zones[next.zone].id;
  }
  let lastZone = zones[0].id;
  addEventListener('hashchange', () => { if (location.hash === '#contact') { openContact(); return; } show(parse(location.hash), true); });

  /* ---------- free space for the plant ---------- */
  const rect = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, wide = () => innerWidth >= 900 && innerWidth / innerHeight > 1.1 && innerHeight > 520, low = () => innerHeight <= 520 && innerWidth / innerHeight > 1.1;
  function space() {
    const W = innerWidth, H = innerHeight, side = W / H > 1.1; body.classList.toggle('is-wide', wide());
    if (state.level === 'home' && low()) return { area: { x: W * .5 + 8, y: 6, w: W * .5 - 20, h: H - 14 }, obstacles: [] };
    if (state.level === 'home') { const q = [...E.intro.children].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(rect).filter(r => r.w && r.h); return { area: side ? { x: 74, y: 14, w: W - 98, h: H - 84 } : { x: 14, y: 14, w: W - 28, h: H - 40 }, obstacles: q }; }
    const p = rect(E.panel), top = 62; if (!side) return { area: { x: 8, y: top, w: W - 16, h: Math.max(120, p.y - top - 12) }, obstacles: [] };
    if (state.level === 'stop' || !wide()) return { area: { x: p.x + p.w + 20, y: top, w: Math.max(160, W - p.x - p.w - 48), h: H - top - 28 }, obstacles: [] };
    return { area: { x: 34, y: 24, w: W - 68, h: H - 48 }, obstacles: [p, { x: 0, y: 0, w: W, h: 56 }] };
  }
  function view(animate) {
    if (!S) return; const { area, obstacles } = space(); if (state.level === 'home' || !S.layoutSet) { const home = state.level === 'home' ? { area, obstacles } : { area: { x: 0, y: 0, w: innerWidth, h: innerHeight }, obstacles: [] }; S.setLayout(S.bestLayout(home.area, home.obstacles)); S.layoutSet = true; body.classList.toggle('is-stack', S.layout === 'stack'); }
    S.setView(state.level === 'stop' ? { level: 'station', zone: state.zone, station: state.stop } : { level: state.level, zone: state.zone }, area, animate, obstacles); E.scene.classList.toggle('is-pickable', true);
  }

  /* ---------- labels and the signal line follow the camera ---------- */
  const at = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  function follow() {
    if (state.level === 'home') {
      const row = S.layout === 'row', H = innerHeight, W = innerWidth;
      [...E.flags.children].forEach((f, i) => { const p = S.project(row ? [-7.1, -5, -.42] : [-7.35, -3.25, 0], i), w = f.offsetWidth, h = f.offsetHeight; at(f, Math.max(8, Math.min(W - w - 8, p.x)), Math.max(8, Math.min(H - h - 8, p.y + (row ? 14 : -h * .42)))); });
      wire();
    } else if (state.level === 'zone' && !E.plates.hidden) [...E.plates.children].forEach((a, i) => { const q = S.stations[state.zone * 3 + i], p = S.project([q.puck[0], q.puck[1] - .78, 0], state.zone); at(a, Math.max(8, Math.min(innerWidth - a.offsetWidth - 8, p.x - a.offsetWidth / 2)), p.y); });
  }
  let introBox = null;
  function wire() { // the line that starts at the name and runs into the plant
    if (low()) { E.wire.style.visibility = 'hidden'; return; } if (!introBox) { const n = rect($('.intro .name')), b = rect($('.intro .button--main')); introBox = { n, b }; }
    const t = S.trunk(), len = Math.hypot(t.dx, t.dy), ux = t.dx / len, uy = t.dy / len, { n, b } = introBox, x = Math.max(9, Math.min(n.x - 30, t.back.x - 14)), below = x > b.x + 6 || innerWidth < 900 || innerHeight > innerWidth;
    const X = below ? Math.min(Math.max(b.x + 16, 9), t.back.x - 10) : x, y0 = below ? b.y + b.h : -12, k = (t.x - X) / ux, yc = t.y - uy * k, r = Math.min(26, k * .45, Math.abs(yc - y0) * .4);
    if (!(k > 6) || yc < y0) { E.wire.style.visibility = 'hidden'; return; } E.wire.style.visibility = '';
    const d = `M${X.toFixed(1)} ${y0.toFixed(1)}V${(yc - r).toFixed(1)}Q${X.toFixed(1)} ${yc.toFixed(1)} ${(X + ux * r).toFixed(1)} ${(yc + uy * r).toFixed(1)}L${t.x.toFixed(1)} ${t.y.toFixed(1)}`, width = Math.max(2.4, len * .11), [c, p] = E.wire.children;
    c.setAttribute('d', d); c.style.strokeWidth = width; p.setAttribute('d', d); p.style.strokeWidth = width; const L = p.getTotalLength(), per = 3.6 * len; p.style.strokeDasharray = `${(per * .16).toFixed(1)} ${(per * .84).toFixed(1)}`; p.style.strokeDashoffset = (-((L + S.clock * 2.6 * len) % per)).toFixed(1);
  }

  /* ---------- keyboard, pointer, touch ---------- */
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || E.contact.open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') go(neighbour(1)); else if (e.key === 'ArrowLeft') go(neighbour(-1)); else if ((e.key === 'Escape' || e.key === 'ArrowUp') && state.level !== 'home') up(); else if (e.key === 'ArrowDown' && state.level !== 'stop') go(state.level === 'zone' ? stops[state.zone * 3].hash : `#${lastZone}`); else return; e.preventDefault();
  });
  const swipe = (a, e) => { const dx = e.clientX - a.x, dy = e.clientY - a.y; if (state.level === 'home' || e.timeStamp - a.t > 900 || Math.abs(dx) < 46 || Math.abs(dy) > Math.abs(dx) * .7) return false; go(neighbour(dx < 0 ? 1 : -1)); return true; };
  let down = null, touch = null;
  E.scene.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  E.scene.addEventListener('pointerup', e => {
    if (!down) return; const a = down; down = null; if (swipe(a, e) || !S || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 10) return; const p = S.pick(e.clientX, e.clientY); if (!p) return;
    if (state.level === 'home' || p.zone !== state.zone) go(`#${zones[p.zone].id}`); else go(stops[p.zone * 3 + p.station].hash);
  });
  E.scene.addEventListener('pointercancel', () => { down = null; });
  E.panel.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }); E.panel.addEventListener('pointerup', e => { const a = touch; touch = null; if (a) swipe(a, e); }); E.panel.addEventListener('pointercancel', () => { touch = null; });
  addEventListener('pointermove', e => { if (!S || e.pointerType === 'touch') return; S.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (state.level === 'home' && e.target === E.scene) { const p = S.pick(e.clientX, e.clientY); S.emphasis(p ? p.zone : -1); E.scene.style.cursor = p ? '' : 'default'; } }, { passive: true });
  E.flags.addEventListener('pointerover', e => { const f = e.target.closest('.flag'); if (S && f) S.emphasis([...E.flags.children].indexOf(f)); }); E.flags.addEventListener('pointerleave', () => S && S.emphasis(-1));
  E.flags.addEventListener('focusin', e => S && e.target.matches(':focus-visible') && S.emphasis([...E.flags.children].indexOf(e.target))); E.flags.addEventListener('focusout', () => S && S.emphasis(-1));
  E.flags.addEventListener('click', e => { const f = e.target.closest('[data-zone]'); if (!f || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); go(`#${f.dataset.zone}`); });

  /* ---------- contact panel ---------- */
  function openContact() { if (!E.contact.open) E.contact.showModal(); }
  doc.addEventListener('click', e => { const a = e.target.closest('[data-open="contact"]'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); openContact(); });
  $('.contact__close').addEventListener('click', () => E.contact.close()); E.contact.addEventListener('click', e => { if (e.target === E.contact) E.contact.close(); });
  E.contact.addEventListener('close', () => { if (location.hash === '#contact') history.replaceState(null, '', hashOf(state)); });

  /* ---------- motion switch ---------- */
  function drawMotion() { E.motion.innerHTML = `${icon(moving ? 'pause' : 'play')}<span>${moving ? 'Pause motion' : 'Play motion'}</span>`; }
  E.motion.addEventListener('click', () => { if (body.classList.contains('is-saving')) { body.classList.remove('is-saving'); noScene = false; boot(); return; } moving = !moving; drawMotion(); S && S.setMotion(moving); }); E.motion.removeAttribute('aria-pressed');
  calm.addEventListener('change', () => { moving = !calm.matches; drawMotion(); S && S.setMotion(moving); });

  /* ---------- still pictures: while the scene loads, and instead of it when 3D is not available ---------- */
  // size of the picture, the part taken by the plant, camera angles, and the places of the three zone markers
  const POSTER = {
    wide: { src: 'plant-wide', w: 1600, h: 760, plant: [44, 26, 1512, 690], az: 30, el: 33, layout: 'row', spots: [[.0858, .8932], [.4884, .6078], [.7807, .4005]] },
    tall: { src: 'plant-tall', w: 900, h: 1300, plant: [36, 22, 828, 1236], az: 17, el: 42, layout: 'stack', spots: [[.2354, .2588], [.1939, .5282], [.1369, .8984]] }
  };
  function posterBox() {
    const W = innerWidth, H = innerHeight, tall = W / H <= 1.1, P = tall ? POSTER.tall : POSTER.wide; if (low()) { const k = (W * .5 - 16) / P.w; return { P, k, x: W * .5 + 4, y: (H - P.h * k) / 2 }; } if (!tall) { const k = Math.min((W - 190) / 1512, H * .585 / 618); return { P, k, x: W - 65 - 1556 * k, y: H - 70 - 671 * k }; }
    const from = Math.max(0, ...space().obstacles.map(o => o.y + o.h)) + 8, k = Math.min(W / P.w, (H - from - 6) / P.h); return { P, k, x: (W - P.w * k) / 2, y: from + (H - from - 6 - P.h * k) / 2 };
  }
  function stills() {
    if (S) return; const img = E.still, put = (name, x, y, w, h) => { const source = $('.stage source'), src = `assets/img/${name}.jpg`; if (!/^plant/.test(name) || !source) { if (source) source.remove(); if (img.getAttribute('src') !== src) img.src = src; } img.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
    if (state.level === 'home') {
      const { P, k, x, y } = posterBox(); put(P.src, x, y, P.w * k, P.h * k); body.classList.add('has-poster'); body.classList.toggle('is-stack', P.layout === 'stack');
      [...E.flags.children].forEach((f, i) => at(f, Math.max(8, x + P.spots[i][0] * P.w * k), Math.min(innerHeight - f.offsetHeight - 8, y + P.spots[i][1] * P.h * k + (P.layout === 'row' ? 14 : -f.offsetHeight * .42)))); return;
    }
    const z = zones[state.zone], zone = state.level === 'zone', w = zone ? 1200 : 1080, h = zone ? 780 : 810, p = rect(E.panel), side = innerWidth / innerHeight > 1.1, box = side ? { x: p.x + p.w + 16, y: 60, w: innerWidth - p.x - p.w - 32, h: innerHeight - 76 } : { x: 0, y: 58, w: innerWidth, h: Math.max(100, p.y - 62) }, k = Math.min(box.w / w, box.h / h);
    put('stops/' + (zone ? z.id : z.stops[state.stop].tag), box.x + (box.w - w * k) / 2, box.y + (box.h - h * k) / 2, w * k, h * k);
  }

  /* ---------- 3D: loaded after the text is on the screen ---------- */
  let noScene = false; const saving = navigator.connection && navigator.connection.saveData;
  const script = src => new Promise((ok, no) => { const s = doc.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => no(Error('cannot load ' + src)); doc.head.append(s); });
  const able = () => { try { return 'DecompressionStream' in window && !!doc.createElement('canvas').getContext('webgl2'); } catch { return false; } };
  async function boot() {
    if (booted) return; booted = true;
    if (!able()) { withoutScene(); return; }
    try {
      await Promise.all(['assets/vendor/three.min.js', 'assets/data/plant-data.js', 'assets/js/process-model.js', 'assets/js/screens.js', 'assets/js/plant.js'].map(script));
      S = await window.PlantScene.create(E.scene, { data: window.PLANT_DATA, paper: '#dfe3e0', accents: ['#f0b400', '#1c8a56', '#2377ba'], screens: window.PlantScreens, screenScale: innerWidth < 700 ? 1.2 : 1.6, maxDpr: innerWidth < 700 ? 2 : 1.75 });
      window.PLANT_DATA = null; window.__plant = S; S.on('frame', follow).on('lost', () => { S = null; body.classList.remove('is-live'); withoutScene(); }); S.setMotion(moving); S.setLoad(load); S.setTuning(tuning); S.setLine(line.stop, line.weight);
      S.resize(innerWidth, innerHeight); body.classList.toggle('is-wide', wide()); if (state.level === 'stop') S.visited(state.zone * 3 + state.stop); body.classList.add('is-live'); body.classList.remove('has-poster'); introBox = null; drawMotion(); const { area, obstacles } = space(), P = state.level === 'home' && moving ? posterBox() : null;
      if (P && S.bestLayout(area, obstacles) === P.P.layout) { const [a, b, c, d] = P.P.plant.map(v => v * P.k); body.classList.toggle('is-stack', P.P.layout === 'stack'); S.start(P.P.layout, P.P.az, P.P.el, { x: P.x + a, y: P.y + b, w: c, h: d }); let gone = false; const fly = () => { if (gone || !S) return; gone = true; if (state.level === 'home') view(moving); }; E.still.addEventListener('transitionend', fly, { once: true }); setTimeout(fly, 2500); } else view(false);
    } catch (e) { console.warn('3D view is off:', e.message); S = null; withoutScene(); }
  }
  function withoutScene() { noScene = true; body.classList.remove('is-live'); body.classList.add('no-scene'); if (!window.ProcessModel) script('assets/js/process-model.js').then(() => redrawControl(), () => { }); stills(); }
  let timer = 0; addEventListener('resize', () => { introBox = null; clearTimeout(timer); timer = setTimeout(() => { introBox = null; if (S) { S.resize(innerWidth, innerHeight); view(false); } else stills(); }, 60); });
  doc.addEventListener('visibilitychange', () => S && S.setVisible(!doc.hidden));

  const first = location.hash === '#contact' ? parse('') : parse(location.hash); show(first, false); if (location.hash === '#contact') openContact();
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(boot, { timeout: 900 }) : setTimeout(boot, 120)); if (saving) { body.classList.add('is-saving'); E.motion.innerHTML = `${icon('play')}<span>Load the 3D view</span>`; } else requestAnimationFrame(() => requestAnimationFrame(later));
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { introBox = null; S ? view(false) : stills(); });
})();
