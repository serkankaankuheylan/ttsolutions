/**
 * Resolve a picture out of the dot matrix (TASARIM.md §4.2: “nesne nokta matrisinden çözülür”): the same light as the
 * cards of “Built for execution” (scene/stage.ts, FS_DOTS) and the page transition (transitions/seam.ts). A thin
 * line at the logo's cut runs across the picture; behind it the picture's own dots grow out of nothing until they
 * merge. Drawn by a small WebGL2 canvas laid over the <img> only while it plays; then the <img> (which stays in the
 * page, and is what shows without script) takes over and the canvas goes, its context given back.
 * Without WebGL2 the picture simply fades in.
 */
import { gsap } from 'gsap';
import { FRONT_ANGLE } from '../scene/transitions';

const VS = `#version 300 es
in vec2 p;
out vec2 vUv;
void main() { vUv = vec2(p.x, 1.0 - p.y); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImg;
uniform vec2 uRes;
uniform vec2 uN;
uniform float uP;
uniform float uBand;
uniform float uPitch;
uniform float uDpr;
out vec4 o;
const vec3 LIGHT = vec3(0.50, 0.95, 0.91);
void main() {
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec4 b = texture(uImg, vUv);
  float ext = abs(uN.x) * uRes.x + abs(uN.y) * uRes.y;
  vec2 c0 = 0.5 * uRes;
  // from the first corner until the band behind it has passed the last one: the picture ends whole
  float lead = mix(0.0, 1.0 + uBand, uP);
  vec2 g = fc / uPitch + 0.5;
  float row = floor(g.y);
  float s = 0.5 * mod(row, 2.0);
  float gx = g.x - s;
  float n = floor(gx);
  vec2 cell = vec2(gx - n, g.y - row) - 0.5;
  vec2 centre = vec2(n + s, row) * uPitch;
  float tc = dot(centre - c0, uN) / ext + 0.5;
  float k = clamp((lead - tc) / uBand, 0.0, 1.0);
  float e = k * k * (3.0 - 2.0 * k);
  float r = e * 0.78;
  float aa = 0.9 / uPitch;
  float covered = k >= 1.0 ? 1.0 : (1.0 - smoothstep(r - aa, r + aa, length(cell))) * step(0.0001, k);
  float t = dot(fc - c0, uN) / ext + 0.5;
  float d = (t - lead) * ext / uDpr;
  float line = smoothstep(-0.9, 0.0, d) * (1.0 - smoothstep(1.1, 2.1, d));
  float glow = exp(-pow(d / 9.0, 2.0)) * 0.16 * step(0.0, d);
  float live = smoothstep(0.0, 0.06, uP) * (1.0 - smoothstep(0.94, 1.0, uP));
  // the picture stands in open space: the line dies away before the canvas's edges
  vec2 uv = fc / uRes;
  float open = smoothstep(0.0, 0.08, uv.x) * smoothstep(0.0, 0.08, 1.0 - uv.x) * smoothstep(0.0, 0.1, uv.y) * smoothstep(0.0, 0.1, 1.0 - uv.y);
  float light = clamp((line * 0.92 + glow) * live * open, 0.0, 1.0);
  vec4 c = b * covered;
  o = vec4(LIGHT * light, light) + c * (1.0 - light);
}`;

export interface Resolve {
  /** play it once; resolves when the <img> has taken over */
  play(duration?: number): gsap.core.Tween | null;
  destroy(): void;
}

/** the picture is held (hidden) until `play`; null without WebGL2 (the caller just shows the picture) */
export function createResolve(img: HTMLImageElement, host: HTMLElement): Resolve | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'resolve-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(pr, 0, 'p');
  gl.linkProgram(pr);
  const u = (n: string) => gl.getUniformLocation(pr, n);
  const U = { res: u('uRes'), n: u('uN'), p: u('uP'), band: u('uBand'), pitch: u('uPitch'), dpr: u('uDpr'), img: u('uImg') };
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const tex = gl.createTexture();
  let texReady = false;
  let tween: gsap.core.Tween | null = null;
  let dead = false;

  img.classList.add('is-held');
  host.appendChild(canvas);

  const fit = () => {
    const r = img.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return dpr;
  };
  const upload = () => {
    if (texReady || !img.complete || !img.naturalWidth) return texReady;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texReady = true;
    return true;
  };
  const draw = (p: number) => {
    const dpr = fit();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!upload()) return;
    gl.useProgram(pr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(U.img, 0);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.n, Math.cos(FRONT_ANGLE), Math.sin(FRONT_ANGLE));
    gl.uniform1f(U.p, p);
    gl.uniform1f(U.band, 0.18);
    gl.uniform1f(U.pitch, 5.5 * dpr);
    gl.uniform1f(U.dpr, dpr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  draw(0);

  const destroy = () => {
    if (dead) return;
    dead = true;
    tween?.kill();
    img.classList.remove('is-held');
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  return {
    play(duration = 1.25) {
      if (dead) return null;
      const st = { p: 0 };
      // the decoded picture first, so the first frame of the light is not spent decoding it
      const go = () => {
        if (dead) return;
        tween = gsap.to(st, {
          p: 1,
          duration,
          ease: 'none',
          onUpdate: () => draw(st.p),
          onComplete: () => {
            // the <img> takes over, the canvas goes over a few frames (the browser's scaling and ours differ by a hair)
            img.classList.remove('is-held');
            tween = gsap.to(canvas, { opacity: 0, duration: 0.3, ease: 'power1.out', onComplete: destroy });
          },
        });
      };
      if (img.complete && img.naturalWidth) go();
      else {
        // not there yet (a slow network, or the visitor jumped straight here): the picture is shown as soon as it
        // comes, without the light, rather than late
        const late = window.setTimeout(() => destroy(), 900);
        img.decode().then(
          () => {
            window.clearTimeout(late);
            go();
          },
          () => destroy(),
        );
      }
      return tween;
    },
    destroy,
  };
}
