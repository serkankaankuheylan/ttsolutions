/**
 * The footer's world (TASARIM.md §7.4). The old site opened on a still photograph of a globe drawn as a network
 * (site-audit/assets/images/homepage/home-hero-bg.jpg): points on a sphere joined by straight lines, the near side
 * sharp, the far side melting into soft discs. Here that globe lives, pale, behind the footer: it turns slowly by
 * itself, leans a little toward the pointer, the points near the pointer brighten, and every second or so a signal
 * runs along a few of its lines and lights each point it reaches.
 *
 * The network is the same on every visit (seeded): points spread evenly but in no pattern over the sphere, joined
 * by its triangulation (the convex hull of the points), then thinned to a net, the longest lines first. Depth of
 * field as in the photograph: the nearest cap is in focus; the farther a point or a line lies behind it, the wider
 * and fainter it is drawn, until the far side is a field of soft discs. A few motes float around it, out of focus.
 *
 * WebGL2, one canvas over the globe's own box (its place and size come from CSS: --globe-x, --globe-y, --globe-rh,
 * --globe-rw, --globe-fade on .ft-world), drawn only while the footer is on screen. Reduced motion: one still
 * frame, no signals, no pointer. Without WebGL2 (or without script) there is no globe; nothing else changes.
 */
import type { Scope } from '../core/scope';

const TAU = Math.PI * 2;
type V3 = [number, number, number];

/* --- the network ------------------------------------------------------------------------------------------ */

/** a small seeded random (mulberry32): the same world on every visit */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const onSphere = (r: () => number): V3 => {
  const z = r() * 2 - 1;
  const a = r() * TAU;
  const s = Math.sqrt(1 - z * z);
  return [s * Math.cos(a), s * Math.sin(a), z];
};

const d2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/* The network is built in slices (generators that pause every few dozen points), so making it never holds the page
   for more than a few milliseconds: built at once it took ~50 ms, a dropped frame while scrolling into the footer. */
type Work<T> = Generator<void, T, void>;

/** points spread evenly but in no pattern: each the best of k candidates (farthest from those already placed) */
function* scatter(n: number, r: () => number, k: number): Work<V3[]> {
  const P: V3[] = [onSphere(r)];
  while (P.length < n) {
    let best = P[0];
    let far = -1;
    for (let c = 0; c < k; c++) {
      const q = onSphere(r);
      let near = Infinity;
      for (const p of P) {
        const d = d2(p, q);
        if (d < near) near = d;
      }
      if (near > far) {
        far = near;
        best = q;
      }
    }
    P.push(best);
    if (P.length % 24 === 0) yield;
  }
  return P;
}

/** the sphere's triangles: the convex hull of points on it (incremental; every point on a sphere is on its hull) */
function* triangles(P: V3[]): Work<[number, number, number][]> {
  interface Face {
    a: number;
    b: number;
    c: number;
    n: V3;
    d: number;
    on: boolean;
  }
  const make = (a: number, b: number, c: number): Face => {
    const A = P[a];
    const B = P[b];
    const C = P[c];
    const u: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const v: V3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l;
    n[1] /= l;
    n[2] /= l;
    return { a, b, c, n, d: n[0] * A[0] + n[1] * A[1] + n[2] * A[2], on: true };
  };
  const side = (f: Face, p: V3) => f.n[0] * p[0] + f.n[1] * p[1] + f.n[2] * p[2] - f.d;
  // the first four points as a tetrahedron, every face turned away from its centre
  const g: V3 = [0, 1, 2].map((i) => (P[0][i] + P[1][i] + P[2][i] + P[3][i]) / 4) as V3;
  let faces: Face[] = [];
  for (const [a, b, c] of [
    [0, 1, 2],
    [0, 1, 3],
    [0, 2, 3],
    [1, 2, 3],
  ]) {
    const f = make(a, b, c);
    faces.push(side(f, g) > 0 ? make(a, c, b) : f);
  }
  for (let i = 4; i < P.length; i++) {
    const p = P[i];
    const seen = faces.filter((f) => f.on && side(f, p) > 1e-9);
    if (!seen.length) continue;
    const edges = new Set<number>();
    const key = (u: number, v: number) => u * 65536 + v;
    for (const f of seen) {
      f.on = false;
      edges.add(key(f.a, f.b)).add(key(f.b, f.c)).add(key(f.c, f.a));
    }
    // the horizon: edges of the faces seen whose other face is not seen; each closes a new face with the point
    for (const f of seen)
      for (const [u, v] of [
        [f.a, f.b],
        [f.b, f.c],
        [f.c, f.a],
      ])
        if (!edges.has(key(v, u))) faces.push(make(u, v, i));
    if (faces.length > 8 * P.length) faces = faces.filter((f) => f.on);
    if (i % 32 === 0) yield;
  }
  return faces.filter((f) => f.on).map((f) => [f.a, f.b, f.c]);
}

