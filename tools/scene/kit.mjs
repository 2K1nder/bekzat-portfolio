// Small solid-modelling kit for the plant scene. Units are metres, z is up, the front of every slab faces -y.
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const hex = s => Array.isArray(s) ? s : [1, 3, 5].map(k => lin(parseInt(s.slice(k, k + 2), 16) / 255));
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));

export const P = { // palette: control-room greys; colour only where it means something
  panel: '#d9ddd9', panel2: '#bcc4c2', mid: '#8d989a', graphite: '#3b464b', dark: '#252e32', black: '#171d20', white: '#f1f3f0', steel: '#b9c1c3', steel2: '#7f8b8f',
  gas: '#f0b400', gas2: '#cf9600', water: '#1c8a56', water2: '#146941', air: '#2377ba', air2: '#175a90', orange: '#e2552b', red: '#c42f2a', wood: '#cda87a', paper: '#f7f7f2',
  rubber: '#2c3337', copper: '#b87646', brass: '#c9a650', concrete: '#c6cac5', slab: '#aab1af', screen: '#10191d', casing: '#5e6f78', lampG: '#35c26f', lampY: '#ffc21f', lampR: '#e8463a', cyan: '#6fc7e8', cap: '#22333f',
};

class Mesh { constructor(name) { this.name = name; this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.meta = {}; } get count() { return this.p.length / 3; } }

