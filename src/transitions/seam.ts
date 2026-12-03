/**
 * Seam: the site's one page transition (TASARIM.md §4.4). The page-scale relative of the light that changes the
 * cards of “Built for execution” (scripts/scene/stage.ts, FS_DOTS): a thin line of light, parallel to the cut in the
 * logo, wipes the old page away; right behind it the old page's ground breaks up into the dawn band's dot matrix
 * and the new page resolves out of it. The header stays where it is (it sits above the layer); the screen never
 * goes dark.
 *
 *  - leave: a still copy of the old page goes into the layer (old-page.ts), exactly as it was on screen; nothing
 *    moves while the next page is fetched and swapped in underneath. Everything the sweep needs is built here.
 *  - enter: the line runs from the top-left corner to the bottom-right one (back: the other way). Ahead of it the
 *    copy stands, clipped at the line by two nested transforms (a window turned to the line's angle and the copy
 *    turned back inside it). Behind it travels a strip of the dawn band's own halftone tile (dots that shrink from
 *    whole to nothing), in the old page's ground colour, with the line on its leading edge. Only transforms change
 *    from frame to frame: nothing is painted again, nothing is drawn by script.
 */
import { gsap } from 'gsap';
import { defineTransition } from '../scripts/interlude/helpers';
import { keepOldPage, oldPage, pageColor } from '../scripts/interlude/old-page';
import type { TransitionContext } from '../scripts/interlude/types';
import { FRONT_ANGLE } from '../scripts/scene/transitions';

/* settings ------------------------------------------------------------------------------------------------ */
/** seconds the line takes from the first corner to past the last one */
const DURATION = 1.15;
/** the dot band behind the line, as a share of the sweep (the cards use 0.15 of theirs) */
const BAND = 0.15;

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));


/* geometry ------------------------------------------------------------------------------------------------ */
/** the sweep in this window: the travel direction, where the line starts and ends along it, the band */
function sweep(context: TransitionContext) {
  const back = context.direction === 'back' ? -1 : 1;
  const n: [number, number] = [Math.cos(FRONT_ANGLE) * back, Math.sin(FRONT_ANGLE) * back];
  const W = window.innerWidth;
  const H = window.innerHeight;
  const corners = [0, n[0] * W, n[1] * H, n[0] * W + n[1] * H];
  const s0 = Math.min(...corners);
  const s1 = Math.max(...corners);
  const band = (s1 - s0) * BAND;
  return { n, W, H, s0, s1, band, from: s0, to: s1 + band + 4 };
}

/**
 * The copy of the old page, clipped at the line: a window rotated to the line's angle, its top edge on the line,
 * and inside it the copy turned back, so it stays exactly where it was on screen. Only transforms change.
 */