interface Network {
  /** the points, then the motes */
  pos: Float32Array<ArrayBuffer>;
  /** per point: phase, kind (0 a point of the net, 1 a mote) */
  seed: Float32Array<ArrayBuffer>;
  points: number;
  motes: number;
  /** pairs of point indices */
  edges: Uint16Array<ArrayBuffer>;
  /** for each point, the lines that meet there */
  around: number[][];
}

function* network(points: number, motes: number, seed: number): Work<Network> {
  const r = seeded(seed);
  const P = yield* scatter(points, r, 7);
  const T = yield* triangles(P);
  const seen = new Set<number>();
  const E: [number, number][] = [];
  for (const [a, b, c] of T)
    for (const [i, j] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = i < j ? i * 65536 + j : j * 65536 + i;
      if (seen.has(k)) continue;
      seen.add(k);
      E.push(i < j ? [i, j] : [j, i]);
    }
  // thinned to a net: about a quarter of the lines go, mostly the longest, never leaving a point with fewer than three
  const deg = new Uint8Array(points);
  for (const [i, j] of E) {
    deg[i]++;
    deg[j]++;
  }
  const ranked = E.map((e) => ({ e, s: Math.sqrt(d2(P[e[0]], P[e[1]])) * (0.5 + r()) })).sort((a, b) => b.s - a.s);
  let drop = Math.round(E.length * 0.26);
  const kept: [number, number][] = [];
  for (const { e } of ranked) {
    if (drop > 0 && deg[e[0]] > 3 && deg[e[1]] > 3) {
      deg[e[0]]--;
      deg[e[1]]--;
      drop--;
      continue;
    }
    kept.push(e);
  }
  const pos = new Float32Array((points + motes) * 3);
  const sd = new Float32Array((points + motes) * 2);
  P.forEach((p, i) => {
    // a little depth to the shell
    const k = 1 + (r() - 0.5) * 0.04;
    pos.set([p[0] * k, p[1] * k, p[2] * k], i * 3);
    sd.set([r(), 0], i * 2);
  });
  for (let m = 0; m < motes; m++) {
    const p = onSphere(r);
    const k = 1.18 + r() * 0.5;
    pos.set([p[0] * k, p[1] * k, p[2] * k], (points + m) * 3);
    sd.set([r(), 1], (points + m) * 2);
  }
  const edges = new Uint16Array(kept.length * 2);
  const around: number[][] = Array.from({ length: points }, () => []);
  kept.forEach(([i, j], n) => {
    edges[n * 2] = i;
    edges[n * 2 + 1] = j;
    around[i].push(n);
    around[j].push(n);
  });
  return { pos, seed: sd, points, motes, edges, around };
}

/* --- drawing ---------------------------------------------------------------------------------------------- */

