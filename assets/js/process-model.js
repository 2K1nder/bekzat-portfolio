/* Pumping-station model from the S7-1200 course project (README and SIS 4 report):
   W(s) = 0.13 / ((0.5s + 1)(0.61s + 1)(0.26s + 1)), unity feedback, PID with a derivative filter Tf = Td / 10.
   The curves are computed here, in the browser, and match the figures published in the repository. */
(function () {
  'use strict';
  const K = 0.13, Tv = 0.5, Tm = 0.61, Th = 0.26;

  function step(c, tEnd, dt) {
    const n = Math.round(tEnd / dt) + 1, y = new Float64Array(n);
    let a = 0, b = 0, p = 0, i = 0, z = 0;
    const f = s => {
      const e = 1 - s[2], u = c.Kp * e + c.Kp / c.Ti * s[3] + c.Kp * c.Td / c.Tf * (e - s[4]);
      return [(K * u - s[0]) / Tv, (s[0] - s[1]) / Tm, (s[1] - s[2]) / Th, e, (e - s[4]) / c.Tf];
    };
    const mix = (s, k, h) => s.map((v, q) => v + k[q] * h);
    let s = [a, b, p, i, z];
    for (let q = 1; q < n; q++) {
      const k1 = f(s), k2 = f(mix(s, k1, dt / 2)), k3 = f(mix(s, k2, dt / 2)), k4 = f(mix(s, k3, dt));
      s = s.map((v, j) => v + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      y[q] = s[2];
    }
    return y;
  }
  function measure(y, dt) {
    let t10 = 0, t90 = 0, settle = 0, max = 0;
    for (let q = 1; q < y.length; q++) {
      if (!t10 && y[q] >= 0.1) t10 = (q - (y[q] - 0.1) / (y[q] - y[q - 1])) * dt;
      if (!t90 && y[q] >= 0.9) t90 = (q - (y[q] - 0.9) / (y[q] - y[q - 1])) * dt;
      if (Math.abs(y[q] - 1) > 0.02) settle = (q + 1) * dt;
      if (y[q] > max) max = y[q];
    }
    return { rise: t90 - t10, settling: settle, overshoot: Math.max(0, (max - 1) * 100) };
  }
  // ultimate gain of the P loop (Routh-Hurwitz) and the reaction-curve tangent
  function tunings() {
    const a3 = Tv * Tm * Th, a2 = Tv * Tm + Tv * Th + Tm * Th, a1 = Tv + Tm + Th;
    const Ku = (a2 * a1 / a3 - 1) / K, Pu = 2 * Math.PI / Math.sqrt(a1 / a3);
    const dt = 0.001; let s = [0, 0, 0], prev = 0, best = 0, L = 0, slope = 0;
    for (let q = 1; q < 6000; q++) {
      const g = v => [(K - v[0]) / Tv, (v[0] - v[1]) / Tm, (v[1] - v[2]) / Th];
      const k1 = g(s), k2 = g(s.map((v, j) => v + k1[j] * dt / 2)), k3 = g(s.map((v, j) => v + k2[j] * dt / 2)), k4 = g(s.map((v, j) => v + k3[j] * dt));
      s = s.map((v, j) => v + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      const d = (s[2] - prev) / dt; if (d > best) { best = d; slope = d; L = q * dt - s[2] / d; } prev = s[2];
    }
    const Ta = K / slope, a = K * L / Ta, pid = (Kp, Ti, Td) => ({ Kp, Ti, Td, Tf: Td / 10 });
    return { zn: pid(0.6 * Ku, Pu / 2, Pu / 8), chr: pid(0.6 / a, Ta, 0.5 * L), exp: pid(16, 1.2, 0.3), Ku, Pu, L, Ta };
  }
  const t = tunings(), dt = 0.005, make = (id, name, c) => { const y = step(c, 8, dt); return { id, name, gains: c, y, dt, ...measure(step(c, 20, 0.002), 0.002) }; };
  window.ProcessModel = {
    plant: { K, Tv, Tm, Th }, Ku: t.Ku, Pu: t.Pu,
    curves: [make('exp', 'Refined by hand', t.exp), make('chr', 'Chien-Hrones-Reswick', t.chr), make('zn', 'Ziegler-Nichols', t.zn)],
    at(curve, time) { const q = time / curve.dt, i = Math.floor(q); return i >= curve.y.length - 1 ? curve.y[curve.y.length - 1] : curve.y[i] + (curve.y[i + 1] - curve.y[i]) * (q - i); }
  };
})();
