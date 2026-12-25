/* Viewer for the GPA-16 concept model: rotate, zoom, open the enclosure, wireframe, highlight a system.
   GpaViewer.mount(element) -> Promise<viewer>. Needs three.min.js and gpa16-data.js. */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HEAD = 'precision highp float;precision highp int;';

  async function decode(base64) {
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    const u8 = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    let o = 4; const len = new DataView(u8.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(o, o + len))); o += len;
    let V = 0, I = 0, E = 0; for (const b of head.bodies) { V += b[0]; I += b[1]; E += b[2]; }
    const take = (n, bytes) => { const at = o; o += n * bytes; return i => { let q = 0; for (let k = bytes - 1; k >= 0; k--) q = q * 256 + u8[at + k * n + i]; return q % 2 ? -(q + 1) / 2 : q / 2; }; };
    const px = take(V, 2), py = take(V, 2), pz = take(V, 2), nAt = o; o += 2 * V; const cAt = o; o += V;
    const ix = take(I, 3), ex = take(E, 2), ey = take(E, 2), ez = take(E, 2);
    const parts = [0, 1].map(s => { let v = 0, i = 0, e = 0; for (const b of head.bodies) if ((b[3] === 1) === !!s) { v += b[0]; i += b[1]; e += b[2]; } return { pos: new Int16Array(v * 4), nor: new Int8Array(v * 4), col: new Uint8Array(v * 4), idx: new Uint32Array(i), edge: new Int16Array(e * 4), v: 0, i: 0, e: 0 }; });
    let vi = 0, ii = 0, ei = 0;
    for (const [nv, ni, ne, group] of head.bodies) {
      const p = parts[group === 1 ? 1 : 0], base = p.v; let x = 0, y = 0, z = 0;
      for (let k = 0; k < nv; k++, vi++, p.v++) {
        x += px(vi); y += py(vi); z += pz(vi); const a = 4 * p.v; p.pos[a] = x; p.pos[a + 1] = y; p.pos[a + 2] = z;
        let nx = (u8[nAt + vi] << 24 >> 24) / 127, ny = (u8[nAt + V + vi] << 24 >> 24) / 127; const nz = 1 - Math.abs(nx) - Math.abs(ny); if (nz < 0) { const X = (1 - Math.abs(ny)) * (nx < 0 ? -1 : 1); ny = (1 - Math.abs(nx)) * (ny < 0 ? -1 : 1); nx = X; } const l = Math.hypot(nx, ny, nz) || 1;
        p.nor[a] = nx / l * 127; p.nor[a + 1] = ny / l * 127; p.nor[a + 2] = nz / l * 127; const c = head.palette[u8[cAt + vi]]; p.col[a] = c[0]; p.col[a + 1] = c[1]; p.col[a + 2] = c[2]; p.col[a + 3] = group;
      }
      let q = 0; for (let k = 0; k < ni; k++, ii++) { q += ix(ii); p.idx[p.i++] = q + base; }
      x = y = z = 0; for (let k = 0; k < ne; k++, ei++, p.e++) { x += ex(ei); y += ey(ei); z += ez(ei); const a = 4 * p.e; p.edge[a] = x; p.edge[a + 1] = y; p.edge[a + 2] = z; p.edge[a + 3] = group; }
    }
    return parts;
  }

  const VERT = `${HEAD}in vec3 position;in vec3 normal;in vec4 color;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 cameraPosition;out vec3 vN,vV,vC;flat out float vG;
void main(){vec3 p=position*.001-vec3(6.8,0.,0.);vN=normal;vC=color.rgb;vG=color.a*255.;vV=cameraPosition-p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const FRAG = `${HEAD}in vec3 vN,vV,vC;flat in float vG;uniform float uPick,uAlpha;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(vV);if(dot(N,V)<0.)N=-N;vec3 L=normalize(vec3(.45,.8,.55)),H=normalize(L+V);
float d=max(dot(N,L),0.),sky=.5+.5*N.y;vec3 c=vC;bool on=uPick<0.||abs(uPick-vG)<.5;if(!on)c=mix(vec3(dot(c,vec3(.3,.6,.1))),vec3(.9),.74);
c*=.5+.27*sky+.42*d;c+=vec3(1.)*pow(max(dot(N,H),0.),38.)*.16+pow(1.-max(dot(N,V),0.),4.)*.08;
if(uAlpha<.999){float q=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(q>uAlpha)discard;}o=vec4(c,1.);}`;
  const VLINE = `${HEAD}in vec4 position;uniform mat4 viewMatrix,projectionMatrix;flat out float vG;out float vD;void main(){vec4 e=viewMatrix*vec4(position.xyz*.001-vec3(6.8,0.,0.),1.);vD=-e.z;vG=position.w;gl_Position=projectionMatrix*e;}`;
  const FLINE = `${HEAD}flat in float vG;in float vD;uniform float uPick,uAlpha,uDist;uniform vec3 uInk;out vec4 o;void main(){bool on=uPick<0.||abs(uPick-vG)<.5;float f=mix(1.,.35,smoothstep(uDist-8.,uDist+9.,vD));o=vec4(uInk,uAlpha*(on?1.:.16)*f);}`;
  const VSHADOW = `${HEAD}in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
  const FSHADOW = `${HEAD}in vec2 vP;out vec4 o;float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}void main(){float a=1.-smoothstep(-1.2,3.4,box(vP-vec2(-.2,-.5),vec2(8.1,3.1)));o=vec4(.1,.14,.17,a*a*.42);}`;

  async function mount(host) {
    const T = window.THREE; if (!T || !window.GPA16_DATA) throw Error('model files are missing');
    const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-roledescription', '3D model');
    canvas.setAttribute('aria-label', '3D model of the GPA-16 gas compressor unit. Drag or use the arrow keys to rotate, plus and minus to zoom.');
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.setClearColor(0, 0);
    const parts = await decode(window.GPA16_DATA), scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 1, 300);
    const uPick = { value: -1 }, uDist = { value: 40 }, ink = { value: new T.Vector3(.08, .13, .17) }, sets = [];
    for (const p of parts) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(p.pos, 4), 3, 0)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(p.nor, 4), 3, 0, true)); g.setAttribute('color', new T.BufferAttribute(p.col, 4, true)); g.setIndex(new T.BufferAttribute(p.idx, 1));
      const uAlpha = { value: 1 }, mesh = new T.Mesh(g, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { uPick, uAlpha }, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(p.edge, 4)); const lAlpha = { value: .5 }, line = new T.LineSegments(lg, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VLINE, fragmentShader: FLINE, uniforms: { uPick, uInk: ink, uAlpha: lAlpha, uDist }, transparent: true, depthWrite: false }));
      mesh.frustumCulled = line.frustumCulled = false; scene.add(mesh, line); sets.push({ mesh, line, uAlpha, lAlpha });
    }
    const sg = new T.PlaneGeometry(30, 20); sg.rotateX(-Math.PI / 2); sg.translate(0, -.32, 0); const shadow = new T.Mesh(sg, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VSHADOW, fragmentShader: FSHADOW, transparent: true, depthWrite: false })); shadow.renderOrder = -1; scene.add(shadow);

    const HOME = { yaw: .62, pitch: .3, zoom: 1 }, s = { ...HOME, open: false, wire: false, pick: -1, spin: false }, now = { ...HOME, shell: 1, wire: 0 };
    let W = 1, H = 1, queued = false, last = 0, visible = true, still = matchMedia('(prefers-reduced-motion: reduce)').matches; const listeners = [];
    const changed = () => { listeners.forEach(f => f({ ...s })); draw(); };
    function place() {
      const fit = Math.max(1, 1.18 / (W / H)), d = 47.5 * fit / now.zoom, c = Math.cos(now.pitch), bar = W < 560 ? 50 / H * 2 * d * Math.tan(12 * Math.PI / 180) : 0; uDist.value = d; // on phones the buttons take the lower part
      const off = new T.Vector3(0, 5.75 - bar, 0); camera.position.set(Math.sin(now.yaw) * c * d, Math.sin(now.pitch) * d, Math.cos(now.yaw) * c * d).add(off); camera.lookAt(off); camera.near = Math.max(.5, d - 24); camera.far = d + 34; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    function frame(t) {
      queued = false; if (!visible) return; const dt = clamp((t - last) / 1000, 0, .05); last = t; if (s.spin) s.yaw += dt * .32;
      const k = still ? 1 : 1 - Math.exp(-dt * 11); let more = s.spin; const follow = (key, to, eps) => { const d = to - now[key]; if (Math.abs(d) < eps) now[key] = to; else { now[key] += d * k; more = true; } };
      follow('yaw', s.yaw, 1e-4); follow('pitch', s.pitch, 1e-4); follow('zoom', s.zoom, 1e-4); follow('shell', s.open ? 0 : 1, .004); follow('wire', s.wire ? 1 : 0, .004);
      sets.forEach((q, i) => { const a = i ? now.shell : 1; q.uAlpha.value = a * (1 - now.wire); q.mesh.visible = q.uAlpha.value > .005; q.lAlpha.value = (s.wire ? .62 : .5) * a; q.line.visible = a > .005; });
      place(); renderer.render(scene, camera); if (more) draw(); }
    function draw() { if (!queued && visible) { queued = true; requestAnimationFrame(frame); } }
    function resize() { W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); camera.aspect = W / H; draw(); }

    const pts = new Map(); let pinch = 0, armed = false;
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); armed = true; if (s.spin) { s.spin = false; changed(); } pinch = 0; });
    canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { s.yaw -= dx * .0075; if (e.pointerType !== 'touch' || document.fullscreenElement) s.pitch = clamp(s.pitch + dy * .006, -.35, 1.45); draw(); } else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(d / pinch); pinch = d; } });
    const up = e => { pts.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('pointerleave', () => { if (!pts.size) armed = false; });
    canvas.addEventListener('wheel', e => { if (!armed && !document.fullscreenElement) return; e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false }); // the page keeps scrolling until the model is clicked
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { s.yaw += k[0]; s.pitch = clamp(s.pitch + k[1], -.35, 1.45); s.spin = false; } else if (e.key === '+' || e.key === '=') zoomBy(1.18); else if (e.key === '-') zoomBy(1 / 1.18); else return; e.preventDefault(); e.stopPropagation(); changed(); });
    function zoomBy(f) { s.zoom = clamp(s.zoom * f, .7, 5); draw(); }
    host.append(canvas); new ResizeObserver(resize).observe(host); new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); draw(); }).observe(host); resize();
    return {
      canvas, zoomBy, resize, on: f => listeners.push(f), get state() { return { ...s }; },
      setOpen(v) { s.open = v; changed(); }, setWire(v) { s.wire = v; changed(); }, setSpin(v) { s.spin = v; last = performance.now(); changed(); },
      pick(g) { s.pick = g; uPick.value = g; if (g > 1 && g !== 6) s.open = true; if (g === 1) s.open = false; changed(); },
      reset() { Object.assign(s, HOME, { open: false, wire: false, spin: false, pick: -1 }); now.yaw = Math.atan2(Math.sin(now.yaw), Math.cos(now.yaw)); uPick.value = -1; changed(); },
      _debug: { T, scene, camera, renderer, sets, shadow, parts }
    };
  }
  window.GpaViewer = { mount };
})();