const COMMON = `#version 300 es
precision highp float;
uniform mat3 uRot;
uniform vec2 uRes;    // the canvas, device px
uniform vec2 uC;      // the globe's centre in it, device px (y down)
uniform float uR;     // its radius, device px
uniform float uCam;   // the eye's distance, in radii
uniform float uFocus; // the depth in focus (+1 is the nearest point of the sphere)
uniform float uBlur;  // device px of blur per unit of depth away from it
uniform vec3 uPtr;    // the pointer (device px) and how present it is (0..1)
uniform float uPtrR;  // the reach of its light, device px
uniform float uDpr;
uniform float uTime;
uniform float uGain;
vec4 project(vec3 p) {
  vec3 q = uRot * p;
  float s = uCam / (uCam - q.z);
  return vec4(uC + vec2(q.x, -q.y) * uR * s, q.z, s);
}
vec4 toClip(vec2 px) { return vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0); }
float lit(vec2 px, float z) {
  vec2 d = px - uPtr.xy;
  return uPtr.z * exp(-dot(d, d) / (2.0 * uPtrR * uPtrR)) * smoothstep(-0.2, 0.5, z);
}
`;

const FADE = `
uniform vec4 uV;      // the vertical fade: in from uV.x to uV.y, out from uV.z to uV.w (device px from the top)
uniform float uLeft;  // the fade in from the canvas's left edge (device px; 0 when it starts at the footer's edge)
float fade() {
  float y = uRes.y - gl_FragCoord.y;
  float v = smoothstep(uV.x, uV.y, y) * (1.0 - smoothstep(uV.z, uV.w, y));
  return v * (uLeft > 0.0 ? smoothstep(0.0, uLeft, gl_FragCoord.x) : 1.0);
}
`;

const NODE_VS =
  COMMON +
  `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPos;
layout(location = 2) in vec2 aSeed;   // phase, kind (0 a point of the net, 1 a mote)
layout(location = 3) in float aEnergy; // a signal's arrival, 1 → 0
out vec2 vL;
out float vRad;
out float vA;
out float vSharp;
out vec3 vCol;
void main() {
  vec4 P = project(aPos);
  float mote = aSeed.y;
  float b = abs(P.z - uFocus) * uBlur * (1.0 + 0.8 * mote);
  float core = (mix(1.3, 1.0, mote) + 1.1 * aEnergy) * uDpr * P.w;
  float rad = core + b;
  float sharp = 1.0 - clamp(b / (2.4 * uDpr), 0.0, 1.0);
  float ext = rad * (1.0 + 2.4 * sharp) + 1.5;
  gl_Position = toClip(P.xy + aCorner * ext);
  vL = aCorner * ext;
  vRad = rad;
  vSharp = sharp;
  float near = smoothstep(-1.0, 1.0, P.z);
  float tw = 0.8 + 0.2 * sin(uTime * (0.45 + 0.5 * fract(aSeed.x * 7.13)) + aSeed.x * 6.2832);
  float a = mix(0.16, 0.9, near * near) * tw;
  a *= 1.0 + 1.3 * lit(P.xy, P.z) * (1.0 - mote) + 2.4 * aEnergy;
  a *= pow(core / rad, 0.8); // the same light spread over a wider disc (less than all of it: the far side stays a soft field)
  a *= mix(1.0, 0.3, mote);
  vA = a * uGain;
  vCol = mix(vec3(0.34, 0.58, 1.0), vec3(0.72, 0.95, 0.98), near);
  vCol = mix(vCol, vec3(0.88, 1.0, 0.97), clamp(aEnergy, 0.0, 1.0));
}`;

const NODE_FS =
  COMMON +
  FADE +
  `
in vec2 vL;
in float vRad;
in float vA;
in float vSharp;
in vec3 vCol;
out vec4 o;
void main() {
  float d = length(vL);
  float disc = 1.0 - smoothstep(vRad - 0.8, vRad + 0.8, d);
  float rim = (1.0 - vSharp) * 0.45 * smoothstep(0.5 * vRad, vRad, d) * disc; // the brighter edge of a bokeh disc
  float r2 = vRad * 1.2;
  float glow = vSharp * 0.26 * exp(-(d * d) / (2.0 * r2 * r2));
  float a = clamp(vA * (disc * (0.8 + rim) + glow) * fade(), 0.0, 1.0);
  o = vec4(vCol * a, a);
}`;