function windowFor(context: TransitionContext, kept: HTMLElement, n: [number, number], W: number, H: number) {
  const win = document.createElement('div');
  const inner = document.createElement('div');
  win.className = 'seam-window';
  inner.className = 'seam-inner';
  const d: [number, number] = [n[1], -n[0]]; // along the line; with n it makes the window's frame
  // only as large as it has to be (a larger layer is more to keep and to composite): across, the screen's extent
  // along the line, from its middle; deep, the screen's extent along the travel, plus a margin
  const across = Math.abs(d[0]) * W + Math.abs(d[1]) * H + 64;
  const deep = Math.abs(n[0]) * W + Math.abs(n[1]) * H + 64;
  const mid = (d[0] * W + d[1] * H) / 2; // where the screen's middle is along the line
  const phi = Math.atan2(d[1], d[0]);
  Object.assign(win.style, { width: `${across}px`, height: `${deep}px` });
  Object.assign(inner.style, { width: `${W}px`, height: `${H}px` });
  context.root.append(win);
  win.append(inner);
  inner.append(kept);
  const deg = (phi * 180) / Math.PI;
  return (lead: number) => {
    const x = n[0] * lead + d[0] * (mid - across / 2);
    const y = n[1] * lead + d[1] * (mid - across / 2);
    win.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg)`;
    inner.style.transform = `rotate(${-deg}deg) translate(${-x}px, ${-y}px)`;
  };
}

/**
 * The strip that travels behind the line: as long as the screen's diagonal and as deep as the band, turned to the
 * line's angle. In it, the halftone tile of the dawn band (public/media/dawn/halftone.webp: dots from whole to
 * nothing over its height) as a mask over the old page's ground colour, turned so the dots are whole at the line;
 * on its leading edge the line of light (two CSS px, as the cards'), and a short glow ahead of it.
 */
function bandFor(context: TransitionContext, n: [number, number], W: number, H: number, band: number, ground: string) {
  const strip = document.createElement('div');
  strip.className = 'seam-band';
  strip.innerHTML = '<i class="seam-band-dots"></i><i class="seam-band-line"></i>';
  const d: [number, number] = [n[1], -n[0]]; // as for the window: the strip's own y axis points the way it travels
  const len = Math.abs(d[0]) * W + Math.abs(d[1]) * H + 64; // the screen's extent along the line
  const mid = (d[0] * W + d[1] * H) / 2;
  const deg = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
  strip.style.setProperty('--band', `${band}px`);
  strip.style.setProperty('--ground', ground);
  Object.assign(strip.style, { width: `${len}px`, height: `${band + 14}px` });
  context.root.append(strip);
  const place = (lead: number) => {
    // the strip's top-left corner: a band's depth behind the line, its middle on the screen's middle
    const x = n[0] * (lead - band) + d[0] * (mid - len / 2);
    const y = n[1] * (lead - band) + d[1] * (mid - len / 2);
    strip.style.transform = `translate(${x}px, ${y}px) rotate(${deg}deg)`;
  };
  // while the old page stands still, the strip waits across the middle of the screen, all but transparent: the
  // browser paints it now, not on the first frames of the sweep (a layer is not painted while it is out of sight)
  const s0 = Math.min(0, n[0] * W, n[1] * H, n[0] * W + n[1] * H);
  const s1 = Math.max(0, n[0] * W, n[1] * H, n[0] * W + n[1] * H);
  place((s0 + s1) / 2 + band / 2);
  strip.style.opacity = '0.002';
  let first = true;
  return (lead: number, live: number) => {
    if (first) {
      first = false;
      strip.style.opacity = '';
    }
    place(lead);
    strip.style.setProperty('--live', live.toFixed(3));
  };
}

/**
 * The copy is one still picture: nothing in it needs a layer of its own. Elements the page had promoted (will-change,
 * 3D translates) would each stay a separate layer inside the moving window, composited again on every frame of the
 * sweep; flattened, the copy is painted once. Nothing moves on screen: a 3D translate becomes the same 2D one.
 */
function flatten(kept: HTMLElement) {
  for (const el of kept.querySelectorAll<HTMLElement | SVGElement>('*')) {
    const st = el.style;
    if (!st) continue;
    if (st.transform && st.transform.includes('3d')) {
      st.transform = st.transform
        .replace(/translate3d\(\s*([^,]+),\s*([^,]+),\s*[^)]+\)/g, 'translate($1, $2)')
        .replace(/translateZ\([^)]*\)/g, '');
    }
    st.setProperty('will-change', 'auto', 'important');
  }
}

/** what `leave` set up for `enter`: everything is built while the old page stands still, so the first frame of the
 *  sweep only moves things (no copy is re-parented, no canvas resized then) */
let held: { clip: (lead: number) => void; draw: (lead: number, live: number) => void; from: number; to: number; root: HTMLElement } | null = null;


export default defineTransition({
  name: 'seam',
  solidCover: false, // the old page's copy does the covering
  entrance: false, // the new page is simply there behind the line; its own sections play as they come into view

  // nothing moves yet: the copy stands in for the page, exactly as it was, while the next one is fetched
  leave(context) {
    const kept = keepOldPage(context);
    flatten(kept);
    // not quite opaque: the browser keeps drawing what is under the copy (the next page, once it is swapped in)
    // instead of skipping it as hidden, so the first frames of the sweep do not have to paint a whole page at once
    kept.style.opacity = '0.999';
    const { n, W, H, band, from, to } = sweep(context);
    const clip = windowFor(context, kept, n, W, H);
    const draw = bandFor(context, n, W, H, band, pageColor());
    clip(from);
    held = { clip, draw, from, to, root: context.root };
  },

  enter(context) {
    const h = held;
    held = null;
    // no copy to wipe away (a first load), or the layer was cleared since (a navigation cut in): nothing to play
    if (!h || h.root !== context.root || !oldPage(context)) return;
    const { clip, draw, from, to } = h;
    const state = { p: 0 };
    const frame = () => {
      const lead = from + (to - from) * smooth(state.p);
      clip(lead);
      // the line comes up over its first frames and goes as it leaves the far corner (as the cards' does)
      draw(lead, smooth(state.p / 0.06) * (1 - smooth((state.p - 0.94) / 0.06)));
    };
    frame(); // the first frame now: it takes over from the copy without a gap
    return gsap.to(state, { p: 1, duration: DURATION, ease: 'none', onUpdate: frame });
  },
});
