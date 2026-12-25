/* 3D plant scene. Daylight is pre-computed and stored in the vertex colours, so drawing stays cheap on phones and old laptops.
   Public API: PlantScene.create(canvas, options) -> Promise<scene> */
(function () {
  'use strict';

  const LEVEL = { home: 0, zone: 1, station: 2 };
  const DEG = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

  /* ---------- decoding ---------- */
  async function unpack(base64) {
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  class Reader {
    constructor(u8) { this.b = u8; this.o = 0; }
    raw(n) { const a = this.b.subarray(this.o, this.o + n); this.o += n; return a; }
    bytes(n, out, stride, at) { let v = 0; for (let i = 0; i < n; i++) { v = (v + this.b[this.o + i]) & 255; out[at + i * stride] = v; } this.o += n; }
    delta(n, bytes, out, stride, at) {
      const b = this.b, o = this.o; let v = 0;
      for (let i = 0; i < n; i++) {
        let q = 0;
        for (let k = bytes - 1; k >= 0; k--) q = q * 256 + b[o + k * n + i];
        v += q % 2 ? -(q + 1) / 2 : q / 2;
        out[at + i * stride] = v;
      }
      this.o += n * bytes;
    }
  }

  /* ---------- shaders ---------- */
  const HEAD = `precision highp float;precision highp int;`;
  const VERT_BAKED = `${HEAD}
in vec3 position;in vec4 normal;in vec4 color;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec3 cameraPosition;uniform float uScale;
out vec3 vC,vN,vV;out vec2 vG;
void main(){vec4 w=modelMatrix*vec4(position*uScale,1.);vN=mat3(modelMatrix)*normal.xyz;vC=color.rgb;vG=vec2(max(normal.w,0.),color.a);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FRAG_BAKED = `${HEAD}
in vec3 vC,vN,vV;in vec2 vG;uniform vec3 uSun,uPaper;uniform float uDim,uAlpha;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(vV);float nv=clamp(dot(N,V),0.,1.);vec3 R=reflect(-V,N);float g=vG.x;
float f=(.03+.42*g*g)*mix(1.,.75,nv)+pow(1.-nv,5.)*.55*g;
vec3 env=mix(vec3(.5,.52,.52),vec3(.86,.91,.97),smoothstep(-.2,.35,R.z));env=mix(env,vec3(1.),smoothstep(.55,.62,R.z)*smoothstep(.98,.9,R.z)*.7*g);
float s=pow(max(dot(R,uSun),0.),mix(9.,70.,g))*g*.75;
vec3 c=mix(vC,env*mix(vec3(1.),vC+.25,.55),clamp(f,0.,1.)*vG.y)+s*vG.y;
c=mix(c,uPaper,uDim);if(uAlpha<.999){float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(d>uAlpha)discard;}o=vec4(c,1.);}`;
  const VERT_FLOOR = `${HEAD}
in vec3 position;in vec3 color;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uScale;out vec3 vC;out vec2 vU;
void main(){vec3 p=position*uScale;vU=vec2(p.x/15.+.5,p.y/10.+.5);vC=color*color;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`;
  const LIT = `uniform sampler2D uLight;uniform float uMax,uExp;
vec3 lit(vec3 a,vec2 u){vec3 l=texture(uLight,u).rgb;vec3 c=a*l*l*uMax*uExp/3.14159265;c=mix(c,.62+.38*(1.-exp(-(c-.62)/.38)),step(.62,c));return mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}`;
  const FRAG_FLOOR = `${HEAD}${LIT}
in vec3 vC;in vec2 vU;uniform vec3 uPaper;uniform float uDim;out vec4 o;void main(){o=vec4(mix(lit(vC,vU),uPaper,uDim),1.);}`;
  const VERT_LINE = `${HEAD}
in vec3 position;in vec3 normal;in float run;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 vN;out vec2 vU;out float vR;
void main(){vU=vec2(position.x/15.+.5,position.y/10.+.5);vN=normal;vR=run;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`;
  const FRAG_LINE = `${HEAD}${LIT}
in vec3 vN;in vec2 vU;in float vR;uniform vec3 uPaper,uSun,uPulse;uniform float uDim,uTime,uOpen,uOn;out vec4 o;
void main(){vec3 N=normalize(vN);float k=.55+.45*max(dot(N,uSun),0.)+.25*N.z;vec3 base=vec3(.055,.075,.085)*k;vec3 c=uOpen>.5?vec3(.2,.245,.265)*k*1.25:lit(base*1.4,vU);
float p=fract((vR-uTime*2.6)/3.6),w=smoothstep(0.,.045,p)*smoothstep(.2,.17,p);c=mix(c,uPulse*(.9+.2*N.z),w*uOn);o=vec4(mix(c,uPaper,uDim),1.);}`;
  const VERT_CARD = `${HEAD}in vec3 position;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`;
  const FRAG_CARD = `${HEAD}in vec2 vU;uniform sampler2D uMap;uniform float uDim;out vec4 o;void main(){vec2 e=smoothstep(vec2(0.),vec2(.1),vU)*smoothstep(vec2(0.),vec2(.1),1.-vU);float a=texture(uMap,vU).r*e.x*e.y;o=vec4(.13,.17,.2,a*.62*(1.-uDim*.8));}`;
  const FRAG_SCREEN = `${HEAD}in vec2 vU;uniform sampler2D uMap;uniform vec3 uPaper;uniform float uDim;out vec4 o;void main(){vec3 c=texture(uMap,vU).rgb;c+=.035*smoothstep(.2,1.,vU.y+vU.x*.35-.4);o=vec4(mix(c,uPaper,uDim),1.);}`;
  const VERT_LED = `${HEAD}in vec3 position;in vec3 color;in float phase;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uTime;out vec3 vC;
void main(){float b=step(.32,fract(uTime*(.35+phase*.9)+phase*7.));vC=mix(color*.32,color,phase<.12?1.:b);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`;
  const FRAG_LED = `${HEAD}in vec3 vC;uniform vec3 uPaper;uniform float uDim;out vec4 o;void main(){o=vec4(mix(vC,uPaper,uDim),1.);}`;
  const VERT_INST = `${HEAD}in vec3 position;in vec3 normal;in mat4 instanceMatrix;in vec4 tint;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec3 uSun;out vec3 vC;
void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vec3 N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);float k=.5+.24*N.z+.42*max(dot(N,uSun),0.);vC=mix(tint.rgb*k*1.12,tint.rgb*(.92+.16*N.z),tint.a);gl_Position=projectionMatrix*viewMatrix*w;}`;

  /* ---------- scene ---------- */
  async function create(canvas, opt) {
    const T = window.THREE, data = opt.data, paper = rgb(opt.paper || '#dfe3e0');
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = T.LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const u8 = await unpack(data.bin), rd = new Reader(u8);
    const headLen = new DataView(u8.buffer, u8.byteOffset).getUint32(0, true); rd.raw(4);
    const head = JSON.parse(new TextDecoder().decode(rd.raw(headLen)));
    const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('image')); i.src = src; });
    const [light, card, sheet] = await Promise.all([Promise.all(data.light.map(image)), Promise.all(data.card.map(image)), data.sheet ? image(data.sheet).catch(() => null) : null]);
    const tex = (img, mip) => { const t = new T.Texture(img); t.colorSpace = T.NoColorSpace; t.generateMipmaps = !!mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = mip ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; return t; };

    const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 1, 400);
    const sun = new T.Vector3(...head.light.sun), uPaper = { value: new T.Vector3(...paper) }, uSun = { value: sun }, uTime = { value: 0 }, uOn = { value: 1 };
    const raw = (vs, fs, uniforms, extra) => new T.RawShaderMaterial(Object.assign({ glslVersion: T.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms }, extra));
    const zones = [], lamps = [], movers = [], pick = [];

    head.zones.forEach((z, zi) => {
      const group = new T.Group(), uDim = { value: 0 }, zone = { group, uDim, parts: {}, screens: {}, stations: z.stations, view: z.view, signal: z.signal, index: zi, accent: opt.accents[zi] };
      scene.add(group);
      for (const m of z.meshes) {
        const n = m.v, pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), idx = n > 65535 ? new Uint32Array(m.i) : new Uint16Array(m.i);
        for (let a = 0; a < 3; a++) rd.delta(n, 2, pos, 4, a);
        const nn = rd.raw(n * 3), gg = rd.raw(n);
        for (let v = 0; v < n; v++) { nor[4 * v] = nn[v] << 24 >> 24; nor[4 * v + 1] = nn[n + v] << 24 >> 24; nor[4 * v + 2] = nn[2 * n + v] << 24 >> 24; nor[4 * v + 3] = gg[v] >> 1; }
        for (let a = 0; a < 4; a++) rd.bytes(n, col, 4, a);
        rd.delta(m.i, 3, idx, 1, 0);
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(pos, 4), 3, 0));
        g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('color', new T.BufferAttribute(col, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1));
        const uAlpha = { value: 1 }, mesh = new T.Mesh(g, raw(VERT_BAKED, FRAG_BAKED, { uScale: { value: 1 / 2000 }, uSun, uPaper, uDim, uAlpha }));
        mesh.frustumCulled = false; mesh.name = m.name; if (m.pivot) mesh.position.fromArray(m.pivot);
        const node = { mesh, uAlpha, home: mesh.position.clone(), axis: m.axis ? new T.Vector3(...m.axis) : null }; zone.parts[m.name] = node; group.add(mesh);
      }
      { // floor and painted marks
        const n = z.floor.v, pos = new Int16Array(n * 4), col = new Uint8Array(n * 4), idx = new Uint16Array(z.floor.i); for (let a = 0; a < 3; a++) rd.delta(n, 2, pos, 4, a); const c = rd.raw(n * 3); for (let v = 0; v < n; v++) for (let a = 0; a < 3; a++) col[4 * v + a] = c[a * n + v]; rd.delta(z.floor.i, 3, idx, 1, 0);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(pos, 4), 3, 0)); g.setAttribute('color', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(col, 4), 3, 0, true)); g.setIndex(new T.BufferAttribute(idx, 1));
        zone.lit = { uLight: { value: tex(light[zi], true) }, uMax: { value: z.lightMax }, uExp: { value: head.light.exposure } };
        const mesh = new T.Mesh(g, raw(VERT_FLOOR, FRAG_FLOOR, { uScale: { value: 1 / 2000 }, uPaper, uDim, ...zone.lit })); mesh.frustumCulled = false; group.add(mesh);
      }
      { // soft shadow of the slab on the ground
        const [x, y, w, h] = z.card, g = new T.PlaneGeometry(w, h); g.translate(x + w / 2, y + h / 2, -0.42); const mesh = new T.Mesh(g, raw(VERT_CARD, FRAG_CARD, { uMap: { value: tex(card[zi]) }, uDim }, { transparent: true, depthWrite: false })); mesh.renderOrder = -1; mesh.frustumCulled = false; group.add(mesh);
      }
      for (const s of z.screens) { // displays: a canvas for each one
        const c = document.createElement('canvas'), k = opt.screenScale || 1.6; c.width = Math.round(s.px[0] * k); c.height = Math.round(s.px[1] * k); const ctx = c.getContext('2d'); ctx.scale(c.width / s.px[0], c.height / s.px[1]);
        const g = new T.BufferGeometry(), t = tex(c, true); g.setAttribute('position', new T.Float32BufferAttribute(s.p.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
        const mesh = new T.Mesh(g, raw(VERT_CARD, FRAG_SCREEN, { uMap: { value: t }, uPaper, uDim })); mesh.frustumCulled = false; group.add(mesh); zone.screens[s.id] = { ctx, w: s.px[0], h: s.px[1], t, id: s.id };
      }
      if (z.leds.length) {
        const p = [], c = [], h = [], ix = []; z.leds.forEach((l, i) => { const n = new T.Vector3(...l.n), u = new T.Vector3(0, 0, 1).cross(n).normalize(), v = n.clone().cross(u); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(l.p[0] + (u.x * a + v.x * b) * l.s, l.p[1] + (u.y * a + v.y * b) * l.s, l.p[2] + (u.z * a + v.z * b) * l.s); c.push(l.c[0] / 255, l.c[1] / 255, l.c[2] / 255); h.push(l.h); } const q = 4 * i; ix.push(q, q + 1, q + 2, q, q + 2, q + 3); });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('phase', new T.Float32BufferAttribute(h, 1)); g.setIndex(ix); const mesh = new T.Mesh(g, raw(VERT_LED, FRAG_LED, { uTime, uPaper, uDim }, { side: T.DoubleSide })); mesh.frustumCulled = false; group.add(mesh);
      }
      z.lamps.forEach(l => lamps.push({ ...l, zone }));
      z.movers.forEach(m => movers.push({ ...m, zone, clock: 40, state: 1 }));
      zones.push(zone);
    });

    /* ---------- lamps of the stack lights and moving boxes: instanced ---------- */
    const instanced = (geo, count, parent, uDim) => { const tint = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), g = geo.clone(); g.setAttribute('tint', tint); const m = new T.InstancedMesh(g, raw(VERT_INST, FRAG_LED, { uSun, uPaper, uDim }), count); m.frustumCulled = false; parent.add(m); return { m, tint }; };
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), V3 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), ZERO = new T.Vector3(0, 0, 0), ZAX = new T.Vector3(0, 0, 1), XAX = new T.Vector3(1, 0, 0);
    const LAMP = { g: rgb('#2fd07a'), y: rgb('#ffc21f'), r: rgb('#f04a3c') }, lampSets = zones.map(z => { const list = lamps.filter(l => l.zone === z), geo = new T.CylinderGeometry(1, 1, 1, 16); geo.rotateX(Math.PI / 2); const I = instanced(geo, list.length, z.group, z.uDim); list.forEach((l, i) => { I.m.setMatrixAt(i, M4.compose(V3.set(l.p[0], l.p[1], l.p[2] + l.h / 2), Q.identity(), new T.Vector3(l.r, l.r, l.h))); }); return { list, I }; });
    const lampState = Array(9).fill('y'); let lampBlink = -1;
    const paintLamps = () => lampSets.forEach(({ list, I }) => { list.forEach((l, i) => { const on = lampBlink === l.s ? l.k === 'r' : lampState[l.s] === l.k, c = LAMP[l.k], k = on ? 1 : .42; I.tint.setXYZW(i, c[0] * k + (on ? .06 : .12), c[1] * k + (on ? .06 : .12), c[2] * k + (on ? .06 : .12), on ? 1 : 0); }); I.tint.needsUpdate = true; });

    const BOX = { packet: rgb('#e9ece9'), odd: rgb('#e8572c'), blue: rgb('#2f7fc0'), white: rgb('#f0f2ef'), grey: rgb('#4a565c'), card: rgb('#c79b67'), heavy: rgb('#e8572c') };
    const chamfer = (() => { const a = .5, b = .44, F = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0]], p = [], n = [], ix = []; for (const f of F) { const q = p.length / 3; for (const [u, v] of [[-b, -b], [b, -b], [b, b], [-b, b]]) { p.push(f[0] * a + f[3] * u + f[6] * v, f[1] * a + f[4] * u + f[7] * v, f[2] * a + f[5] * u + f[8] * v); n.push(f[0], f[1], f[2]); } ix.push(q, q + 1, q + 2, q, q + 2, q + 3); } const top = 16, side = [[0, 1], [1, 2], [2, 3], [3, 0]]; void side; void top; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; })();
    const boxGeo = new T.BoxGeometry(1, 1, 1); void chamfer;
    movers.forEach(m => { m.I = instanced(boxGeo, 26, m.zone.group, m.zone.uDim); m.tape = instanced(boxGeo, 26, m.zone.group, m.zone.uDim); });
    const along = (path, s) => { for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (s <= L || i === path.length - 1) { const t = clamp(s / L, 0, 1); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), (b[2] - a[2]) / L, s > L]; } s -= L; } return null; };
    const kindOf = (id, n) => { const h = Math.abs(Math.sin(n * 91.7 + 3.1) * 4375.5) % 1; if (id === 'packets') return h < .2 ? 'odd' : 'packet'; return ['blue', 'white', 'grey', 'card'][Math.floor(h * 4)]; };
    const bag = { on: false, grow: 0 }; // the 26 kg bag on the scale of lab 302
    const toward = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
    function moveBoxes(dt) {
      for (const m of movers) {
        const speed = m.id === 'packets' ? .85 : .55, scale = m.id === 'boxes'; if (scale) { m.state = toward(m.state, ctl.stop ? 0 : 1, dt * 4); bag.grow = toward(bag.grow, bag.on ? 1 : 0, dt * 5); } m.clock += dt * m.state;
        const L = m.path[1][0] - m.path[0][0], first = m.path[0][0], now = m.clock * speed, n1 = Math.floor(now / m.gap), n0 = Math.max(0, n1 - 25), push = {}; let c = 0;
        for (let n = n1; n >= n0; n--) {
          const kind = kindOf(m.id, n), s = now - n * m.gap; let p = null, a = 1, rot = 0; const exits = m.chutes ? ['blue', 'white', 'grey'].indexOf(kind) : kind === 'odd' ? 0 : -1, br = exits < 0 ? null : m.chutes ? m.chutes[exits] : m.branch;
          if (br && s > br.at - first) { const q = (s - (br.at - first)) * 1.5; if (q < .5) push[exits] = Math.max(push[exits] || 0, Math.sin(clamp(q / .5, 0, 1) * Math.PI)); const r = along(br.path, q); if (r[4]) { const over = (q - lengthOf(br.path)) / speed; a = clamp(1.6 - over * .7, 0, 1); if (a <= 0) continue; } p = r; rot = r[4] ? 0 : Math.atan2(r[3], Math.sqrt(1 - Math.min(1, r[3] * r[3]))); }
          else if (s > L) { a = clamp(1 - (s - L) / .18, 0, 1); if (a <= 0) continue; p = [m.path[1][0] + (s - L) * .6, m.path[1][1], m.path[1][2] - (s - L) * .4, 0]; } else p = [first + s, m.path[0][1], m.path[0][2], 0];
          if (c >= 25) break; const g = clamp(s / .22, 0, 1) * a * (scale && Math.abs(p[0] + 1.62) < .4 ? 1 - bag.grow : 1); Q.setFromAxisAngle(XAX, -rot); V3.set(p[0], p[1], p[2]); m.I.m.setMatrixAt(c, M4.compose(V3, Q, new T.Vector3(m.size[0] * g, m.size[1] * g, m.size[2] * g))); const col = BOX[kind]; m.I.tint.setXYZW(c, col[0], col[1], col[2], 0); m.tape.m.setMatrixAt(c, M4.compose(V3, Q, new T.Vector3(m.size[0] * .22 * g, m.size[1] * 1.012 * g, m.size[2] * 1.012 * g))); const d = kind === 'packet' ? [.62, .68, .68] : kind === 'white' ? [.75, .78, .77] : col.map(v => v * .72 + .05); m.tape.tint.setXYZW(c, d[0], d[1], d[2], 0); c++;
        }
        if (scale && bag.grow > .01) { const g = bag.grow; V3.set(-1.62, m.path[0][1], .86 + .17 + (1 - g) * .5); Q.identity(); m.I.m.setMatrixAt(c, M4.compose(V3, Q, new T.Vector3(.34 * g, .34 * g, .32 * g))); m.I.tint.setXYZW(c, ...BOX.heavy, 0); m.tape.m.setMatrixAt(c, M4.compose(V3, Q, new T.Vector3(.08 * g, .345 * g, .325 * g))); m.tape.tint.setXYZW(c, .3, .1, .05, 0); c++; }
        for (const I of [m.I, m.tape]) { I.m.count = c; I.m.instanceMatrix.needsUpdate = true; I.tint.needsUpdate = true; }
        if (m.id === 'packets') { const q = m.zone.parts.pusher2; if (q) q.mesh.position.y = q.home.y - .3 * (push[0] || 0); } else for (let i = 0; i < 3; i++) { const q = m.zone.parts['push' + (i + 1)]; if (q) q.mesh.position.y = q.home.y - .34 * (push[i] || 0); }
      }
    }
    const lengthOf = path => { let s = 0; for (let i = 1; i < path.length; i++) s += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); return s; };

    /* ---------- signal line ---------- */
    const lineMat = (z, open, off) => raw(VERT_LINE, FRAG_LINE, { uSun, uPaper, uDim: z.uDim, uTime, uOn, uOpen: { value: open ? 1 : 0 }, uPulse: { value: new T.Vector3(...rgb(z.accent)) }, ...z.lit }), LZ = .05;
    function tubeGeo(points, r, start) {
      const pts = []; let from = points[0]; const V = p => new T.Vector3(p[0], p[1], p[2] === undefined ? LZ : p[2]); let prev = V(from); pts.push(prev.clone());
      for (let i = 1; i < points.length; i++) { const b = V(points[i]), next = points[i + 1] && V(points[i + 1]); if (!next) { pts.push(b); break; } const d1 = b.clone().sub(prev).normalize(), d2 = next.clone().sub(b).normalize(), cut = Math.min(.42, b.distanceTo(prev) / 2, next.distanceTo(b) / 2), A = b.clone().addScaledVector(d1, -cut), B = b.clone().addScaledVector(d2, cut); for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(A.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(B, t * t)); } prev = b; }
      const p = [], n = [], u = [], ix = [], N = 8; let run = start; pts.forEach((c, i) => { const t = (pts[i + 1] || c).clone().sub(pts[i - 1] || c).normalize(), s = new T.Vector3(-t.y, t.x, 0).normalize(), up = t.clone().cross(s).normalize(); if (i) run += c.distanceTo(pts[i - 1]); for (let k = 0; k < N; k++) { const a = 2 * Math.PI * k / N, d = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); p.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); n.push(d.x, d.y, d.z); u.push(run); } if (i) for (let k = 0; k < N; k++) { const a = (i - 1) * N + k, b = (i - 1) * N + (k + 1) % N; ix.push(a, b, b + N, a, b + N, a + N); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('run', new T.Float32BufferAttribute(u, 1)); g.setIndex(ix); g.userData.end = run; return g; }
    const lineMeshes = [];
    function buildLines() {
      lineMeshes.splice(0).forEach(m => { m.geometry.dispose(); m.parent.remove(m); }); let run = 0; const add = (g, mat, parent) => { const m = new T.Mesh(g, mat); m.frustumCulled = false; parent.add(m); lineMeshes.push(m); return g.userData.end; };
      zones.forEach((z, i) => {
        z.matIn = z.matIn || lineMat(z, false); z.matOut = z.matOut || lineMat(z, true); const s = z.signal, a = s.trunk[0], b = s.trunk[1], u0 = run; run = add(tubeGeo([a, b], .055, u0), z.matIn, z.group); for (const d of s.drops) add(tubeGeo(d, .045, u0 + d[0][0] - a[0]), z.matIn, z.group);
        const next = zones[i + 1]; if (next) { const o = next.group.position.clone().sub(z.group.position), y = b[1]; let path; if (layout === 'row') path = [[b[0], y], [b[0] + (o.x - 15) / 2, y + o.y / 2], [o.x - 7.5, o.y + y]]; else { const gy = -5 - (Math.abs(o.y) - 10) / 2, L = o.x - 7.5; path = [[b[0], y, LZ], [b[0] + .7, y, LZ], [b[0] + .7, gy, -.3], [L - .7, gy, -.3], [L - .7, o.y + y, LZ], [L, o.y + y, LZ]]; } run = add(tubeGeo(path, .055, run), z.matOut, z.group); } });
    }

    /* ---------- layout and camera ---------- */
    let layout = '', W = 1, H = 1, view = null, from = null, cam = null, t0 = 0, dur = 0, dirty = true, motion = true, running = false, visible = true, last = 0, dpr = 1, slow = 0, tilt = [0, 0], tiltTo = [0, 0], state = { level: 'home', zone: -1, station: -1 }, handlers = {};
    const emit = (e, a) => (handlers[e] || []).forEach(f => f(a));
    function setLayout(name) { if (layout === name) return; place(name); buildLines(); dirty = true; }
    function place(name) { layout = name; zones.forEach((z, i) => { if (name === 'row') z.group.position.set((i - 1) * 17.4, 0, 0); else z.group.position.set((1 - i) * 4.03, (1 - i) * 13.2, 0); z.group.updateMatrixWorld(true); }); }
    const basis = (az, el) => { const a = az * DEG, e = el * DEG, f = new T.Vector3(Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), -Math.sin(e)), r = new T.Vector3(Math.cos(a), -Math.sin(a), 0), u = r.clone().cross(f); return { f, r, u }; };
    // closest camera position that keeps all points inside the free rectangle
    function fit(points, az, el, rect) {
      const { f, r, u } = basis(az, el), tan = Math.tan(camera.fov * DEG / 2), asp = W / H, X0 = (rect.x / W * 2 - 1) * tan * asp, X1 = ((rect.x + rect.w) / W * 2 - 1) * tan * asp, Y1 = (1 - rect.y / H * 2) * tan, Y0 = (1 - (rect.y + rect.h) / H * 2) * tan; let a0 = -1e9, a1 = 1e9, b0 = -1e9, b1 = 1e9;
      for (const q of points) { const p = new T.Vector3(...q), x = p.dot(r), y = p.dot(u), z = p.dot(f); a0 = Math.max(a0, x - X1 * z); a1 = Math.min(a1, x - X0 * z); b0 = Math.max(b0, y - Y1 * z); b1 = Math.min(b1, y - Y0 * z); }
      const c = Math.min((a1 - a0) / (X1 - X0), (b1 - b0) / (Y1 - Y0)), a = (a0 + X1 * c + a1 + X0 * c) / 2, b = (b0 + Y1 * c + b1 + Y0 * c) / 2, C = r.clone().multiplyScalar(a).addScaledVector(u, b).addScaledVector(f, c), mid = points.reduce((s, q) => s.add(new T.Vector3(...q)), new T.Vector3()).divideScalar(points.length), D = Math.max(2, mid.sub(C).dot(f));
      return { az, el, D, T: C.addScaledVector(f, D) };
    }
    // points along the visible outline of a zone, used to keep the scene clear of page text
    const outline = zones.map(z => { const v = z.view.focus, top = v.slice(4).sort((a, b) => a[0] - b[0]), ring = [v[0], v[1], v[2], ...top.reverse(), v[3]], out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; for (let k = 0; k < 7; k++) out.push([mix(p[0], q[0], k / 7), mix(p[1], q[1], k / 7), mix(p[2], q[2], k / 7)]); }); return out; });
    function solve(list, base, range, area, obstacles) {
      const pts = list.flatMap(z => z.view.focus.map(p => world(z, p))), rim = list.map(z => outline[z.index].map(p => world(z, p))), tan = Math.tan(camera.fov * DEG / 2), asp = W / H, obs = obstacles.map(o => [o.x - 10, o.y - 10, o.x + o.w + 10, o.y + o.h + 10]);
      const right = Math.max(0, ...obs.map(o => o[2] - area.x)), low = Math.max(0, ...obs.map(o => o[3] - area.y)); let best = null;
      const tops = [], lefts = []; for (let i = 0; i <= 10; i++) tops.push(Math.min(low, area.h * .7) * i / 10); for (let i = 0; i <= (list.length > 1 ? 0 : 5); i++) lefts.push(Math.min(right, area.w * .6) * i / 5);
      for (const az of range.az) for (const el of range.el) for (const t of tops) for (const l of lefts) {
        const c = fit(pts, az, el, { x: area.x + l, y: area.y + t, w: area.w - l, h: area.h - t }), { f, r, u } = basis(az, el), C = c.T.clone().addScaledVector(f, -c.D); let hits = 0;
        for (const ring of rim) { const s = ring.map(p => { const x = p[0] - C.x, y = p[1] - C.y, z = p[2] - C.z, d = x * f.x + y * f.y + z * f.z; return [((x * r.x + y * r.y + z * r.z) / (d * tan * asp) * .5 + .5) * W, (.5 - (x * u.x + y * u.y + z * u.z) / (d * tan) * .5) * H]; }); for (const o of obs) { for (const p of s) if (p[0] > o[0] && p[0] < o[2] && p[1] > o[1] && p[1] < o[3]) hits++; for (const [x, y] of [[o[0], o[1]], [o[2], o[1]], [o[2], o[3]], [o[0], o[3]], [(o[0] + o[2]) / 2, (o[1] + o[3]) / 2]]) { let ins = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) if ((s[i][1] > y) !== (s[j][1] > y) && x < (s[j][0] - s[i][0]) * (y - s[i][1]) / (s[j][1] - s[i][1]) + s[i][0]) ins = !ins; if (ins) hits += 3; } } }
        const score = 100 / c.D * (1 - .006 * Math.abs(az - base.az) - .006 * Math.abs(el - base.el)) / (1 + hits * 2); if (!best || score > best.score) best = { ...c, score, hits }; }
      return best; }
    const span = (c, d, n) => Array.from({ length: 2 * n + 1 }, (_, i) => c + (i - n) * d);
    const world = (z, p) => [p[0] + z.group.position.x, p[1] + z.group.position.y, p[2] + z.group.position.z];
    function target(s, rect, obstacles = []) {
      if (s.level === 'station') { const z = zones[s.zone], q = z.stations[s.station % 3], narrow = rect.w / rect.h < .95; return fit(q.focus.map(p => world(z, p)), q.az * (narrow ? .8 : 1), q.el + (narrow ? 5 : 0), rect); }
      if (s.level === 'zone') { const z = zones[s.zone], tall = rect.w / rect.h < 1.25; return solve([z], { az: 22, el: tall ? 42 : 37 }, { az: span(22, 4, 1), el: tall ? span(43, 5, 1) : span(37, 4, 1) }, rect, obstacles); }
      return layout === 'row' ? solve(zones, { az: 30, el: 33 }, { az: span(30, 3, 3), el: span(33, 3, 1) }, rect, obstacles) : solve(zones, { az: 17, el: 42 }, { az: [17], el: [36, 39, 42, 46, 50] }, rect, obstacles);
    }
    const travel = (a, b) => a.T.distanceTo(b.T) / Math.max(4, Math.min(a.D, b.D));
    function setView(s, rect, animate, obstacles) {
      const next = target(s, rect, obstacles), now = performance.now(); state = { ...s };
      const dims = zones.map((_, i) => (s.level === 'home' || i === s.zone ? 0 : s.level === 'zone' ? .62 : .8)); hot = -1;
      if (!animate || !cam) { view = next; cam = { ...next, T: next.T.clone() }; from = null; zones.forEach((z, i) => { z.uDim.value = dims[i]; }); }
      else { from = { ...cam, T: cam.T.clone(), dims: zones.map(z => z.uDim.value) }; view = next; t0 = now; const k = travel(from, view) + Math.abs(Math.log(from.D / view.D)); dur = clamp(620 + k * 320, 700, 1650); }
      zones.dims = dims; dirty = true; kick();
    }
    function applyCamera() {
      const a = cam.az + tilt[0], e = cam.el + tilt[1], { f, r, u } = basis(a, e); camera.position.copy(cam.T).addScaledVector(f, -cam.D); camera.matrixAutoUpdate = true; const m = new T.Matrix4().makeBasis(r, u, f.clone().negate()); camera.quaternion.setFromRotationMatrix(m); const near = clamp(cam.D * .12, .3, 12); camera.near = near; camera.far = Math.max(140, cam.D * 4); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    }

    /* ---------- animation ---------- */
    const ctl = { load: 100, loadNow: 100, shell: 0, shellTo: 0, fan: 0, tuning: 0, tuningAt: -9, still: false, stop: false, weight: 15, sheet }; let clock = 0, screenClock = 0;
    const partsNamed = n => zones.map(z => z.parts[n]).filter(Boolean);
    function animateParts(dt) {
      ctl.loadNow += (ctl.load - ctl.loadNow) * (1 - Math.exp(-dt * 1.6)); ctl.fan += dt * (1.2 + ctl.loadNow / 100 * 5.2); for (const n of ['fan1', 'fan2']) for (const p of partsNamed(n)) p.mesh.quaternion.setFromAxisAngle(ZAX, ctl.fan * (n === 'fan1' ? 1 : -1.07));
      const swing = Math.sin(clock * .22) * 16 * DEG; for (const n of ['table', 'gpa', 'gpaShell']) for (const p of partsNamed(n)) p.mesh.quaternion.setFromAxisAngle(ZAX, swing);
      const cyc = clock % 14, step = Math.floor(cyc / 2.8), fr = ease(clamp((cyc % 2.8) / 1.3, 0, 1)), ang = (step + fr) * 72 * DEG; for (const p of partsNamed('dial')) p.mesh.quaternion.setFromAxisAngle(p.axis, ang); for (const p of partsNamed('stepper')) p.mesh.quaternion.setFromAxisAngle(p.axis, ang);
      moveBoxes(dt);
    }
    function drawScreens(force) {
      const now = clock; for (const z of zones) { if (!force && (state.level === 'home' || z.index !== state.zone)) continue; for (const s of Object.values(z.screens)) { const f = opt.screens && opt.screens[s.id]; if (!f) continue; if (!force && (!f.live || state.level === 'station' && +s.id[3] !== state.station + 1)) continue; s.ctx.save(); f(s.ctx, s.w, s.h, now, ctl); s.ctx.restore(); s.t.needsUpdate = true; } } }
    function frame(now) {
      running = false; const dt = clamp((now - last) / 1000, 0, .08), gap = now - last; if (!visible) return; let busy = false; const flying = !!from;
      if (!flying && motion && gap < 15) { kick(); return; } last = now;
      if (from) { const t = clamp((now - t0) / dur, 0, 1), k = ease(t), hop = Math.sin(Math.PI * k) * Math.min(1.1, travel(from, view) * .16); cam.az = mix(from.az, view.az, k); cam.el = mix(from.el, view.el, k); cam.D = Math.exp(mix(Math.log(from.D), Math.log(view.D), k)) * (1 + hop); cam.T.lerpVectors(from.T, view.T, k); zones.forEach((z, i) => { z.uDim.value = mix(from.dims[i], zones.dims[i], k); }); if (t >= 1) { from = null; emit('arrive', state); } busy = true; }
      const sh = ctl.shellTo - ctl.shell; if (Math.abs(sh) > .002) { ctl.shell += clamp(sh, -dt * 1.8, dt * 1.8); for (const p of partsNamed('gpaShell')) { p.uAlpha.value = 1 - ctl.shell; p.mesh.visible = ctl.shell < .995; } busy = true; }
      if (motion) { clock += dt; uTime.value = clock; animateParts(dt); const k = 1 - Math.exp(-dt * 4); tilt[0] += (tiltTo[0] - tilt[0]) * k; tilt[1] += (tiltTo[1] - tilt[1]) * k; screenClock += dt; if (screenClock > (state.level === 'station' ? .08 : .4) && !flying) { screenClock = 0; drawScreens(false); } busy = true; }
      if (!from && zones.dims) zones.forEach((z, i) => { const to = zones.dims[i] + (hot >= 0 && hot !== i && state.level === 'home' ? .5 : 0), d = to - z.uDim.value; if (Math.abs(d) > .004) { z.uDim.value += motion ? d * (1 - Math.exp(-dt * 9)) : d; busy = true; } });
      applyCamera(); renderer.render(scene, camera); dirty = false; emit('frame');
      if (gap > 0 && gap < 400 && (flying || motion)) { slow = mix(slow, gap, .06); if (slow > 34 && dpr > .8 && now - tuned > 1500) { tuned = now; dpr = Math.max(.8, dpr * .82); slow = 20; size(); } }
      if (busy) kick(); }
    let tuned = 0, hot = -1; const TRUNK_Y = -2.7; const kick = () => { if (!running && visible) { running = true; requestAnimationFrame(frame); } };
    const size = () => { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); };
    function resize(w, h) { W = Math.max(1, w); H = Math.max(1, h); camera.aspect = W / H; camera.updateProjectionMatrix(); size(); dirty = true; kick(); }
    dpr = Math.min(window.devicePixelRatio || 1, opt.maxDpr || 2); paintLamps(); setLayout('row'); animateParts(.016); drawScreens(true);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); visible = false; emit('lost'); });
    const API = {
      start(name, az, el, rect) { setLayout(name); view = fit(zones.flatMap(z => z.view.focus.map(p => world(z, p))), az, el, rect); cam = { ...view, T: view.T.clone() }; from = null; state = { level: 'home', zone: -1, station: -1 }; zones.dims = [0, 0, 0]; zones.forEach(z => { z.uDim.value = 0; }); kick(); },
      resize, setLayout, setView, bestLayout(rect, obstacles) { const keep = layout, r = {}; for (const n of ['row', 'stack']) { place(n); r[n] = target({ level: 'home' }, rect, obstacles).score; } place(keep || 'row'); return r.row >= r.stack ? 'row' : 'stack'; }, get layout() { return layout; }, get moving() { return !!from; }, on(e, f) { (handlers[e] = handlers[e] || []).push(f); return API; },
      setMotion(v) { motion = v; ctl.still = !v; drawScreens(true); last = performance.now(); kick(); }, setVisible(v) { visible = v; if (v) { last = performance.now(); kick(); } }, render() { dirty = true; kick(); },
      pointer(x, y) { tiltTo = [x * 2.2, -y * 1.3]; }, visited(i) { lampState[i] = 'g'; paintLamps(); kick(); },
      project(p, zone) { const v = new T.Vector3(...world(zones[zone], p)).project(camera); return { x: (v.x * .5 + .5) * W, y: (.5 - v.y * .5) * H, z: v.z }; },
      stations: zones.flatMap(z => z.stations.map((s, i) => ({ ...s, zone: z.index, puck: z.signal.drops[i][0] }))),
      setLoad(v) { ctl.load = v; if (!motion) { ctl.loadNow = v; } drawScreens(true); kick(); }, setShell(open) { ctl.shellTo = open ? 1 : 0; if (!motion) { ctl.shell = ctl.shellTo; for (const p of partsNamed('gpaShell')) { p.uAlpha.value = 1 - ctl.shell; p.mesh.visible = !open; } } kick(); }, setTuning(i) { ctl.tuning = i; ctl.tuningAt = clock; drawScreens(true); kick(); },
      setLine(stop, weight) { ctl.stop = stop; ctl.weight = weight; bag.on = weight > 25; lampBlink = stop ? 7 : -1; paintLamps(); if (!motion) { bag.grow = bag.on ? 1 : 0; moveBoxes(0); } drawScreens(true); kick(); },
      emphasis(i) { hot = i; kick(); }, get clock() { return clock; },
      pick(x, y) { const n = new T.Vector3(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(camera).sub(camera.position).normalize(); for (const h of [0, 1.2, 2.4]) { const k = (h - camera.position.z) / n.z; if (!(k > 0)) continue; const X = camera.position.x + n.x * k, Y = camera.position.y + n.y * k; for (const z of zones) { const u = X - z.group.position.x, v = Y - z.group.position.y; if (Math.abs(u) < 7.5 && Math.abs(v) < 5) return { zone: z.index, station: u < -2.5 ? 0 : u < 2.5 ? 1 : 2 }; } } return null; },
      trunk() { const a = API.project([-7.5, TRUNK_Y, LZ], 0), b = API.project([-6.5, TRUNK_Y, LZ], 0); return { x: a.x, y: a.y, dx: b.x - a.x, dy: b.y - a.y, back: API.project([-7.5, 5, 0], 0) }; }, redraw() { drawScreens(true); kick(); }, get info() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr, slow, W, H, renderer: renderer.getContext().getParameter(renderer.getContext().RENDERER) }; }, _debug: { camera, scene, zones, renderer, fit, frame: () => frame(performance.now()) } };
    void ONE; void ZERO; void pick; void dirty; void LEVEL; return API;
  }
  window.PlantScene = { create };
})();