const LINE_VS =
  COMMON +
  `
layout(location = 0) in vec2 aCorner;  // along (0, 1), across (-1, 1)
layout(location = 1) in vec3 aA;
layout(location = 2) in vec3 aB;
layout(location = 3) in vec3 aSig;     // signals only: head, tail length, strength
uniform float uSignal;
uniform float uW;                       // half the width of a sharp line, device px
out float vX;
out float vHalf;
out float vSoft;
out float vA;
out float vT;
out vec3 vSig;
out vec3 vCol;
void main() {
  vec4 A = project(aA);
  vec4 B = project(aB);
  vec2 d = B.xy - A.xy;
  float L = max(length(d), 1e-4);
  vec2 n = vec2(-d.y, d.x) / L;
  float t = aCorner.x;
  vec4 P = mix(A, B, t);
  float b = abs(P.z - uFocus) * uBlur;
  float half_ = uW * mix(1.0, 1.5, uSignal) + 0.5 * b;
  float ext = half_ * (1.0 + 2.0 * uSignal) + 1.2;
  gl_Position = toClip(P.xy + n * aCorner.y * ext);
  vX = aCorner.y * ext;
  vHalf = half_;
  vSoft = clamp(b / (2.5 * uDpr), 0.0, 1.0);
  vT = t;
  vSig = aSig;
  float near = smoothstep(-1.0, 1.0, P.z);
  float a = mix(0.07, 0.34, near * near) * pow(uW / half_, 0.65);
  a *= 1.0 + 1.1 * lit(P.xy, P.z);
  vA = a * uGain;
  vCol = mix(vec3(0.28, 0.5, 0.95), vec3(0.55, 0.86, 0.96), near);
}`;

const LINE_FS =
  COMMON +
  FADE +
  `
uniform float uSignal;
in float vX;
in float vHalf;
in float vSoft;
in float vA;
in float vT;
in vec3 vSig;
in vec3 vCol;
out vec4 o;
void main() {
  float x = abs(vX);
  float hard = 1.0 - smoothstep(vHalf - 0.6, vHalf + 0.6, x);
  float s = 0.6 * vHalf;
  float soft = exp(-(x * x) / (2.0 * s * s));
  float cov = mix(hard, soft, vSoft);
  float a = vA * cov;
  vec3 col = vCol;
  if (uSignal > 0.5) {
    // a short light running along the line: brightest at its head, its tail dying away behind it
    float g = smoothstep(vSig.x - vSig.y, vSig.x, vT) * (1.0 - smoothstep(vSig.x, vSig.x + 0.02, vT));
    float w = 2.2 * vHalf;
    float halo = 0.45 * exp(-(x * x) / (2.0 * w * w));
    a = vA * (cov + halo) * g * g * vSig.z * 4.2;
    col = vec3(0.8, 1.0, 0.96);
  }
  a = clamp(a * fade(), 0.0, 1.0);
  o = vec4(col * a, a);
}`;

export interface Globe {
  destroy(): void;
}

interface Signal {
  edge: number;
  from: number;
  to: number;
  /** 0 → 1 along the current line */
  t: number;
  /** seconds this line takes */
  dur: number;
  hops: number;
  age: number;
  prev: number;
  prevFrom: number;
}

/** where the globe stands and how large it is, from the CSS of its box (.ft-world) */
function placement(box: HTMLElement) {
  const cs = getComputedStyle(box);
  const num = (k: string, d: number) => {
    const v = parseFloat(cs.getPropertyValue(k));
    return Number.isFinite(v) ? v : d;
  };
  const fade = cs
    .getPropertyValue('--globe-fade')
    .trim()
    .split(/\s+/)
    .map(Number)
    .filter(Number.isFinite);
  return {
    x: num('--globe-x', 0.78),
    y: num('--globe-y', 0.42),
    rh: num('--globe-rh', 0.56),
    rw: num('--globe-rw', 0.33),
    fade: fade.length === 4 ? fade : [0, 0.2, 0.7, 0.95],
    light: num('--globe-light', 1),
  };
}

