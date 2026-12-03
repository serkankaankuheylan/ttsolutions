/**
 * The sphere's drop into “Built for execution” (owner, 22 Nov 2026: the steel sphere falls in from the header as
 * the section is entered, “gerçek bir fizik motoru varmış gibi … ağır bir demirin yüzeye çarptığında yapacağı
 * his”, bounces very slightly, the way dense metal does, and stays; “siteyi bir milim bile kastırmasın”).
 *
 * How it is made to cost nothing and never stutter:
 *  - The motion is not eased, it is computed: a body under constant gravity, already moving when it comes into
 *    view, striking a stiff slab and rebounding with a fifth of its speed, again, and at rest. That trajectory is
 *    sampled once (when the drop starts) into the keyframes of ONE Web Animation on `transform`. The browser's
 *    compositor plays it on its own thread: no script runs per frame for the sphere, and a busy main thread
 *    (this is the very moment the page stops scrolling) cannot make it skip.
 *  - The falling sphere is a stand-in: a small 2D canvas holding the pixels the WebGL stage itself draws for the
 *    sphere at rest (stage.grab), laid exactly over that place. When it has come to rest, the stage draws the
 *    sphere again and the stand-in is hidden in the same frame: the same pixels, nothing to see. Being an element
 *    of its own, it can also come from above the picture's frame, out from under the header.
 *  - What belongs to the platform stays in the stage and follows the same trajectory by its clock: the shadow,
 *    wide and faint while the sphere is high and gathering under it as it comes down; one ring of light running
 *    out over the glass from the point of impact (the site's “tık”: a lock confirmed by light); and the platform
 *    itself, which gives a few px under the blow and comes back like a heavy slab on a damped mount (a second Web
 *    Animation, on the stage's canvas). These need a redraw per frame for about a second: three draw calls.
 *
 * No physics library: one body, one axis, closed-form arcs. Nothing is squashed or stretched; steel does not.
 */
import type { MotionScene } from './scenes';
import type { Stage } from './stage';
import { KIT } from './kit';

export interface Drop {
  /** make the stand-in (again, after the picture has changed size); cheap to call when it is up to date */
  prepare(): boolean;
  /** let it fall. `done` runs in the frame the stage has the sphere again. False: it could not (nothing is shown) */
  play(done: () => void): boolean;
  /** end it now: the sphere stands */
  finish(): void;
  active(): boolean;
  destroy(): void;
}

export interface DropOptions {
  stage: Stage;
  /** the scene whose single piece is the sphere at rest */
  scene: MotionScene;
  /** a positioned element around the picture that is not clipped: the stand-in is placed in it */
  host: HTMLElement;
  /** narrow screens: the sphere comes in at the picture's own upper edge (the title stands above it) */
  clip: boolean;
  /** the lower edge of what the sphere comes out from under (the header), in viewport px */
  ceiling: () => number;
}

/* the body ------------------------------------------------------------------------------------------- */
/** gravity, in sphere diameters per s²: the fall of a body about a metre across (the larger a thing, the slower it
 *  seems to fall; this is what makes it read as heavy rather than as a marble) */
const G = 9.2;
/** it has already fallen this many diameters when it comes into view */
const SEEN = 0.55;
/** the share of its speed it keeps at each impact: dense steel on a stiff, damped slab */
const BOUNCE = [0.2, 0.18, 0.16];
/** px: a rebound lower than this is not seen; it is at rest */
const REST = 0.4;
/* the platform under the blow ------------------------------------------------------------------------- */
const GIVE = 0.0026; // px it gives per px/s of the blow …
const GIVE_MAX = 4; // … at most
const MOUNT_HZ = 10; // the mount's own frequency
const MOUNT_DAMP = 0.42; // and its damping: one small return over its rest, then still
/** s the ring of light takes to run out */
export const RING = 0.62;

export interface Path {
  /** the first impact, the end of the last rebound */
  t1: number;
  end: number;
  hits: { t: number; v: number }[];
  /** px above its place at a time */
  lift(t: number): number;
  /** the times at which the trajectory is sampled: finely, and exactly at every impact */
  times: number[];
}