export class Kit {
  constructor() { this.meshes = new Map(); this.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.cur = null; this.screens = []; this.leds = []; this.lamps = []; this.use('static'); }
  use(name, meta) { let m = this.meshes.get(name); if (!m) this.meshes.set(name, m = new Mesh(name)); if (meta) Object.assign(m.meta, meta); this.cur = m; return m; }
  part(name, meta, fn) { const keep = this.cur; const q = { ...meta }; if (q.pivot) q.pivot = this.pt(q.pivot); if (q.axis) q.axis = this.dir(q.axis); this.use(name, q); fn(); this.cur = keep; }
  // transforms
  frame(o, x, y, z, fn) { const k = this.M, a = this.pt(o), X = this.dir(x), Y = this.dir(y), Z = this.dir(z); this.M = [X[0], Y[0], Z[0], a[0], X[1], Y[1], Z[1], a[1], X[2], Y[2], Z[2], a[2]]; fn(); this.M = k; }
  at(x, y, z, deg, fn) { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); this.frame([x, y, z], [c, s, 0], [-s, c, 0], [0, 0, 1], fn); }
  tilt(o, deg, fn) { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); this.frame(o, [1, 0, 0], [0, c, s], [0, -s, c], fn); } // about local x
  pt(p) { const m = this.M; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]]; }
  dir(p) { const m = this.M; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]]; }
  v(p, n, c, g) { const m = this.cur, a = this.pt(p), b = this.dir(n); m.p.push(a[0], a[1], a[2]); m.n.push(b[0], b[1], b[2]); m.c.push(c[0], c[1], c[2]); m.g.push(g); return m.p.length / 3 - 1; }
  tri(a, b, c, ref) { const m = this.cur, q = i => [m.p[3 * i], m.p[3 * i + 1], m.p[3 * i + 2]], A = q(a), f = cross(sub(q(b), A), sub(q(c), A)); if (dot(f, f) < 1e-16) return; const r = ref || [m.n[3 * a] + m.n[3 * b] + m.n[3 * c], m.n[3 * a + 1] + m.n[3 * b + 1] + m.n[3 * c + 1], m.n[3 * a + 2] + m.n[3 * b + 2] + m.n[3 * c + 2]]; if (dot(f, r) >= 0) m.i.push(a, b, c); else m.i.push(a, c, b); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  // chamfered box; (x, y) is the centre, z the bottom. skip: faces that are never seen, e.g. '-z'
  box(x, y, z, w, d, h, o = {}) {
    const c = hex(o.c || P.panel), g = o.g ?? .25, seg = o.seg ?? .5, skip = o.skip || '', a = [w / 2, d / 2, h / 2], C = [x, y, z + h / 2], b = Math.min(o.b ?? .012, ...a.map(q => q * .45));
    const has = (k, s) => !skip.includes((s < 0 ? '-' : '+') + 'xyz'[k]), lo = a.map((q, k) => -q + (has(k, -1) ? b : 0)), hi = a.map((q, k) => q - (has(k, 1) ? b : 0)), nk = a.map((q, k) => Math.max(1, Math.ceil((hi[k] - lo[k]) / seg - .2)));
    const id = {}; const at = (k, i) => lo[k] + (hi[k] - lo[k]) * i / nk[k];
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { if (!has(k, s)) continue; const u = (k + 1) % 3, v = (k + 2) % 3, G = []; const n = [0, 0, 0]; n[k] = s; for (let i = 0; i <= nk[u]; i++) { G.push([]); for (let j = 0; j <= nk[v]; j++) { const p = [0, 0, 0]; p[k] = s * a[k]; p[u] = at(u, i); p[v] = at(v, j); G[i].push(this.v(add(C, p), n, c, g)); } } for (let i = 0; i < nk[u]; i++) for (let j = 0; j < nk[v]; j++) this.quad(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]); id[k + ',' + s] = { u, v, G }; }
    if (b > 0) {
      const on = (k, s, k2, s2, i) => { const f = id[k + ',' + s], e = s2 < 0 ? 0 : nk[k2]; return f.u === k2 ? f.G[e][i] : f.G[i][e]; };
      for (let k = 0; k < 3; k++) for (let q = k + 1; q < 3; q++) for (const s of [-1, 1]) for (const t of [-1, 1]) { if (!has(k, s) || !has(q, t)) continue; const m = 3 - k - q; for (let i = 0; i < nk[m]; i++) this.quad(on(k, s, q, t, i), on(k, s, q, t, i + 1), on(q, t, k, s, i + 1), on(q, t, k, s, i)); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) for (const r of [-1, 1]) { if (!has(0, s) || !has(1, t) || !has(2, r)) continue; this.tri(on(0, s, 1, t, r < 0 ? 0 : nk[2]), on(1, t, 0, s, r < 0 ? 0 : nk[2]), on(2, r, 0, s, t < 0 ? 0 : nk[1])); }
    }
  }
  // surface of revolution. strip: [[r, h, nr, nh], ...]
  lathe(o, axis, strip, { c = P.steel, g = .3, n, a0 = 0, a1 = Math.PI * 2 } = {}) {
    const ax = norm(axis), u = norm(cross(ax, Math.abs(ax[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), w = cross(ax, u), R = Math.max(...strip.map(q => q[0])), N = n || Math.max(8, Math.min(44, Math.round(R * 2 * Math.PI / .1) + 8)), full = a1 - a0 > 6.28, K = full ? N : N + 1, col = hex(c); let prev = null;
    for (const [r, h, nr, nh] of strip) { const l = Math.hypot(nr, nh) || 1, ring = []; if (r < 1e-6) { ring.push(this.v(add(o, mul(ax, h)), mul(ax, nh < 0 ? -1 : 1), col, g)); } else for (let i = 0; i < K; i++) { const a = a0 + (a1 - a0) * i / N, d = add(mul(u, Math.cos(a)), mul(w, Math.sin(a))); ring.push(this.v(add(add(o, mul(ax, h)), mul(d, r)), add(mul(d, nr / l), mul(ax, nh / l)), col, g)); }
      if (prev) for (let i = 0; i < N; i++) { const j = full ? (i + 1) % N : i + 1; if (prev.length === 1 && ring.length > 1) this.tri(prev[0], ring[i], ring[j]); else if (ring.length === 1 && prev.length > 1) this.tri(prev[i], prev[j], ring[0]); else if (ring.length > 1) this.quad(prev[i], prev[j], ring[j], ring[i]); }
      prev = ring; }
  }
  // cylinder or cone between two points with a small bevel
  cyl(p0, p1, r, o = {}) {
    const d = sub(p1, p0), L = len(d), r1 = o.r1 ?? r, b = Math.min(o.b ?? .01, L * .3, r * .5, Math.max(r1, 1e-3) * .5), seg = o.seg ?? .55, caps = o.cap ?? 'both', s = [], sl = (r - r1) / L, rings = (R, h, nh, rev) => { const m = Math.max(1, Math.ceil(R / (seg * .8))), a = []; for (let k = 0; k <= m; k++) a.push([R * k / m, h, 0, nh]); return rev ? a.reverse() : a; };
    if (caps === 'both' || caps === 'start') s.push(...rings(r - b, 0, -1)); const m = Math.max(1, Math.ceil(L / seg - .2)), h0 = s.length ? b : 0, h1 = caps === 'both' || caps === 'end' ? L - b : L;
    for (let k = 0; k <= m; k++) { const t = k / m; s.push([r + (r1 - r) * t, h0 + (h1 - h0) * t, 1, sl]); }
    if (caps === 'both' || caps === 'end') s.push(...rings(r1 - b, L, 1, true));
    this.lathe(p0, d, s, o);
  }
  // smooth profile given as points; corners sharper than the limit are split
  spin(o, axis, pts, opt = {}) { const lim = Math.cos((opt.crease ?? 40) * Math.PI / 180), N = []; for (let k = 0; k < pts.length - 1; k++) { const dr = pts[k + 1][0] - pts[k][0], dh = pts[k + 1][1] - pts[k][1], l = Math.hypot(dr, dh) || 1; N.push([dh / l, -dr / l]); }
    let strip = []; const flush = () => { if (strip.length > 1) this.lathe(o, axis, strip, opt); strip = []; };
    for (let k = 0; k < pts.length; k++) { const A = N[k - 1], B = N[k]; if (A && B) { const cs = A[0] * B[0] + A[1] * B[1]; if (cs > lim) strip.push([...pts[k], A[0] + B[0], A[1] + B[1]]); else { strip.push([...pts[k], ...A]); flush(); strip.push([...pts[k], ...B]); } } else strip.push([...pts[k], ...(A || B)]); } flush(); }
  ring(o, axis, R, r, opt = {}) { const m = opt.m || 7, s = []; for (let k = 0; k <= m; k++) { const a = 2 * Math.PI * k / m; s.push([R + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)]); } this.lathe(o, axis, s, opt); }
  ball(o, r, opt = {}) { const m = opt.m || 7, a0 = opt.from ?? -90, s = []; for (let k = 0; k <= m; k++) { const a = (a0 + (90 - a0) * k / m) * Math.PI / 180; s.push([k === m || (k === 0 && a0 === -90) ? 0 : r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)]); } this.lathe(o, opt.axis || [0, 0, 1], s, opt); }
  // pipe through points with rounded bends
  tube(pts, r, o = {}) {
    const bend = o.bend ?? r * 2.4, seg = o.seg ?? .55, n = o.n || Math.max(6, Math.min(26, Math.round(r * 2 * Math.PI / .075) + 6)), c = hex(o.c || P.steel), g = o.g ?? .3, path = [];
    const put = (p, t) => { const q = path[path.length - 1]; if (q && len(sub(q[0], p)) < 1e-5) { q[1] = t; return; } path.push([p, t]); };
    let from = pts[0]; const line = (a, b) => { const L = len(sub(b, a)), t = norm(sub(b, a)), m = Math.max(1, Math.ceil(L / seg - .2)); for (let k = 0; k <= m; k++) put(lerp(a, b, k / m), t); };
    for (let k = 1; k < pts.length; k++) { const B = pts[k]; if (k === pts.length - 1) { line(from, B); break; } const d1 = norm(sub(B, pts[k - 1])), d2 = norm(sub(pts[k + 1], B)), cs = Math.max(-1, Math.min(1, dot(d1, d2))), ang = Math.acos(cs); if (ang < .02) { line(from, B); from = B; continue; } const tl = Math.min(bend * Math.tan(ang / 2), len(sub(B, pts[k - 1])) * .5, len(sub(pts[k + 1], B)) * .5), R = tl / Math.tan(ang / 2), A = sub(B, mul(d1, tl)); line(from, A); const ax = norm(cross(d1, d2)), nn = cross(ax, d1), O = add(A, mul(nn, R)), m = Math.max(2, Math.ceil(ang / (o.fine ?? .34))); for (let q = 1; q <= m; q++) { const a = ang * q / m, dirn = add(mul(nn, -Math.cos(a)), mul(d1, Math.sin(a))); put(add(O, mul(dirn, R)), add(mul(d1, Math.cos(a)), mul(nn, Math.sin(a)))); } from = add(O, mul(add(mul(nn, -Math.cos(ang)), mul(d1, Math.sin(ang))), R)); }
    let u = norm(cross(path[0][1], Math.abs(path[0][1][2]) < .9 ? [0, 0, 1] : [1, 0, 0])), prev = null;
    path.forEach(([p, t], k) => { u = norm(sub(u, mul(t, dot(u, t)))); const w = cross(t, u), ring = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, d = add(mul(u, Math.cos(a)), mul(w, Math.sin(a))); ring.push(this.v(add(p, mul(d, r)), d, c, g)); } if (prev) for (let i = 0; i < n; i++) this.quad(prev[i], prev[(i + 1) % n], ring[(i + 1) % n], ring[i]); prev = ring; if ((k === 0 && o.cap0) || (k === path.length - 1 && o.cap1)) { const s = k === 0 ? -1 : 1, q = [this.v(p, mul(t, s), c, g)]; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; q.push(this.v(add(p, mul(add(mul(u, Math.cos(a)), mul(w, Math.sin(a))), r)), mul(t, s), c, g)); } for (let i = 0; i < n; i++) this.tri(q[0], q[1 + i], q[1 + (i + 1) % n]); } });
  }
  extrude(poly, z0, z1, o = {}) { // simple polygon in local xy
    const c = hex(o.c || P.panel), g = o.g ?? .25; let area = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) poly = [...poly].reverse();
    const T = earcut(poly); for (const [z, s] of [[z0, -1], [z1, 1]]) { if (o.skip?.includes(s < 0 ? '-z' : '+z')) continue; const id = poly.map(p => this.v([p[0], p[1], z], [0, 0, s], c, g)); for (const t of T) this.tri(id[t[0]], id[t[1]], id[t[2]]); }
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], n = norm([q[1] - p[1], p[0] - q[0], 0]), a = [[p, z0], [q, z0], [q, z1], [p, z1]].map(([w, z]) => this.v([w[0], w[1], z], n, c, g)); this.quad(...a); });
  }
  sheet(o, u, v, opt = {}) { const c = hex(opt.c || P.paper), g = opt.g ?? .1, seg = opt.seg ?? .5, n = norm(cross(u, v)), a = Math.max(1, Math.ceil(len(u) / seg - .2)), b = Math.max(1, Math.ceil(len(v) / seg - .2)), G = []; for (let i = 0; i <= a; i++) { G.push([]); for (let j = 0; j <= b; j++) G[i].push(this.v(add(o, add(mul(u, i / a), mul(v, j / b))), n, c, g)); } for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) this.quad(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]); }
  // display drawn at run time on a canvas: lower-left corner, width and height vectors
  screen(id, o, u, v, px) { const q = p => this.pt(p).map(x => +x.toFixed(4)), n = norm(cross(this.dir(u), this.dir(v))); this.screens.push({ id, p: [q(o), q(add(o, u)), q(add(add(o, u), v)), q(add(o, v))], n, px, part: this.cur.name === 'static' ? undefined : this.cur.name }); }
  led(p, n, s, c, ph) { this.leds.push({ p: this.pt(p), n: this.dir(n), s, c: hex(c), ph }); }

  // ---------- floor paint (separate meshes that share the floor light map) ----------
  paintPoly(poly, c, z = .004) { const keep = this.cur, k = this.use(this.paintOn || 'paint'), col = hex(c); void k; let A = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) poly = [...poly].reverse(); const id = poly.map(p => this.v([p[0], p[1], z], [0, 0, 1], col, 0)); for (const t of earcut(poly)) this.tri(id[t[0]], id[t[1]], id[t[2]]); this.cur = keep; }
  paintRect(x, y, w, d, c, z) { this.paintPoly([[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]], c, z); }
  paintLine(pts, w, c, z = .004, { closed = false, round = false } = {}) { const keep = this.cur; this.use(this.paintOn || 'paint'); const col = hex(c), n = pts.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[i], d = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; let t1 = norm([b[0] - a[0], b[1] - a[1], 0]), t2 = norm([d[0] - b[0], d[1] - b[1], 0]); if (!closed && i === 0) t1 = t2; if (!closed && i === n - 1) t2 = t1; const t = norm(add(t1, t2)), m = [-t[1], t[0], 0], k = Math.min(2, 1 / Math.max(.35, dot(m, [-t1[1], t1[0], 0]))) * w / 2; L.push(this.v([b[0] + m[0] * k, b[1] + m[1] * k, z], [0, 0, 1], col, 0)); R.push(this.v([b[0] - m[0] * k, b[1] - m[1] * k, z], [0, 0, 1], col, 0)); } for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; this.quad(R[i], R[j], L[j], L[i]); }
    if (round && !closed) for (const [e, f] of [[pts[0], pts[1]], [pts[n - 1], pts[n - 2]]]) { const a0 = Math.atan2(e[1] - f[1], e[0] - f[0]) - Math.PI / 2, id = [this.v([e[0], e[1], z], [0, 0, 1], col, 0)]; for (let k = 0; k <= 8; k++) { const a = a0 + Math.PI * k / 8; id.push(this.v([e[0] + Math.cos(a) * w / 2, e[1] + Math.sin(a) * w / 2, z], [0, 0, 1], col, 0)); } for (let k = 1; k <= 8; k++) this.tri(id[0], id[k], id[k + 1]); } this.cur = keep; }
  paintDisc(x, y, r, c, z, n = 40) { this.paintPoly(Array.from({ length: n }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]), c, z); }
  paintRing(x, y, r, w, c, z, a0 = 0, a1 = 360, n = 48) { const full = a1 - a0 >= 360; this.paintLine(Array.from({ length: full ? n : n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), w, c, z, { closed: full }); }
  hazard(x, y, w, d, step = .32, c1 = P.gas, c2 = P.dark) { this.paintRect(x, y, w, d, c1, .003); const X0 = x - w / 2, X1 = x + w / 2, Y0 = y - d / 2, Y1 = y + d / 2, H = d; for (let s = X0 - H; s < X1; s += step) { let q = [[s, Y0], [s + step / 2, Y0], [s + step / 2 + H, Y1], [s + H, Y1]]; q = clip(q, 0, X0, 1); q = clip(q, 0, X1, -1); if (q.length > 2) this.paintPoly(q, c2, .005); } }
  text(str, x, y, h, w, c, z = .006, stretch = 1) { let X = x; for (const ch of str) { const G = GLYPH[ch]; if (!G) { X += h * .4; continue; } for (const s of G.s) this.paintLine(s.p.map(p => [X + p[0] * h / 100, y + (100 - p[1]) * h / 100 * stretch]), w, c, z, { closed: s.closed, round: true }); X += (G.w + 26) * h / 100; } return X; }
}
const clip = (q, ax, v, s) => { const out = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], A = (a[ax] - v) * s, B = (b[ax] - v) * s; if (A >= 0) out.push(a); if (A * B < 0) { const t = A / (A - B); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return out; };
function earcut(poly) { const n = poly.length, idx = poly.map((_, i) => i), out = [], ar = (a, b, c) => (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[b][1] - poly[a][1]) * (poly[c][0] - poly[a][0]); let guard = 0; if (n > 8 && poly.every((_, i) => ar(i, (i + 1) % n, (i + 2) % n) > -1e-9)) { for (let i = 1; i < n - 1; i++) out.push([0, i, i + 1]); return out; }
  while (idx.length > 3 && guard++ < 4000) { let cut = false; for (let i = 0; i < idx.length; i++) { const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]; if (ar(a, b, c) <= 1e-12) continue; if (idx.some(p => p !== a && p !== b && p !== c && ar(a, b, p) >= 0 && ar(b, c, p) >= 0 && ar(c, a, p) >= 0)) continue; out.push([a, b, c]); idx.splice(i, 1); cut = true; break; } if (!cut) break; } if (idx.length === 3) out.push([...idx]); return out; }

// ---------- lettering: single-stroke capitals in the spirit of ISO 3098, cap height 100 ----------
const arc = (cx, cy, rx, ry, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
export const GLYPH = {
  0: { w: 54, s: [{ closed: true, p: [...arc(27, 28, 27, 28, 180, 360), ...arc(27, 72, 27, 28, 0, 180)] }] },
  1: { w: 26, s: [{ p: [[0, 24], [26, 0], [26, 100]] }] },
  2: { w: 54, s: [{ p: [...arc(27, 27, 27, 27, 188, 385, 14), [0, 100], [55, 100]] }] },
  3: { w: 54, s: [{ p: [[3, 0], [51, 0], [25, 40], ...arc(25, 70, 29, 30, -90, 152, 14)] }] },
};
