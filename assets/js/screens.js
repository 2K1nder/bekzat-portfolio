/* Pictures shown on the displays inside the 3D scene.
   Displays 101-103 are illustrations without process values: nothing here is a reading from a real station.
   Displays 201, 203 and 301b use published project data (see site-data.js and process-model.js).
   Every function draws on a canvas: (ctx, width, height, seconds, state). */
(function () {
  'use strict';
  const FONT = '"Bahnschrift","DIN Alternate","Roboto Condensed","Arial Narrow",system-ui,sans-serif';
  const C = { bg: '#d3d8d6', panel: '#e7eae8', line: '#96a1a5', ink: '#1e2528', dim: '#56636a', glass: '#0f171c', gas: '#f0b400', water: '#1c8a56', air: '#2377ba', alarm: '#d4451a', paper: '#f5f6f3', soft: '#b9c1c1' };
  const S = {}, TAU = Math.PI * 2;
  const fill = (c, col, x, y, w, h, r) => { c.fillStyle = col; if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h); };
  const text = (c, s, x, y, size, col, align, weight) => { c.font = `${weight || 600} ${size}px ${FONT}`; c.fillStyle = col || C.ink; c.textAlign = align || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  const line = (c, pts, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.setLineDash([]); };
  const disc = (c, x, y, r, col, stroke, w) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (col) { c.fillStyle = col; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 2; c.stroke(); } };
  const arrow = (c, x0, y0, x1, y1, col, w) => { line(c, [[x0, y0], [x1, y1]], col, w); const a = Math.atan2(y1 - y0, x1 - x0), h = w * 3.4; c.fillStyle = col; c.beginPath(); c.moveTo(x1 + Math.cos(a) * w, y1 + Math.sin(a) * w); c.lineTo(x1 - h * Math.cos(a - .45), y1 - h * Math.sin(a - .45)); c.lineTo(x1 - h * Math.cos(a + .45), y1 - h * Math.sin(a + .45)); c.fill(); };
  const wave = (t, a, b) => .5 + .28 * Math.sin(t * a + b) + .14 * Math.sin(t * a * 2.7 + b * 1.7);
  const live = f => { f.live = true; return f; };

  /* ---------- 101: engineering laptop and controller display ---------- */
  S.s101 = live((c, w, h, t) => {
    fill(c, C.bg, 0, 0, w, h); fill(c, '#33424b', 0, 0, w, 40); text(c, 'Hardware configuration', 14, 28, 22, '#fff');
    const m = ['CPU', 'DI', 'DI', 'DQ', 'AI', 'AI', 'AQ'], now = Math.floor(t * .8) % 9; fill(c, C.line, 14, 152, w - 28, 9); let x = 18;
    m.forEach((n, i) => { const q = i ? 48 : 76, on = i === now, done = i < now; fill(c, C.panel, x, 62, q, 122, 3); fill(c, i ? '#5b6b74' : '#46555e', x, 62, q, 25, 3); text(c, n, x + q / 2, 81, 18, '#fff', 'center'); for (let k = 0; k < 5; k++) fill(c, done || on && k < (t * .8 % 1) * 5 ? '#3aa76d' : C.soft, x + q / 2 - 12, 98 + k * 14, 24, 7); if (on) { c.strokeStyle = C.gas; c.lineWidth = 5; c.strokeRect(x - 1, 60, q + 2, 126); } x += q + 6; });
    fill(c, C.panel, 14, 202, w - 28, 54, 4); text(c, now < 7 ? `Checking slot ${now + 1}` : 'All modules match', 28, 237, 23, C.ink); if (now >= 7) { line(c, [[w - 62, 230], [w - 50, 242], [w - 30, 216]], C.water, 7); }
  });
  S.s101b = (c, w, h) => { fill(c, C.glass, 0, 0, w, h); fill(c, '#2b9a5e', 0, 0, w, 44); text(c, 'RUN', 12, 33, 30, '#fff'); for (let i = 0; i < 3; i++) { fill(c, '#33424b', 12, 60 + i * 28, w - 24, 18, 3); fill(c, '#7f929b', 18, 66 + i * 28, 60 + i * 18, 6); } };

  /* ---------- 102: load panel ---------- */
  S.s102 = live((c, w, h, t, s) => {
    fill(c, C.bg, 0, 0, w, h); fill(c, '#33424b', 0, 0, w, 48); text(c, 'Load test', 18, 34, 29, '#fff'); text(c, 'illustration', w - 18, 33, 21, '#b9c6cb', 'right', 400);
    const v = s.loadNow; for (let i = 0; i < 2; i++) { const x = 18 + i * 190, moving = Math.abs(v - s.load) > 1; fill(c, C.panel, x, 64, 176, 270, 5); text(c, `Unit ${i + 1}`, x + 14, 98, 26); fill(c, '#c3cac9', x + 116, 112, 40, 206, 3); fill(c, moving ? '#7d8b92' : '#46606e', x + 116, 318 - 206 * v / 100, 40, 206 * v / 100, 3); const m = 318 - 206 * s.load / 100; line(c, [[x + 108, m], [x + 164, m]], C.ink, 4); text(c, `${Math.round(v)}`, x + 12, 214, 60, C.ink); text(c, '% load', x + 14, 246, 23, C.dim, 'left', 400); }
    for (const [i, q] of [50, 100].entries()) { const y = 64 + i * 138, on = s.load === q; fill(c, on ? C.gas : C.panel, 400, y, w - 418, 128, 5); text(c, `${q} %`, 400 + (w - 418) / 2, y + 80, 46, C.ink, 'center'); }
  });

  /* ---------- 103: operator screens ---------- */
  const bubble = (c, x, y, s) => { disc(c, x, y, 27, C.panel, '#4a585f', 3); text(c, s, x, y + 9, 24, C.ink, 'center'); };
  S.s103a = live((c, w, h, t) => {
    fill(c, C.bg, 0, 0, w, h); fill(c, '#33424b', 0, 0, w, 44); text(c, 'Metering line', 16, 31, 27, '#fff'); text(c, 'illustration', w - 16, 30, 20, '#b9c6cb', 'right', 400);
    line(c, [[18, 176], [w - 18, 176]], '#76858c', 14); c.fillStyle = C.panel; c.strokeStyle = '#4a585f'; c.lineWidth = 3; c.beginPath(); c.roundRect(60, 112, 58, 128, 28); c.fill(); c.stroke(); c.beginPath(); c.moveTo(398, 154); c.lineTo(448, 198); c.lineTo(448, 154); c.lineTo(398, 198); c.closePath(); c.fill(); c.stroke(); line(c, [[423, 176], [423, 138]], '#4a585f', 3); c.beginPath(); c.arc(423, 138, 19, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    for (const [x, n] of [[182, 'PT'], [254, 'TT'], [326, 'FT'], [506, 'PT']]) { line(c, [[x, 170], [x, 118]], '#4a585f', 3); bubble(c, x, 92, n); }
    ['Pressure', 'Temperature', 'Flow', 'Level'].forEach((n, i) => { const x = 22 + i * 134, v = wave(t, .35 + i * .07, i * 2.1); fill(c, '#bcc5c5', x, 252, 116, 18, 2); fill(c, '#91a3ad', x + 28, 252, 60, 18); c.fillStyle = C.ink; c.beginPath(); const q = x + 10 + v * 96; c.moveTo(q, 256); c.lineTo(q - 10, 238); c.lineTo(q + 10, 238); c.fill(); text(c, n, x, 302, 21, C.ink, 'left', 400); });
  });
  S.s103b = live((c, w, h, t) => {
    fill(c, C.bg, 0, 0, w, h); fill(c, '#33424b', 0, 0, w, 44); text(c, 'Trends', 16, 31, 27, '#fff'); text(c, 'illustration', w - 16, 30, 20, '#b9c6cb', 'right', 400); fill(c, C.panel, 16, 58, w - 32, 190, 3);
    for (let i = 1; i < 6; i++) line(c, [[16 + i * (w - 32) / 6, 58], [16 + i * (w - 32) / 6, 248]], '#cbd1d0', 2); [['#1e2528', 0], ['#2377ba', 1], ['#7d8b92', 2]].forEach(([col, i]) => { const p = []; for (let x = 0; x <= 66; x++) p.push([18 + x * (w - 36) / 66, 96 + i * 54 - (wave(t - (66 - x) * .22, .5 + i * .13, i * 3) - .5) * 48]); line(c, p, col, 4); });
    fill(c, C.panel, 16, 262, w - 32, 52, 3); disc(c, 44, 288, 10, '#8b999f'); text(c, 'No active alarms', 68, 297, 25, C.ink, 'left', 400);
  });

  /* ---------- 201: step response of the pump-control project ---------- */
  S.s201 = live((c, w, h, t, s) => {
    const M = window.ProcessModel; fill(c, C.paper, 0, 0, w, h); if (!M) return; const cur = M.curves[s.tuning] || M.curves[0], X0 = 66, X1 = w - 20, Y0 = 296, Y1 = 78, T = 6, at = (x, y) => [X0 + (X1 - X0) * x / T, Y0 - (Y0 - Y1) * y / 1.5];
    text(c, cur.name, 20, 48, 36, C.ink); const l5 = at(0, 1.05)[1], sp = at(0, 1)[1]; for (let i = 0; i <= 6; i++) { line(c, [at(i, 0), at(i, 1.5)], '#d5dad7', 2); if (i % 2 === 0) text(c, `${i} s`, at(i, 0)[0], Y0 + 28, 22, C.dim, i === 6 ? 'right' : 'center', 400); }
    line(c, [[X0, sp], [X1, sp]], C.ink, 3, [12, 10]); line(c, [[X0, l5], [X1, l5]], C.alarm, 3, [3, 9]); text(c, 'limit +5%', X1 - 4, l5 - 12, 22, C.alarm, 'right', 400); text(c, 'SP', X0 - 12, sp + 8, 24, C.ink, 'right');
    const run = s.still ? T : Math.min(T, Math.max(0, (t - s.tuningAt) * 2.4)), path = (q, end) => { const p = []; for (let i = 0; i <= 200; i++) { const x = T * i / 200; if (x > end) break; p.push(at(x, M.at(q, x))); } return p; }; for (const q of M.curves) if (q !== cur) line(c, path(q, T), '#c2cac7', 3); const p = path(cur, run); if (p.length > 1) { line(c, p, cur.overshoot > 5 ? C.alarm : C.water, 7); if (run < T) disc(c, ...p[p.length - 1], 9, C.ink); }
    [['Rise', `${cur.rise.toFixed(2)} s`, cur.rise <= 1.5], ['Settling', `${cur.settling.toFixed(2)} s`, cur.settling <= 3], ['Overshoot', `${cur.overshoot < .05 ? '0' : cur.overshoot.toFixed(1)}%`, cur.overshoot <= 5]].forEach(([n, v, ok], i) => { const x = 20 + i * 224; text(c, n, x, 362, 24, C.dim, 'left', 400); text(c, v, x, 404, 40, ok ? C.ink : C.alarm); });
  });
  S.s201b = live((c, w, h, t) => { fill(c, C.bg, 0, 0, w, h); [['P-1', 'Duty', 1], ['P-2', 'Standby', 0]].forEach(([n, m, on], i) => { const y = 10 + i * 68; fill(c, C.panel, 8, y, w - 16, 60, 4); disc(c, 40, y + 30, 21, on ? '#e9f3ec' : '#cfd5d4', on ? C.water : '#87959b', 5); c.save(); c.translate(40, y + 30); if (on) c.rotate(t * 3); line(c, [[-11, 0], [11, 0]], on ? C.water : '#87959b', 5); line(c, [[0, -11], [0, 11]], on ? C.water : '#87959b', 5); c.restore(); text(c, n, 74, y + 28, 26); text(c, m, 74, y + 50, 20, C.dim, 'left', 400); }); });

  /* ---------- 202: drawing sheet of the GPA-16 concept model ---------- */
  S.s202 = (c, w, h, t, s) => {
    fill(c, '#f8f9f6', 0, 0, w, h); c.strokeStyle = '#1f3345'; c.lineWidth = 3; c.strokeRect(14, 14, w - 28, h - 28); if (s.sheet) { c.imageSmoothingQuality = 'high'; c.drawImage(s.sheet, 58, 22, 596, 596 * s.sheet.height / s.sheet.width); }
    fill(c, '#f8f9f6', w - 334, h - 120, 320, 106); c.lineWidth = 3; c.strokeRect(w - 334, h - 120, 320, 106); line(c, [[w - 334, h - 66], [w - 14, h - 66]], '#1f3345', 2); text(c, 'GPA-16', w - 320, h - 79, 34, '#1f3345'); text(c, 'Concept model, SOLIDWORKS', w - 320, h - 32, 24, '#1f3345', 'left', 400);
  };

  /* ---------- 203: published results of the Flow Watch model ---------- */
  S.s203 = (c, w, h) => {
    fill(c, C.glass, 0, 0, w, h); text(c, 'Flow Watch', 24, 50, 38, '#fff'); text(c, 'precision by class', w - 24, 48, 27, '#9fb0b7', 'right', 400);
    [['Benign', 99.99], ['DDoS', 99.92], ['Port scan', 99.11], ['Brute force', 97.98], ['Botnet', 62.30], ['Web attack', 34.44]].forEach(([n, v], i) => { const y = 84 + i * 60, low = v < 90; text(c, n, 24, y + 32, 29, '#e4ebee', 'left', 400); fill(c, '#25323a', 188, y + 8, 414, 32, 3); fill(c, low ? '#ef7a45' : '#3fb277', 188, y + 8, 414 * v / 100, 32, 3); text(c, `${v >= 99.95 ? '99.9' : v.toFixed(1)}%`, w - 24, y + 34, 30, low ? '#ffa57c' : '#e4ebee', 'right'); });
  };

  /* ---------- 301: closed loop on the whiteboard, study period on the laptop ---------- */
  S.s301 = (c, w, h) => {
    fill(c, '#fafbf9', 0, 0, w, h); const b = '#2b5f94', k = '#2a3338', r = '#c5411d', y = 176, box = (x, bw, n, col) => { c.strokeStyle = col || k; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); c.roundRect(x, y - 50, bw, 100, 8); c.stroke(); text(c, n, x + bw / 2, y + 13, 39, col || k, 'center'); };
    text(c, 'Closed loop', 44, 66, 44, b); arrow(c, 44, y, 128, y, k, 6); text(c, 'SP', 54, y - 18, 34, k); disc(c, 164, y, 32, null, k, 6); text(c, '+', 148, y + 9, 30, k, 'center'); text(c, '−', 166, y + 27, 34, r, 'center'); arrow(c, 198, y, 258, y, k, 6); box(264, 138, 'PLC', b); arrow(c, 404, y, 462, y, k, 6); box(468, 152, 'Valve'); arrow(c, 622, y, 680, y, k, 6); box(686, 176, 'Process'); arrow(c, 864, y, 956, y, k, 6); text(c, 'PV', 898, y - 18, 34, k);
    line(c, [[908, y + 4], [908, 330], [640, 330]], r, 6); c.strokeStyle = r; c.lineWidth = 6; c.beginPath(); c.roundRect(444, 288, 196, 84, 8); c.stroke(); text(c, 'Sensor', 542, 343, 39, r, 'center'); line(c, [[444, 330], [164, 330]], r, 6); arrow(c, 164, 330, 164, y + 40, r, 6); text(c, 'measure, compare, correct', 44, 432, 34, k, 'left', 400); line(c, [[44, 446], [420, 442]], b, 4);
  };
  S.s301b = (c, w, h) => { fill(c, C.paper, 0, 0, w, h); fill(c, C.air, 0, 0, w, 58); text(c, 'KBTU', 18, 43, 38, '#fff'); text(c, 'Automation and Control', 18, 100, 28, C.ink); fill(c, '#d3dad9', 18, 142, w - 36, 22, 4); const p = 39 / 44; fill(c, C.air, 18, 142, (w - 36) * p, 22, 4); text(c, 'Sep 2023', 18, 202, 25, C.dim, 'left', 400); text(c, 'May 2027', w - 18, 202, 25, C.dim, 'right', 400); };

  /* ---------- 302: training screen (heated tank) and scale ---------- */
  S.s302 = live((c, w, h, t) => {
    fill(c, C.bg, 0, 0, w, h); const q = t % 12, lv = q < 5 ? q / 5 : q < 8 ? 1 : 1 - (q - 8) / 4, heat = q >= 5 && q < 8; c.save(); c.beginPath(); c.roundRect(20, 18, 108, 142, 16); c.clip(); fill(c, C.panel, 20, 18, 108, 142); fill(c, '#5b9ccb', 20, 160 - 118 * lv, 108, 130); c.restore(); c.strokeStyle = '#4a585f'; c.lineWidth = 5; c.beginPath(); c.roundRect(20, 18, 108, 142, 16); c.stroke(); line(c, [[44, 138], [56, 126], [68, 146], [80, 126], [92, 146], [104, 132]], heat ? C.alarm : '#7d8b92', 6);
    [['Fill', q < 5], ['Heat', heat], ['Drain', q >= 8]].forEach(([n, on], i) => { const y = 18 + i * 49; fill(c, on ? '#2b5f94' : C.panel, 148, y, 128, 42, 4); text(c, n, 164, y + 30, 25, on ? '#fff' : C.dim); });
  });
  S.s302b = live((c, w, h, t, s) => { fill(c, s.stop ? '#5a1408' : C.glass, 0, 0, w, h); text(c, `${s.weight} kg`, w / 2, 46, 42, s.stop ? '#ffd9cb' : '#7fe0a8', 'center'); text(c, s.stop ? 'STOP' : 'RUN', w / 2, 81, 27, s.stop ? '#ffb095' : '#8fa3ab', 'center'); });

  /* ---------- 303: training desk ---------- */
  S.s303a = (c, w, h) => { fill(c, C.glass, 0, 0, w, h); text(c, 'SOCQuest', 20, 46, 34, '#fff'); [['14', 'investigations'], ['88', 'synthetic events'], ['29', 'network flows'], ['12', 'triage decisions']].forEach(([n, l], i) => { const y = 68 + i * 56; fill(c, '#1c2830', 16, y, w - 32, 48, 4); text(c, n, 74, y + 36, 34, '#7fc4f2', 'right'); text(c, l, 92, y + 34, 28, '#d5dfe3', 'left', 400); }); };
  S.s303b = live((c, w, h, t) => {
    fill(c, C.glass, 0, 0, w, h); const N = [[250, 150], [110, 78], [96, 214], [214, 256], [392, 70], [412, 180], [326, 246], [212, 44]]; const L = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [4, 5]]; L.forEach(([a, b], i) => { line(c, [N[a], N[b]], i === 4 ? '#ef7a45' : '#3b4d57', 5); const q = (t * .4 + i * .23) % 1; disc(c, N[a][0] + (N[b][0] - N[a][0]) * q, N[a][1] + (N[b][1] - N[a][1]) * q, 6, i === 4 ? '#ffb38f' : '#7fc4f2'); }); N.forEach((p, i) => disc(c, p[0], p[1], i ? 19 : 32, i === 5 ? '#ef7a45' : i ? '#2f5c7c' : '#7fc4f2', '#0f171c', 5));
  });
  S.s303c = live((c, w, h, t) => { fill(c, C.glass, 0, 0, w, h); const o = Math.floor(t * 1.4); for (let i = 0; i < 9; i++) { const n = o + i, q = k => Math.abs(Math.sin(n * 12.9 + k * 7.3) * 43758.5) % 1, hot = n % 11 === 7, y = 18 + i * 31; fill(c, hot ? '#ef7a45' : '#4c616c', 18, y, 74, 17, 2); fill(c, hot ? '#f3a27f' : '#6c93a8', 106, y, 90 + q(1) * 120, 17, 2); fill(c, '#33454f', 340, y, 40 + q(2) * 100, 17, 2); } });
  S.s303d = live((c, w, h, t) => {
    fill(c, C.glass, 0, 0, w, h); const rows = [['Office network', '#7fc4f2', 3], ['Demilitarised zone', '#b9c6cb', 2], ['SCADA and engineering', '#7fc4f2', 3], ['PLC and field devices', '#8fdcb0', 5]];
    rows.forEach(([n, col, k], i) => { const y = 14 + i * 111; fill(c, '#18242b', 18, y, w - 36, 94, 6); text(c, n, 40, y + 60, 35, '#e4ebee', 'left', 400); for (let j = 0; j < k; j++) { const x = w - 78 - j * 86; fill(c, '#0f171c', x, y + 22, 52, 50, 6); c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.roundRect(x, y + 22, 52, 50, 6); c.stroke(); } if (i < 3) { fill(c, '#c9471f', 440, y + 98, 90, 9, 3); const q = t * .35 % 1; if (i || q < .5) disc(c, 485, y + 94 + q * 24 - 6, 5, '#fff'); } });
  });
  window.PlantScreens = S;
})();