export function path(height: number, d: number): Path {
  const g = G * d;
  const v0 = Math.sqrt(2 * g * SEEN * d);
  const t1 = (Math.sqrt(v0 * v0 + 2 * g * height) - v0) / g;
  const arcs: { t: number; dur: number; v: number }[] = [];
  const hits = [{ t: t1, v: v0 + g * t1 }];
  let t = t1;
  let v = hits[0].v;
  for (let i = 0; i < 6; i++) {
    const up = v * (BOUNCE[i] ?? BOUNCE[BOUNCE.length - 1]);
    if ((up * up) / (2 * g) < REST) break;
    const dur = (2 * up) / g;
    arcs.push({ t, dur, v: up });
    t += dur;
    v = up;
    hits.push({ t, v });
  }
  const lift = (time: number) => {
    if (time <= 0) return height;
    if (time < t1) return height - v0 * time - 0.5 * g * time * time;
    for (const a of arcs) {
      if (time < a.t + a.dur) {
        const u = time - a.t;
        return a.v * u - 0.5 * g * u * u;
      }
    }
    return 0;
  };
  const times: number[] = [];
  const span = (a: number, b: number) => {
    const n = Math.max(4, Math.ceil((b - a) * 120));
    for (let j = times.length ? 1 : 0; j <= n; j++) times.push(a + ((b - a) * j) / n);
  };
  span(0, t1);
  arcs.forEach((a) => span(a.t, a.t + a.dur));
  return { t1, end: t, hits, lift, times };
}

/** how far down the platform is at a time: every blow sets a damped mount swinging */
export function give(p: Path, time: number) {
  const w = 2 * Math.PI * MOUNT_HZ;
  const wd = w * Math.sqrt(1 - MOUNT_DAMP * MOUNT_DAMP);
  const peak = Math.exp((-MOUNT_DAMP * w * Math.atan2(wd, MOUNT_DAMP * w)) / wd) * (wd / w);
  let y = 0;
  for (const h of p.hits) {
    const u = time - h.t;
    if (u <= 0) continue;
    y += (Math.min(GIVE_MAX, h.v * GIVE) * Math.exp(-MOUNT_DAMP * w * u) * Math.sin(wd * u)) / peak;
  }
  return y;
}