export function createGlobe(box: HTMLElement, footer: HTMLElement, scope: Scope, opts: { reduce: boolean; finePointer: boolean }): Globe | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'ft-globe';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  /* the programs, compiled while the network is built (with KHR_parallel_shader_compile, never waited on) */
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const shaders: WebGLShader[] = [];
  const link = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
      shaders.push(sh);
    }
    gl.linkProgram(p);
    return p;
  };
  const nodeProg = link(NODE_VS, NODE_FS);
  const lineProg = link(LINE_VS, LINE_FS);
  const compiled = () => !parallel || [nodeProg, lineProg].every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR));
  const linked = () => {
    if ([nodeProg, lineProg].every((p) => gl.getProgramParameter(p, gl.LINK_STATUS))) return true;
    console.warn('globe:', ...shaders.map((sh) => gl.getShaderInfoLog(sh)).filter(Boolean), gl.getProgramInfoLog(nodeProg), gl.getProgramInfoLog(lineProg));
    return false;
  };

  let alive = true;
  let timer = 0;
  let stop: (() => void) | null = null;

  /** with the network built and the programs linked: the buffers, the place, the loop; returns how to stop it */
  const start = (net: Network) => {
    const N = net.points + net.motes;
    const E = net.edges.length / 2;
    const energy = new Float32Array(N);

    const buffer = (data: BufferSource, usage: number = gl.STATIC_DRAW) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return b;
    };
    const attrib = (loc: number, buf: WebGLBuffer, size: number, stride = 0, offset = 0, divisor = 1) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(loc, divisor);
    };

    // the points
    const nodeVao = gl.createVertexArray()!;
    gl.bindVertexArray(nodeVao);
    attrib(0, buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), 2, 0, 0, 0);
    attrib(1, buffer(net.pos), 3);
    attrib(2, buffer(net.seed), 2);
    const energyBuf = buffer(energy, gl.DYNAMIC_DRAW);
    attrib(3, energyBuf, 1);

    // the lines: each as its two ends
    const ends = new Float32Array(E * 6);
    for (let e = 0; e < E; e++) {
      const i = net.edges[e * 2];
      const j = net.edges[e * 2 + 1];
      ends.set(net.pos.subarray(i * 3, i * 3 + 3), e * 6);
      ends.set(net.pos.subarray(j * 3, j * 3 + 3), e * 6 + 3);
    }
    const lineCorners = buffer(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]));
    const lineVao = gl.createVertexArray()!;
    gl.bindVertexArray(lineVao);
    attrib(0, lineCorners, 2, 0, 0, 0);
    const endsBuf = buffer(ends);
    attrib(1, endsBuf, 3, 24, 0);
    attrib(2, endsBuf, 3, 24, 12);

    // the signals: ends, head, tail, strength (two per signal: the line it is on and the one it has just left)
    const MAX = 8;
    const sig = new Float32Array(MAX * 2 * 9);
    const sigBuf = buffer(sig, gl.DYNAMIC_DRAW);
    const sigVao = gl.createVertexArray()!;
    gl.bindVertexArray(sigVao);
    attrib(0, lineCorners, 2, 0, 0, 0);
    attrib(1, sigBuf, 3, 36, 0);
    attrib(2, sigBuf, 3, 36, 12);
    attrib(3, sigBuf, 3, 36, 24);
    gl.bindVertexArray(null);

    const uniforms = (p: WebGLProgram) => {
      const u: Record<string, WebGLUniformLocation | null> = {};
      for (const k of ['uRot', 'uRes', 'uC', 'uR', 'uCam', 'uFocus', 'uBlur', 'uPtr', 'uPtrR', 'uDpr', 'uTime', 'uGain', 'uV', 'uLeft', 'uSignal', 'uW'])
        u[k] = gl.getUniformLocation(p, k);
      return u;
    };
    const uNode = uniforms(nodeProg);
    const uLine = uniforms(lineProg);

    box.append(canvas);

    /* place ----------------------------------------------------------------------------------------------------- */
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let R = 1;
    let x0 = 0;
    let V = [0, 0, 0, 0];
    let leftFade = 0;
    let light = 1;
    const layout = () => {
      const W = footer.clientWidth;
      const H = footer.clientHeight;
      if (!W || !H) return;
      const pl = placement(box);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      R = Math.min(H * pl.rh, W * pl.rw);
      cx = W * pl.x;
      cy = H * pl.y;
      // the canvas covers the globe's box (and its motes) from the footer's top to where the globe has faded out, up
      // to the footer's right edge: a whole number of device px
      x0 = Math.max(0, Math.floor(cx - R * 1.45));
      const w = Math.round((W - x0) * dpr);
      const h = Math.round(Math.min(H, Math.ceil(pl.fade[3] * H) + 2) * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      canvas.style.left = `${x0}px`;
      canvas.style.width = `${w / dpr}px`;
      canvas.style.height = `${h / dpr}px`;
      V = pl.fade.map((f) => f * H * dpr);
      light = pl.light;
      leftFade = x0 > 0 ? Math.min(160, R * 0.4) * dpr : 0;
      gl.viewport(0, 0, w, h);
    };

    /* motion ----------------------------------------------------------------------------------------------------- */
    const TILT = 0.42; // the axis leans toward the eye…
    const LEAN = -0.36; // …and to the side
    const SPIN = TAU / 130; // one turn in a little over two minutes
    let spin = 1.9;
    let yaw = 0;
    let pitch = 0;
    let time = 0;
    let gain = opts.reduce ? 1 : 0; // the world fades up the first time it is seen
    const ptr = { x: 0, y: 0, has: false, on: 0, px: 0, py: 0 };
    const rot = new Float32Array(9);
    const rotate = () => {
      const a = spin + yaw;
      const b = TILT + pitch;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cb = Math.cos(b);
      const sb = Math.sin(b);
      const cg = Math.cos(LEAN);
      const sg = Math.sin(LEAN);
      // M = Rz(lean) · Rx(tilt) · Ry(spin), as rows
      const m00 = cg * ca - sg * sb * sa;
      const m01 = -sg * cb;
      const m02 = cg * sa + sg * sb * ca;
      const m10 = sg * ca + cg * sb * sa;
      const m11 = cg * cb;
      const m12 = sg * sa - cg * sb * ca;
      const m20 = -cb * sa;
      const m21 = sb;
      const m22 = cb * ca;
      // column-major for GLSL
      rot.set([m00, m10, m20, m01, m11, m21, m02, m12, m22]);
    };
    /** camera-space depth of a point of the net (+1 nearest) */
    const depth = (i: number) => rot[2] * net.pos[i * 3] + rot[5] * net.pos[i * 3 + 1] + rot[8] * net.pos[i * 3 + 2];
    /** its place on the canvas (device px) */
    const screen = (i: number) => {
      const x = net.pos[i * 3];
      const y = net.pos[i * 3 + 1];
      const z = net.pos[i * 3 + 2];
      const qx = rot[0] * x + rot[3] * y + rot[6] * z;
      const qy = rot[1] * x + rot[4] * y + rot[7] * z;
      const qz = rot[2] * x + rot[5] * y + rot[8] * z;
      const s = CAM / (CAM - qz);
      return [((cx - x0) + qx * R * s) * dpr, (cy - qy * R * s) * dpr];
    };
    const CAM = 3.6;

    /* signals ---------------------------------------------------------------------------------------------------- */
    const signals: Signal[] = [];
    let nextSignal = 0.6;
    const rnd = seeded(7);
    const lengthOf = (e: number) => {
      const i = net.edges[e * 2];
      const j = net.edges[e * 2 + 1];
      return Math.sqrt(d2([net.pos[i * 3], net.pos[i * 3 + 1], net.pos[i * 3 + 2]], [net.pos[j * 3], net.pos[j * 3 + 1], net.pos[j * 3 + 2]]));
    };
    const other = (e: number, i: number) => (net.edges[e * 2] === i ? net.edges[e * 2 + 1] : net.edges[e * 2]);
    /** a line onward from a point: not the one it came by, toward the near side when it can */
    const onward = (i: number, from: number) => {
      const ways = net.around[i].filter((e) => other(e, i) !== from);
      if (!ways.length) return -1;
      const front = ways.filter((e) => depth(other(e, i)) > 0.1);
      const pool = front.length ? front : ways;
      return pool[Math.floor(rnd() * pool.length)];
    };
    const SPEED = 0.2; // radii a second
    const spawn = () => {
      // from a point on the near side; with the pointer over the globe, often from near the pointer
      let start = -1;
      let best = Infinity;
      const nearPtr = ptr.on > 0.5 && rnd() < 0.6;
      for (let k = 0; k < 40; k++) {
        const i = Math.floor(rnd() * net.points);
        if (depth(i) < 0.35) continue;
        if (!nearPtr) {
          start = i;
          break;
        }
        const [sx, sy] = screen(i);
        const d = (sx - ptr.px) ** 2 + (sy - ptr.py) ** 2;
        if (d < best) {
          best = d;
          start = i;
        }
      }
      if (start < 0) return;
      const edge = onward(start, -1);
      if (edge < 0) return;
      energy[start] = Math.max(energy[start], 0.7);
      signals.push({ edge, from: start, to: other(edge, start), t: 0, dur: lengthOf(edge) / SPEED, hops: 2 + Math.floor(rnd() * 4), age: 0, prev: -1, prevFrom: -1 });
    };
    const stepSignals = (dt: number) => {
      nextSignal -= dt;
      if (nextSignal <= 0 && signals.length < MAX) {
        spawn();
        nextSignal = 0.45 + rnd() * 0.9;
      }
      for (let k = signals.length - 1; k >= 0; k--) {
        const s = signals[k];
        s.age += dt;
        s.t += dt / s.dur;
        if (s.t < 1) continue;
        energy[s.to] = 1;
        if (s.hops <= 0) {
          signals.splice(k, 1);
          continue;
        }
        const next = onward(s.to, s.from);
        if (next < 0) {
          signals.splice(k, 1);
          continue;
        }
        const over = (s.t - 1) * s.dur;
        s.prev = s.edge;
        s.prevFrom = s.from;
        s.from = s.to;
        s.to = other(next, s.from);
        s.edge = next;
        s.dur = lengthOf(next) / SPEED;
        s.t = over / s.dur;
        s.hops--;
      }
    };
    const writeSignals = () => {
      let n = 0;
      const put = (from: number, to: number, head: number, strength: number) => {
        const o = n * 9;
        sig.set(net.pos.subarray(from * 3, from * 3 + 3), o);
        sig.set(net.pos.subarray(to * 3, to * 3 + 3), o + 3);
        sig[o + 6] = head;
        sig[o + 7] = 0.7;
        sig[o + 8] = strength;
        n++;
      };
      for (const s of signals) {
        const strength = Math.min(1, s.age / 0.35) * (s.hops === 0 ? 1 - 0.5 * s.t : 1);
        put(s.from, s.to, s.t, strength);
        if (s.prev >= 0 && s.t < 0.75) put(s.prevFrom, s.from, 1 + s.t, strength);
      }
      return n;
    };

    /* draw ------------------------------------------------------------------------------------------------------- */
    const set = (u: Record<string, WebGLUniformLocation | null>) => {
      gl.uniformMatrix3fv(u.uRot, false, rot);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform2f(u.uC, (cx - x0) * dpr, cy * dpr);
      gl.uniform1f(u.uR, R * dpr);
      gl.uniform1f(u.uCam, CAM);
      gl.uniform1f(u.uFocus, 0.94);
      gl.uniform1f(u.uBlur, 7.5 * dpr);
      gl.uniform3f(u.uPtr, ptr.px, ptr.py, ptr.on);
      gl.uniform1f(u.uPtrR, Math.max(120, R * 0.32) * dpr);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uGain, gain * light);
      gl.uniform4f(u.uV, V[0], V[1], V[2], V[3]);
      gl.uniform1f(u.uLeft, leftFade);
    };
    const draw = () => {
      if (!canvas.width) return;
      rotate();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE); // light adds up, as in the photograph
      gl.useProgram(lineProg);
      set(uLine);
      gl.uniform1f(uLine.uW, 0.5 * dpr);
      gl.uniform1f(uLine.uSignal, 0);
      gl.bindVertexArray(lineVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, E);
      const n = opts.reduce ? 0 : writeSignals();
      if (n) {
        gl.bindBuffer(gl.ARRAY_BUFFER, sigBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sig, 0, n * 9);
        gl.uniform1f(uLine.uSignal, 1);
        gl.bindVertexArray(sigVao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      }
      gl.useProgram(nodeProg);
      set(uNode);
      gl.bindBuffer(gl.ARRAY_BUFFER, energyBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, energy);
      gl.bindVertexArray(nodeVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      gl.bindVertexArray(null);
    };

    /* run -------------------------------------------------------------------------------------------------------- */
    let raf = 0;
    let last = 0;
    let seen = false;
    const step = (dt: number) => {
      time += dt;
      spin += dt * SPIN;
      gain = Math.min(1, gain + dt / 1.8);
      // the pointer: where it is on the canvas, and whether it is over the footer
      const fr = footer.getBoundingClientRect();
      const inside = ptr.has && ptr.x >= fr.left && ptr.x <= fr.right && ptr.y >= fr.top && ptr.y <= fr.bottom;
      const k = 1 - Math.exp(-dt * 2.2);
      ptr.on += ((inside ? 1 : 0) - ptr.on) * k;
      if (inside) {
        ptr.px = (ptr.x - fr.left - x0) * dpr;
        ptr.py = (ptr.y - fr.top) * dpr;
      }
      // the globe leans toward it a little: its face turns to the pointer
      const tx = inside ? Math.max(-1.4, Math.min(1.4, (ptr.x - fr.left - cx) / R)) : 0;
      const ty = inside ? Math.max(-1, Math.min(1, (ptr.y - fr.top - cy) / R)) : 0;
      const kk = 1 - Math.exp(-dt * 1.6);
      yaw += (tx * 0.2 - yaw) * kk;
      pitch += (ty * 0.12 - pitch) * kk;
      const fall = Math.exp(-dt / 0.8);
      for (let i = 0; i < net.points; i++) energy[i] *= fall;
      stepSignals(dt);
    };
    const frame = (now: number) => {
      raf = 0;
      if (!alive || !running) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };
    let running = false;
    const run = (on: boolean) => {
      if (opts.reduce) {
        if (on && !seen) {
          seen = true;
          draw();
        }
        return;
      }
      running = on;
      if (on && !raf) {
        seen = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    layout();
    rotate();
    const ro = new ResizeObserver(() => {
      layout();
      if (opts.reduce || !running) draw();
    });
    ro.observe(footer);
    const io = new IntersectionObserver((entries) => run(entries.some((e) => e.isIntersecting)), { rootMargin: '80px 0px' });
    io.observe(footer);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.has = true;
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) ptr.has = false;
    };
    if (!opts.reduce && opts.finePointer) {
      scope.on(window, 'pointermove', onMove as (e: Event) => void, { passive: true });
      scope.on(document, 'mouseout', onOut as (e: Event) => void);
    }
    // a page transition copies the page now: the canvas must hold a frame when it is read
    scope.on(document, 'interlude:snapshot', () => {
      if (seen) draw();
    });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      alive = false;
      canvas.style.visibility = 'hidden';
    });

    return () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  };

  /* the world, built in slices of a few ms (denser on wide screens), then set up and started */
  const wide = footer.clientWidth >= 1080;
  const work = network(wide ? 560 : 360, wide ? 34 : 18, 20261123);
  let built: Network | null = null;
  const slice = () => {
    timer = 0;
    if (!alive) return;
    const t0 = performance.now();
    while (!built && performance.now() - t0 < 4) {
      const r = work.next();
      if (r.done) built = r.value;
    }
    if (!built || !compiled()) {
      timer = window.setTimeout(slice, built ? 24 : 0);
      return;
    }
    if (linked()) stop = start(built);
  };
  timer = window.setTimeout(slice, 0);

  return {
    destroy() {
      alive = false;
      if (timer) clearTimeout(timer);
      stop?.();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
