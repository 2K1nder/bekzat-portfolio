/* Three small charts of the resume page, drawn as SVG at the real pixel width.
   SiteCharts.mount(element) reads data-chart="pid | m241 | ids". Every chart has a table with the same numbers next to it. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', GREEN = '#1B7A4B', BLUE = '#1F6FB2', ORANGE = '#C8501E', INK2 = '#46545a', GRID = '#d5dbd8', SHEET = '#f5f6f4';
  const el = (name, attrs, parent, text) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; if (parent) parent.append(e); return e; };
  const html = (name, cls, parent, text) => { const e = document.createElement(name); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.append(e); return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

  function legend(host, items) { const l = html('div', 'legend', host); for (const [name, colour, dot] of items) { const s = html('span', '', l), k = el('svg', { viewBox: '0 0 22 12', 'aria-hidden': 'true' }, s); if (dot) el('circle', { cx: 11, cy: 6, r: 5, fill: colour }, k); else el('path', { d: 'M1 6H21', stroke: colour, 'stroke-width': 3, 'stroke-linecap': 'round' }, k); s.append(name); } }
  function tooltip(host) {
    const t = html('div', 'tip', host); t.setAttribute('aria-hidden', 'true');
    return {
      show(x, y, title, rows, w) { t.textContent = ''; html('p', '', t, title); for (const [value, name, colour] of rows) { const d = html('div', '', t), i = html('i', '', d); if (colour) i.style.background = colour; else i.style.borderTop = `2px dashed ${INK2}`; if (!colour) i.style.height = '0'; html('b', '', d, value); d.append(name); } const b = t.offsetWidth, left = x + 16 + b > w ? x - b - 16 : x + 16; t.style.transform = `translate(${clamp(left, 0, Math.max(0, w - b))}px,${y}px)`; t.classList.add('is-on'); },
      hide() { t.classList.remove('is-on'); }
    };
  }
  const say = text => { const l = document.getElementById('live'); if (l) l.textContent = text; };

  /* common frame: redraws on width changes, moves a crosshair with pointer or arrow keys */
  function chart(host, o) {
    host.textContent = ''; if (o.legend) legend(host, o.legend); const box = html('div', '', host); box.style.position = 'relative'; const svg = el('svg', { role: 'img', tabindex: 0, 'aria-label': o.label }, box), tip = tooltip(box); let W = 0, api = null, at = -1;
    const draw = () => { const w = Math.round(box.clientWidth); if (!w || w === W) return; W = w; svg.textContent = ''; const h = o.height(w); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('height', h); api = o.draw(svg, w, h); at = -1; tip.hide(); };
    const go = (i, spoken) => { at = clamp(i, 0, api.count - 1); const p = api.point(at); tip.show(p.x, p.y, p.title, p.rows, W); if (spoken) say(`${p.title}: ${p.rows.map(r => `${r[1]} ${r[0]}`).join(', ')}`); }, off = () => { at = -1; api.clear(); tip.hide(); };
    svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(), i = api.nearest(e.clientX - r.left, e.clientY - r.top); if (i < 0) off(); else if (i !== at) go(i); });
    svg.addEventListener('pointerleave', off); svg.addEventListener('blur', off);
    svg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { go(at < 0 ? (d > 0 ? 0 : api.count - 1) : at + d * (api.jump || 1), true); e.preventDefault(); } else if (e.key === 'Escape') off(); });
    new ResizeObserver(draw).observe(box); draw();
  }
  const dashed = (g, x0, x1, y) => el('path', { d: `M${x0} ${y}H${x1}`, stroke: INK2, 'stroke-width': 1.5, 'stroke-dasharray': '6 4', fill: 'none' }, g);

  function pid(host) {
    const M = window.ProcessModel, order = [['exp', 'Refined by hand', GREEN], ['chr', 'Chien–Hrones–Reswick', BLUE], ['zn', 'Ziegler–Nichols', ORANGE]].map(([id, name, colour]) => ({ name, colour, c: M.curves.find(q => q.id === id) })), T = 6, STEP = .05;
    chart(host, {
      legend: order.map(q => [q.name, q.colour]), height: w => (w < 480 ? 270 : 330), label: 'Line chart. Pressure after a setpoint step for three PID settings over six seconds. Refined by hand settles without overshoot. Chien–Hrones–Reswick peaks at 110 percent and Ziegler–Nichols at 145 percent of the setpoint. The table below lists the results.',
      draw(svg, w, h) {
        const L = 44, R = 8, TOP = 12, B = 30, X = t => L + t / T * (w - L - R), Y = v => TOP + (1.5 - v) / 1.5 * (h - TOP - B), g = el('g', {}, svg);
        for (const v of [0, .5, 1, 1.5]) { if (v !== 1) el('path', { d: `M${L} ${Y(v)}H${w - R}`, stroke: v ? GRID : INK2, 'stroke-width': 1 }, g); el('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end' }, g, `${v * 100}%`); }
        for (let t = 0; t <= T; t += w < 420 ? 2 : 1) el('text', { x: X(t), y: h - 8, 'text-anchor': t === T ? 'end' : 'middle' }, g, `${t} s`);
        for (const q of [...order].reverse()) el('path', { d: path(Array.from(q.c.y, (v, i) => [X(i * q.c.dt), Y(v)]).filter(p => p[0] <= w - R + .5)), fill: 'none', stroke: q.colour, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
        dashed(g, L, w - R, Y(1)); dashed(g, L, w - R, Y(1.05)); el('text', { x: w - R, y: Y(1.05) - 8, 'text-anchor': 'end' }, g, 'Limit +5%'); el('text', { x: w - R, y: Y(1) + 19, 'text-anchor': 'end' }, g, 'Setpoint');
        const peak = q => q.c.y.reduce((m, v, i) => (v > m[1] ? [i * q.c.dt, v] : m), [0, 0]), pz = peak(order[2]), pc = peak(order[1]); el('text', { x: X(pz[0]) + 18, y: Y(pz[1]) + 8, class: 'strong' }, g, 'Ziegler–Nichols, +45%'); if (w > 430) { el('path', { d: `M${X(pc[0]) + 3} ${Y(pc[1]) - 5}L${X(pc[0]) + 26} ${Y(pc[1]) - 17}`, stroke: INK2, 'stroke-width': 1 }, g); el('text', { x: X(pc[0]) + 31, y: Y(pc[1]) - 13, class: 'strong' }, g, 'Chien–Hrones–Reswick, +10%'); }
        const cross = el('g', { visibility: 'hidden' }, svg), line = el('path', { stroke: INK2, 'stroke-width': 1 }, cross), dots = order.map(q => el('circle', { r: 4.5, fill: q.colour, stroke: SHEET, 'stroke-width': 2 }, cross));
        return { count: Math.round(T / STEP) + 1, jump: 2, clear: () => cross.setAttribute('visibility', 'hidden'), nearest: x => (x < L - 6 ? -1 : clamp(Math.round((x - L) / (w - L - R) * T / STEP), 0, T / STEP)), point(i) { const t = i * STEP, x = X(t); cross.setAttribute('visibility', 'visible'); line.setAttribute('d', `M${x} ${TOP}V${h - B}`); const rows = order.map((q, k) => { const v = M.at(q.c, t); dots[k].setAttribute('cx', x); dots[k].setAttribute('cy', Y(v)); return [`${(v * 100).toFixed(1)}%`, q.name, q.colour]; }); return { x, y: h - B - 128, title: `${t.toFixed(2)} s after the step`, rows }; } };
      }
    });
  }

  function m241(host) {
    const D = window.RESULTS.m241, n = D.t.length, T = D.t[n - 1];
    chart(host, {
      height: () => 372, label: 'Two line charts with a common time axis of 51 seconds. Pressure rises from 0 to 1.53 bar and stays below the setpoint of 2.50 bar. Drive frequency rises to 35 hertz. The numbers are in the table below.',
      draw(svg, w, h) {
        const L = 34, R = 62, X = t => L + t / T * (w - L - R), g = el('g', {}, svg), panel = (top, height, max, ticks, title, data, colour, end) => { const Y = v => top + 24 + (max - v) / max * (height - 24); el('text', { x: 0, y: top + 8, class: 'strong' }, g, title); for (const v of ticks) { el('path', { d: `M${L} ${Y(v)}H${w - R}`, stroke: v ? GRID : INK2, 'stroke-width': 1 }, g); el('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end' }, g, v); } el('path', { d: path(data.map((v, i) => [X(D.t[i]), Y(v)])), fill: 'none', stroke: colour, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g); el('text', { x: w - R + 7, y: Y(data[n - 1]) + 5, class: 'strong' }, g, end); return Y; };
        const YP = panel(4, 190, 3, [0, 1, 2, 3], 'Pressure, bar', D.pv, BLUE, `${D.pv[n - 1].toFixed(2)}`), YF = panel(222, 116, 50, [0, 25, 50], 'Drive frequency, Hz', D.hz, GREEN, `${D.hz[n - 1].toFixed(0)}`);
        dashed(g, L, w - R, YP(D.sp)); el('text', { x: L + 8, y: YP(D.sp) - 8 }, g, `Setpoint ${D.sp.toFixed(2)} bar`); for (let t = 0; t <= 50; t += w < 420 ? 25 : 10) el('text', { x: X(t), y: h - 8, 'text-anchor': 'middle' }, g, `${t} s`);
        const cross = el('g', { visibility: 'hidden' }, svg), line = el('path', { stroke: INK2, 'stroke-width': 1 }, cross), a = el('circle', { r: 4.5, fill: BLUE, stroke: SHEET, 'stroke-width': 2 }, cross), b = el('circle', { r: 4.5, fill: GREEN, stroke: SHEET, 'stroke-width': 2 }, cross);
        return { count: n, jump: 4, clear: () => cross.setAttribute('visibility', 'hidden'), nearest(x) { if (x < L - 6) return -1; const t = (x - L) / (w - L - R) * T; let best = 0; for (let i = 1; i < n; i++) if (Math.abs(D.t[i] - t) < Math.abs(D.t[best] - t)) best = i; return best; }, point(i) { const x = X(D.t[i]); cross.setAttribute('visibility', 'visible'); line.setAttribute('d', `M${x} ${YP(3)}V${YF(0)}`); a.setAttribute('cx', x); a.setAttribute('cy', YP(D.pv[i])); b.setAttribute('cx', x); b.setAttribute('cy', YF(D.hz[i])); return { x, y: 118, title: `${D.t[i].toFixed(2)} s`, rows: [[`${D.pv[i].toFixed(2)} bar`, 'pressure', BLUE], [`${D.sp.toFixed(2)} bar`, 'setpoint', null], [`${D.hz[i].toFixed(1)} Hz`, 'frequency', GREEN]] }; } };
      }
    });
  }

  function ids(host) {
    const D = window.RESULTS.ids;
    chart(host, {
      legend: [['Precision, correct alerts', ORANGE, true], ['Recall, events found', BLUE, true]], height: w => (w < 480 ? 6 * 56 + 30 : 6 * 46 + 34), label: 'Dot chart. Precision and recall for six traffic classes. Recall is above 96 percent everywhere. Precision falls to 62 percent for botnet traffic and 34 percent for web attacks. The numbers are in the table below.',
      draw(svg, w, h) {
        const narrow = w < 480, L = narrow ? 8 : 116, R = 14, row = narrow ? 56 : 46, X = v => L + v / 100 * (w - L - R), Y = i => i * row + (narrow ? 36 : 24), g = el('g', {}, svg), band = el('rect', { x: 0, width: w, height: row - 4, fill: 'rgba(28,36,40,.06)', visibility: 'hidden', rx: 3 }, g);
        for (const v of [0, 25, 50, 75, 100]) { el('path', { d: narrow ? D.map((_, i) => `M${X(v)} ${Y(i) - 9}V${Y(i) + 9}`).join('') : `M${X(v)} 4V${h - 28}`, stroke: v ? GRID : INK2, 'stroke-width': 1 }, g); el('text', { x: X(v), y: h - 8, 'text-anchor': v === 100 ? 'end' : v === 0 && narrow ? 'start' : 'middle' }, g, `${v}%`); }
        D.forEach((q, i) => { const y = Y(i), a = X(q.precision), b = X(q.recall); el('text', narrow ? { x: L, y: y - 15, class: 'strong' } : { x: L - 14, y: y + 5, 'text-anchor': 'end', class: 'strong' }, g, q.name); if (Math.abs(a - b) > 6) el('path', { d: `M${a} ${y}H${b}`, stroke: '#9aa6a5', 'stroke-width': 2 }, g); el('circle', { cx: b, cy: y, r: 7, fill: BLUE, stroke: SHEET, 'stroke-width': 2 }, g); el('circle', { cx: a, cy: y, r: 7, fill: ORANGE, stroke: SHEET, 'stroke-width': 2 }, g); if (q.precision < 90) el('text', { x: a - 14, y: y + 5, 'text-anchor': 'end' }, g, `${q.precision.toFixed(0)}%`); });
        return { count: D.length, clear: () => band.setAttribute('visibility', 'hidden'), nearest: (x, y) => (y > D.length * row + 4 ? -1 : clamp(Math.floor((y - (narrow ? 6 : 1)) / row), 0, D.length - 1)), point(i) { const q = D[i]; band.setAttribute('visibility', 'visible'); band.setAttribute('y', Y(i) - (narrow ? 32 : 21)); return { x: Math.min(X(q.precision), w * .55) - 40, y: i > 3 ? Y(i) - 132 : Y(i) + 18, title: q.name, rows: [[`${q.precision.toFixed(2)}%`, 'precision', ORANGE], [`${q.recall.toFixed(2)}%`, 'recall', BLUE], [q.n.toLocaleString('en-US'), 'test flows', 'transparent']] }; } };
      }
    });
  }
  const KIND = { pid, m241, ids };
  window.SiteCharts = { mount(host) { const f = KIND[host.dataset.chart]; if (f) f(host); } };
})();