export function createDrop(o: DropOptions): Drop {
  const { stage, scene, host } = o;
  const canvas = stage.canvas;
  const layer = document.createElement('div');
  layer.className = 'scene-drop' + (o.clip ? ' is-clipped' : '');
  layer.setAttribute('aria-hidden', 'true');
  const ball = document.createElement('canvas');
  ball.className = 'scene-ball';
  layer.appendChild(ball);
  host.appendChild(layer);
  const ctx = ball.getContext('2d');

  let grabbed: { x: number; y: number; w: number; h: number; from: number; high: number } | null = null;
  let run: { fall: Animation; mount: Animation; raf: number; p: Path; done: () => void; stageScale: number; landed: boolean; t0: number } | null = null;

  const prepare = () => {
    if (!ctx) return false;
    if (grabbed && grabbed.from === canvas.width && grabbed.high === canvas.height) return true;
    const g = stage.grab(scene);
    if (!g) return false;
    ball.width = g.pixels.width;
    ball.height = g.pixels.height;
    ctx.putImageData(g.pixels, 0, 0);
    grabbed = { x: g.x, y: g.y, w: g.pixels.width, h: g.pixels.height, from: canvas.width, high: canvas.height };
    return true;
  };

  /** over: the stand-in goes and the stage takes the sphere (cut: before its time, so the platform is put back too) */
  const end = (cut = false) => {
    if (!run) return;
    const r = run;
    run = null;
    cancelAnimationFrame(r.raf);
    r.fall.cancel();
    if (cut) r.mount.cancel(); // otherwise the mount swings out its last tenth of a px by itself
    ball.style.display = 'none';
    r.done();
  };

  const frame = () => {
    const r = run;
    if (!r) return;
    // the animations' own clock (a finished animation's time stands still; the timeline's goes on for the ring)
    const t = Math.max(0, (Number(document.timeline.currentTime) - r.t0) / 1000);
    const p = r.p;
    const pulse = t >= p.t1 ? (t - p.t1) / RING : -1;
    if (!r.landed && t >= p.end) {
      // at rest: the stage draws the sphere again and the stand-in goes, in this same frame
      r.landed = true;
      ball.style.display = 'none';
    }
    stage.ground(scene, r.landed ? 0 : p.lift(t) * r.stageScale, pulse, r.landed);
    if (r.landed && (pulse < 0 || pulse >= 1)) return end();
    r.raf = requestAnimationFrame(frame);
  };

  return {
    prepare,
    play(done) {
      if (run || !prepare() || !grabbed) return false;
      const cr = canvas.getBoundingClientRect();
      if (cr.width < 2) return false;
      const hr = host.getBoundingClientRect();
      // the stand-in's layer lies exactly over the stage's canvas, and the stand-in over the sphere's own px: one of
      // the canvas's px is exactly this much CSS px on the screen (stage.box: the canvas is made to the device's px
      // grid), so each px of the stand-in falls on the very device px the stage draws it on
      const { sx, sy } = stage.box();
      layer.style.left = cr.left - hr.left - host.clientLeft + 'px';
      layer.style.top = cr.top - hr.top - host.clientTop + 'px';
      layer.style.width = cr.width + 'px';
      layer.style.height = cr.height + 'px';
      const g = grabbed;
      ball.style.left = g.x * sx + 'px';
      ball.style.top = g.y * sy + 'px';
      ball.style.width = g.w * sx + 'px';
      ball.style.height = g.h * sy + 'px';
      const d = KIT.sphere.r * 2 * g.w * sx; // the sphere's own diameter (its picture has a margin)
      const foot = (g.y + g.h) * sy; // its lower edge, from the canvas's upper edge
      // how far it falls in view: from under the header, or (narrow) from the picture's upper edge
      let height = o.clip ? foot + 2 : cr.top + foot - o.ceiling() + 4;
      if (height < d * 0.5) height = foot + 2;
      const p = path(height, d);
      const total = p.end;
      // (offsets are clamped: a sum of fractions can come out a hair above 1, and the browser refuses the whole animation)
      const at = (t: number, whole: number) => Math.min(1, Math.max(0, t / whole));
      let fall: Animation | null = null;
      let mount: Animation | null = null;
      try {
        fall = ball.animate(
          p.times.map((t, j) => ({ offset: j === p.times.length - 1 ? 1 : at(t, total), transform: `translate3d(0,${(-p.lift(t)).toFixed(2)}px,0)` })),
          { duration: total * 1000, easing: 'linear', fill: 'both' },
        );
        // the platform under the blow (the stage's canvas carries the shadow and the ring with it)
        const settle = total + 0.34;
        const steps = Math.ceil((settle - p.t1) * 240);
        mount = canvas.animate(
          [
            { offset: 0, transform: 'translate3d(0,0,0)' },
            ...Array.from({ length: steps + 1 }, (_, j) => {
              const t = p.t1 + ((settle - p.t1) * j) / steps;
              return { offset: j === steps ? 1 : at(t, settle), transform: `translate3d(0,${(j === steps ? 0 : give(p, t)).toFixed(2)}px,0)` };
            }),
          ],
          { duration: settle * 1000, easing: 'linear' },
        );
      } catch {
        // it cannot be played here: the sphere simply stands
        fall?.cancel();
        mount?.cancel();
        return false;
      }
      const t0 = Number(document.timeline.currentTime ?? performance.now());
      mount.startTime = fall.startTime = t0;
      ball.style.display = 'block';
      // stage px per CSS px: the shadow is drawn in the stage's own units
      run = { fall, mount, raf: 0, p, done, stageScale: KIT.stageSize[0] / cr.width, landed: false, t0 };
      frame();
      return true;
    },
    finish: () => end(true),
    active: () => !!run,
    destroy() {
      if (run) {
        cancelAnimationFrame(run.raf);
        run.fall.cancel();
        run.mount.cancel();
        run = null;
      }
      layer.remove();
    },
  };
}
