/**
 * NOT IN USE since 19 Nov 2026: the owner moved “Built for execution” to one gesture = one step (stepper.ts).
 * Kept for a return to the free-scrolling model of the round before.
 *
 * Free scrolling with a soft detent, for a held, scroll-driven scene (“Built for execution”).
 *
 * Taken from the Mavi Protein production chain (site/src/scripts/detent.ts there), which the owner asked this
 * section to feel like. Nothing is intercepted: the page scrolls at the reader's own pace, with the browser's
 * (or Lenis') momentum, and no input is ever cancelled. The scene follows the scroll with a light smoothing, so
 * a wheel's steps become glides. Once the page is still, only the scene eases onto the nearest resting picture;
 * the page itself does not move, so the scene never rests half-way through a passage. When the reader scrolls
 * again, that small difference is worked off by the scroll itself, never against it: going on, the scene moves a
 * little slower than the finger; turning back, a little faster, until the two agree again.
 *
 * Where it differs from the reference:
 *  - The scene follows the scroll as a critically damped spring (FOLLOW) instead of a plain exponential
 *    smoothing: a wheel step starts from rest, speeds up and lands softly over about 0.3 s, instead of jumping
 *    off at full speed. A card here holds two passages in the scroll the reference gives one, so its motion is
 *    twice as dense per pixel; the spring keeps a single notch a glide, while a steady scroll still trails the
 *    page by only about 0.12 s.
 *  - The settle is a fixed ease-out (SETTLE) instead of an endless exponential approach, so the scene is
 *    certainly at rest about half a second after the input ends.
 *  - `read` is supplied by the caller: with Lenis it reads where Lenis is taking the page (its target), so the
 *    wheel reaches the scene exactly as native scrolling would, without Lenis' glide in between.
 *  - It can be destroyed (the section rebuilds when the screen changes mode).
 *
 * Cost: passive listeners only; a rAF loop runs while the page moves and for the short settle after.
 */
export interface DetentOptions {
  /** the scene position the current scroll maps to, in any linear unit */
  read: () => number;
  /** the resting position for a scene position, given the direction of the last movement (+1 / −1 / 0) */
  nearest: (pos: number, dir: number) => number;
  /** draw the scene at a position */
  apply: (pos: number) => void;
  /** a scroll jump bigger than this (anchor link, resize, restored scroll) is taken at once */
  jump: number;
  /** below this two positions count as the same */
  eps: number;
}
export interface Detent {
  /** re-read the scroll and run until the scene is at rest */
  kick(): void;
  /** forget any settle offset and draw the scroll position as it is */
  reset(): void;
  /** the position currently drawn */
  value(): number;
  /** where the scene is heading: the scroll position plus any settle offset */
  goal(): number;
  destroy(): void;
}

const FOLLOW = 16; // 1/s: stiffness of the spring the scene follows the scroll with (lag ≈ 2 / FOLLOW)
const SETTLE = 0.42; // s: the ease onto a resting picture once the page is still
const IDLE = 130; // ms of stillness, finger lifted, before settling
const GIVE = 0.6; // share of each scroll movement spent working off a settle offset

const easeOut = (k: number) => 1 - (1 - k) ** 3;

export function createDetent(o: DetentOptions): Detent {
  let raw = o.read();
  let offset = 0; // scene − scroll, left by a settle and worked off by scrolling
  let shown = raw; // what is drawn
  let vel = 0; // its speed, per second
  let dir = 0;
  let lastMove = -Infinity;
  let touching = false;
  let raf = 0;
  let last = 0;
  // the settle under way: from → to, started at t0
  let settling = false;
  let sFrom = 0;
  let sTo = 0;
  let sT0 = 0;

  const loop = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 1 / 60;
    last = now;

    const r = o.read();
    const d = r - raw;
    if (Math.abs(d) > o.eps) {
      if (Math.abs(d) > o.jump) {
        offset = 0;
        shown = r;
        vel = 0;
      } else if (offset) {
        // the reader is moving again: spend part of the movement on the offset, so the scene never
        // runs against the finger and catches up without a lurch
        const give = Math.abs(d) * GIVE;
        offset = Math.abs(offset) <= give ? 0 : offset - Math.sign(offset) * give;
      }
      dir = Math.sign(d);
      raw = r;
      lastMove = now;
      settling = false;
    }

    const still = !touching && now - lastMove > IDLE;
    if (still) {
      const goal = o.nearest(raw + offset, dir) - raw;
      if (!settling || Math.abs(goal - sTo) > o.eps) {
        settling = true;
        sFrom = offset;
        sTo = goal;
        sT0 = now;
      }
      const k = Math.min(1, (now - sT0) / (SETTLE * 1000));
      offset = k >= 1 ? sTo : sFrom + (sTo - sFrom) * easeOut(k);
    }

    const pos = raw + offset;
    // critically damped spring toward pos, solved exactly for the frame (stable at any frame time)
    const e = shown - pos;
    const decay = Math.exp(-FOLLOW * dt);
    const lead = (vel + FOLLOW * e) * dt;
    shown = pos + (e + lead) * decay;
    vel = (vel - FOLLOW * lead) * decay;
    if (Math.abs(pos - shown) < o.eps && Math.abs(vel) < o.eps * 20) {
      shown = pos;
      vel = 0;
    }
    o.apply(shown);

    const atRest = shown === pos && ((still && offset === sTo) || (touching && now - lastMove > IDLE));
    if (atRest) last = 0;
    else raf = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const touchStart = () => {
    touching = true;
  };
  const lift = () => {
    touching = false;
    kick();
  };

  const opts = { passive: true } as const;
  addEventListener('scroll', kick, opts);
  addEventListener('wheel', kick, opts);
  addEventListener('touchstart', touchStart, opts);
  addEventListener('touchend', lift, opts);
  addEventListener('touchcancel', lift, opts);
  addEventListener('resize', kick, opts);

  return {
    kick,
    reset() {
      raw = o.read();
      offset = 0;
      settling = false;
      shown = raw;
      vel = 0;
      o.apply(shown);
      kick();
    },
    value: () => shown,
    goal: () => raw + offset,
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      removeEventListener('scroll', kick);
      removeEventListener('wheel', kick);
      removeEventListener('touchstart', touchStart);
      removeEventListener('touchend', lift);
      removeEventListener('touchcancel', lift);
      removeEventListener('resize', kick);
    },
  };
}
