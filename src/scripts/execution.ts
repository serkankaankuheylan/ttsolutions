/**
 * “Built for execution”: a held stretch in which the cards play one after another, one gesture at a time.
 *
 * Each card is one scene on the same platform with two pictures: scattered (the problem) and gathered (the
 * answer). Between them the loose parts glide into place (no light); between cards a thin line of light runs and
 * the next scene resolves out of the dawn band's dot matrix. Card 2 changes material rather than arrangement and
 * keeps the light alone.
 *
 * The owner's model (19 Nov 2026): one scroll is one step, and a step never starts the gathering. Arriving, the
 * section's text stands beside the bare platform with the hero's sphere alone in its middle (22 Nov 2026). Each
 * gesture brings, with the light, the next card's scattered picture and its problem; right after that, by itself,
 * the parts gather and the answer comes. One gesture never moves more than one step, however strong (stepper.ts).
 * The section simply takes hold when the visitor's scroll brings it into place; nothing moves the page for them.
 * Wide screens hold the whole section: the heading and the section's text leave while the cards play. Narrow
 * screens hold the stage (with the section title, which also steps aside for the cards) and each card's words
 * stand under its picture. After the last card the page simply scrolls on (owner, 22 Nov 2026: the board that
 * used to assemble as a last step is gone; it stays in the document as the section's text for assistive
 * technology, and is what shows without script or with reduced motion).
 * Every frame is still drawn by one pure function of a position along the score (`render`); time, not scroll,
 * moves that position now. Reduced motion and no script: the board alone, as authored.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import { createStepper, type How, type Stepper } from './stepper';
import { createStage, type Stage, type View, type Lattice } from './scene/stage';
import { ARRIVAL, BARE, MOTION, ORB, STILL, type MotionScene } from './scene/scenes';
import { createDrop, type Drop } from './scene/drop';
import { BAND, FRONT_ANGLE, fadeTransition, sceneFx } from './scene/transitions';
import type { Scope } from './core/scope';

type Ctx = { lenis: Lenis | null; reduce: boolean; finePointer: boolean };

interface Card {
  i: number;
  /** index in the site data (ticks and notes are addressed by it) */
  id: number;
  col: number;
  problem: HTMLImageElement;
  resolved: HTMLImageElement;
  tick: HTMLElement | null;
  notes: HTMLElement[];
  motion: MotionScene | null;
  /** a scene without moving parts (card 2): two pictures drawn by the canvas, the light between them */
  still: MotionScene | null;
}

/* the score: the passages a step plays through, in abstract units (only their order and ends matter now) ------ */
const REST = 0.15; // each picture rests …
const GATHER = 0.38; // … the parts glide into place …
const CHANGE = 0.32; // … and the light brings the next card
const ARRIVE = 0.65; // the section's own text (wide) or the title alone (narrow) …
const INTRO = 0.3; // … gives way to the first card's words
const LAST = 0.65; // the last picture rests

/* time: how long each part of a step plays (seconds) -------------------------------------------------- */
const T = {
  change: 1.0, // the light brings the next card (the first one too: it takes the place of the sphere)
  gather: 1.3, // the parts gather by themselves, as soon as the light is through
  scan: 2.1, // card 2 has no parts to gather: a plane of light reads the black box and leaves it glass
  back: 0.9, // one step back: the light returns to the previous picture (a card gathered, or the sphere)
};
/**
 * The light's passage, in its 60 frames (measured, tools/qc/seam.mjs, the same for every card and size): by frame 47
 * it has left the platform and everything on it (the picture is the next card's scattered one); until frame 58 only
 * its thin line still runs out through the empty corner of the frame; the last two frames change nothing.
 * The parts set off the moment the light is off the platform, and the line runs out over the gathering's first
 * frames (owner, 22 Nov 2026: no pause after the light, “direkt başlasın”; then, asked: “ışık platformdan çıkar
 * çıkmaz başlasın, 0,19 sn erken kalksın sorun değil”).
 */
const LIGHT_THROUGH = 47 / 60;
const LIGHT_GONE = 58 / 60;
/** a step back asked for while one plays: the one playing hurries to its end, then the next plays (a step forward
 *  never waits: it cuts in, see `cutTo`) */
const FAST = 4;
/** page scroll per step, in screen heights: the stretch is held, so this only keeps scrollbar and history in step */
const STEP = 0.4;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const mod = (a: number, n: number) => ((a % n) + n) % n;

type Kind = 'rest' | 'intro' | 'gather' | 'change';
interface Seg {
  a: number;
  b: number;
  kind: Kind;
  /** the card it belongs to */
  k: number;
  /** what is seen, in cards: k = scattered, k + 0.5 = gathered, −0.5 = the section's own picture (the sphere) */
  v0: number;
  v1: number;
}

/** set up with the home page (its Scope reverts the matchMedia, which runs `build`'s teardown) */
export function initExecution(ctx: Ctx, main: HTMLElement, scope: Scope) {
  const section = main.querySelector<HTMLElement>('.exec');
  if (!section || ctx.reduce) return;
  const mm = scope.matchMedia();
  mm.add(
    // `any` always matches: gsap.matchMedia only runs the setup while at least one condition holds
    { any: 'all', wide: '(min-width: 1080px)', narrow: '(max-width: 719.98px)', short: '(max-height: 559.98px)' },
    (c) => {
      const { wide, narrow, short } = c.conditions as { wide: boolean; narrow: boolean; short: boolean };
      if (short) return; // a phone on its side: the board as authored
      return build(section, ctx, wide, narrow);
    },
  );
}

function build(section: HTMLElement, ctx: Ctx, wide: boolean, narrow: boolean) {
  const root = document.documentElement;
  /** torn down (the page left, or the layout mode changed): late callbacks do nothing */
  let dead = false;
  let hudLog: ((m: string) => void) | null = null; /* TEMP-HUD */
  const hudN = { s: 0, d: 0, x: 0 }; /* TEMP-HUD: frames the canvas drew / the renders stood in / nothing could be shown */
  const $ = <T extends Element = HTMLElement>(s: string) => section.querySelector<T>(s)!;
  const pinEl = $('[data-exec-pin]');
  const stageBox = $('[data-exec-stage]');
  const scene = $('[data-scene]');
  const sceneTitle = $('[data-scene-title]');
  const sceneHead = $('.scene-head');
  const visual = $('[data-scene-visual]');
  const copy = $('.exec-copy');
  const mainEl = $('[data-exec-main]');

  const cards: Card[] = Array.from(section.querySelectorAll<HTMLElement>('[data-sv]'))
    .filter((sv) => !narrow || sv.dataset.mobile === '1')
    .map((sv, i) => {
      const imgs = sv.querySelectorAll<HTMLImageElement>('img');
      return {
        i,
        id: Number(sv.dataset.sv),
        col: Number(sv.dataset.col),
        problem: imgs[0],
        resolved: imgs[1],
        tick: section.querySelector<HTMLElement>(`[data-tick="${sv.dataset.sv}"]`),
        notes: Array.from(section.querySelectorAll<HTMLElement>(`[data-note="${sv.dataset.sv}"]`)),
        motion: MOTION[sv.dataset.scene ?? ''] ?? null,
        still: STILL[sv.dataset.scene ?? ''] ?? null,
      };
    });
  const N = cards.length;
  if (!N) return;

  /* layout: hold the whole section on wide screens when it fits, otherwise only the stage ------------ */
  section.classList.add('is-sequenced');
  const headerH = () => parseFloat(getComputedStyle(root).getPropertyValue('--header-h-condensed')) || 62;
  let mode: 'grid' | 'stage' = 'stage';
  if (wide) {
    section.classList.add('pin-grid');
    const room = window.innerHeight - headerH() - 24;
    if (copy.offsetHeight <= room && stageBox.offsetHeight <= room) mode = 'grid';
    else section.classList.remove('pin-grid');
  }
  /* narrow: the picture takes the height its words leave (they stand under it here, and are taller than a line) */
  const fitStage = () => {
    if (mode !== 'stage') return;
    scene.style.removeProperty('--scene-chrome');
    for (let k = 0; k < 2; k++) {
      const chrome = scene.offsetHeight - visual.offsetHeight;
      scene.style.setProperty('--scene-chrome', Math.ceil(chrome + 24) + 'px');
    }
  };
  if (mode === 'stage') {
    section.classList.add('pin-stage');
    fitStage();
    if (scene.offsetHeight > window.innerHeight - headerH() - 20 || visual.offsetWidth < 280) {
      scene.style.removeProperty('--scene-chrome');
      section.classList.remove('is-sequenced', 'pin-stage');
      return; // no room to hold the stage: the board as authored
    }
  }

  /* the score ---------------------------------------------------------------------------------------- */
  const segs: Seg[] = [];
  {
    let x = 0;
    const add = (w: number, kind: Kind, k: number, v0: number, v1 = v0) => {
      segs.push({ a: x, b: x + w, kind, k, v0, v1 });
      x += w;
    };
    add(ARRIVE, 'rest', 0, -0.5);
    add(INTRO, 'intro', 0, -0.5, 0);
    for (let k = 0; k < N; k++) {
      add(REST, 'rest', k, k);
      add(GATHER, 'gather', k, k, k + 0.5);
      if (k < N - 1) {
        add(REST, 'rest', k, k + 0.5);
        add(CHANGE, 'change', k, k + 0.5, k + 1);
      } else add(LAST, 'rest', k, k + 0.5);
    }
  }
  const units = segs[segs.length - 1].b;
  /** the stretch a position lies in; a position at the very start of a passage (where a settle back leaves the
   *  scene) belongs to the rest before it, so a scene at rest always shows exactly its resting picture */
  const segAt = (x: number) => {
    for (let j = 0; j < segs.length; j++) {
      const sg = segs[j];
      if (x < sg.b) return sg.kind !== 'rest' && j > 0 && x - sg.a < 1e-6 ? segs[j - 1] : sg;
    }
    return segs[segs.length - 1];
  };
  /** what is seen at a position along the score, in cards (the passages eased) */
  const visualAt = (x: number) => {
    const sg = segAt(Math.min(units, Math.max(0, x)));
    if (sg.kind === 'rest') return sg.v0;
    return sg.v0 + (sg.v1 - sg.v0) * smooth((x - sg.a) / (sg.b - sg.a));
  };

  /* the steps: one gesture moves one step ------------------------------------------------------------ */
  // 0: the section's text (wide) or the title alone (narrow), the sphere alone on the platform; 1…N: card k
  // gathered, its words complete. After the last one the page scrolls on.
  const count = N + 1;
  const stepV = (i: number) => (i === 0 ? -0.5 : i - 0.5);
  const restOf = (v: number) => segs.find((s) => s.kind === 'rest' && s.v0 === v)!;
  const stepX = (i: number) => {
    const r = restOf(stepV(i));
    return (r.a + r.b) / 2;
  };
  const passage = (kind: Kind, k: number) => segs.find((s) => s.kind === kind && s.k === k)!;

  // each step has a place on the page (the stretch is held, so the glide between places is not seen); the first
  // and last places lie a few px inside the held stretch, so rounding never lets the held section move at the ends
  let stepPx = Math.round(window.innerHeight * STEP);
  let startY = 0;
  const INSET = 3;
  const at = (i: number) => startY + INSET + i * stepPx;
  const pinD = () => (count - 1) * stepPx + 2 * INSET;

  const measure = () => {
    stepPx = Math.round(window.innerHeight * STEP);
    fitStage();
    section.style.setProperty('--pin-d', pinD() + 'px');
    if (mode === 'stage') section.style.setProperty('--scene-h', scene.offsetHeight + 'px');
    stage?.resize();
  };

  /* the stage: one WebGL canvas, or crossfades of the renders without it -------------------------- */
  const fx = sceneFx();
  const lattice = (): Lattice => {
    const v = visual.getBoundingClientRect();
    if (root.dataset.band === 'grid') {
      // the grid band: square lattice, a quarter of its 20 px step, on its columns
      const s = section.getBoundingClientRect();
      return { pitch: 5, stagger: 0, ox: mod(s.left + 1.5 - v.left, 5), oy: 0 };
    }
    // the halftone band: its own pitch (the tile is scaled to the band's height, 66 rows) and row offset
    const dots = section.parentElement?.querySelector<HTMLElement>('[data-dawn-dots]') ?? null;
    const h = dots?.offsetHeight ?? 0;
    const pitch = h ? Math.min(8, Math.max(4, h / 66)) : 5.5;
    const r = dots?.getBoundingClientRect();
    return { pitch, stagger: 0.5, ox: r ? mod(r.left + r.width / 2 - v.left, pitch) : 0, oy: 0 };
  };
  // the canvas is made only when the section comes near: nothing of it costs the opening anything
  let stage: Stage | null = null;
  const fade = fadeTransition();
  const motionScenes = cards.map((c) => c.motion).filter((m): m is MotionScene => !!m);
  // everything the canvas draws from parts: the section's own picture (the sphere alone), the moving cards and the
  // cards that only change their picture
  const partScenes = [ARRIVAL, ...motionScenes, ...cards.map((c) => c.still).filter((m): m is MotionScene => !!m)];
  const arrivalImg = section.querySelector<HTMLImageElement>('[data-arrival]');

  /* what has to be ready before the stretch begins ------------------------------------------------- */
  const loadImg = (img: HTMLImageElement) => {
    if (!img.getAttribute('src') && img.dataset.src) {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
    }
    return img.decode().catch(() => undefined);
  };
  let loading: Promise<unknown> | null = null;
  let loaded = false;
  let loadStarted = 0;
  /** the canvas and its shaders: built while the visitor is still above, the compiler runs off the main thread */
  let primed = false;
  const prime = () => {
    if (primed) return;
    primed = true;
    if (fx !== 'fade') {
      stage = createStage(visual, { line: fx === 'line-dots', band: BAND[fx], angle: FRONT_ANGLE, lattice });
      stage?.resize();
    }
    if (!stage) ballHome = true; // without the canvas there is no drop: the render with the sphere stands
  };
  const preload = () => {
    if (loading) return loading;
    prime();
    loadStarted = performance.now();
    const stills = cards.flatMap((c) => (c.motion || c.still ? [] : [c.problem, c.resolved]));
    const renders = [...(arrivalImg ? [arrivalImg] : []), ...cards.flatMap((c) => [c.problem, c.resolved])];
    loading = (stage ? stage.load(partScenes, stills) : Promise.all(renders.map(loadImg))).then(() => {
      if (dead) return;
      loaded = true;
      stage?.warm(partScenes);
      redraw();
      // the sphere's stand-in is made while nothing else is going on; if the section already holds, it drops now
      ric(() => {
        if (dead) return;
        readyDrop()?.prepare();
        maybeDrop();
      });
    });
    redraw();
    return loading;
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        preload();
        io.disconnect();
      }
    },
    { rootMargin: '0px 0px 220% 0px' },
  );
  io.observe(section);
  const ric = (fn: () => void) => {
    const r = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    r ? r(fn, { timeout: 1500 }) : fn();
  };
  const primeIdle = window.setTimeout(() => ric(() => !dead && prime()), 1200);
  const idle = window.setTimeout(() => ric(() => !dead && preload()), 3500);

  /* the picture -------------------------------------------------------------------------------------- */
  /** the section's own picture: the bare platform, the sphere in its middle */
  const arrivalView: View = { kind: 'scene', scene: ARRIVAL, q: 1 };
  /**
   * The sphere is not there before the section is entered: it drops in from under the header when the section
   * takes hold (scene/drop.ts), and stays. Until then the platform is bare; once the visitor has scrolled back up
   * so far that the picture is out of sight, it will drop again on the next arrival.
   */
  const bareView: View = { kind: 'scene', scene: BARE, q: 1 };
  let ballHome = false;
  let drop: Drop | null = null;
  const home = () => (ballHome ? arrivalView : bareView);
  const sceneOf = (c: Card) => c.motion ?? c.still;
  const startView = (c: Card): View => {
    const sc = sceneOf(c);
    return sc ? { kind: 'scene', scene: sc, q: 0 } : { kind: 'img', img: c.problem };
  };
  const endView = (c: Card): View => {
    const sc = sceneOf(c);
    return sc ? { kind: 'scene', scene: sc, q: 1 } : { kind: 'img', img: c.resolved };
  };
  const domImg = (c: Card, q: 0 | 1) => (q === 0 ? c.problem : c.resolved);
  let onImg: HTMLImageElement | null = null;
  let fading: string | null = null;
  const showDom = (img: HTMLImageElement | null) => {
    if (fading) {
      fade.detach();
      fading = null;
    }
    if (onImg === img) return;
    onImg?.classList.remove('is-on');
    img?.classList.add('is-on');
    onImg = img;
  };
  const fadeDom = (a: HTMLImageElement | null, b: HTMLImageElement | null, p: number) => {
    const key = (a?.dataset.src ?? '-') + '>' + (b?.dataset.src ?? '-');
    if (fading !== key) {
      showDom(null);
      fade.attach(a, b);
      fading = key;
    }
    fade.render(p);
  };
  /**
   * The finished renders in the DOM stand in only when the canvas cannot draw at all (no WebGL2, context lost)
   * or its textures are still not there after a few seconds; while they are on their way nothing is fetched twice.
   */
  const domAllowed = () => !stage || !stage.ok || (!loaded && performance.now() - loadStarted > 4000);
  const domFor = (v: View | null): HTMLImageElement | null => {
    if (!v) return null;
    if (v.kind === 'img') return v.img;
    if (v.kind === 'frozen') return null;
    if (v.scene === ARRIVAL || v.scene === BARE) {
      // the render of the section's own picture has the sphere on the platform: once it has been shown in the
      // canvas's place, the sphere is there, and does not drop in afterwards
      ballHome = true;
      return arrivalImg;
    }
    const c = cards.find((k) => k.motion === v.scene || k.still === v.scene);
    return c ? domImg(c, v.q) : null;
  };
  const fallback = (imgs: (HTMLImageElement | null)[]) => {
    hudN.d++;
    imgs.forEach((img) => img && loadImg(img));
  };

  const picture = {
    still(v: View) {
      if (stage && stage.still(v)) return void (hudN.s++, showDom(null));
      stage?.hide();
      if (!domAllowed()) return void (hudN.x++, showDom(null));
      const img = domFor(v);
      fallback([img]);
      showDom(img);
    },
    change(a: View | null, b: View | null, p: number) {
      if (stage && stage.change(a, b, p)) return void (hudN.s++, showDom(null));
      stage?.hide();
      if (!domAllowed()) return void (hudN.x++, showDom(null));
      const ia = domFor(a);
      const ib = domFor(b);
      fallback([ia, ib]);
      fadeDom(ia, ib, p);
    },
    /** card 2: the scan that turns the black box to glass (without the canvas: a plain crossfade of its renders) */
    scan(c: Card, p: number, light?: number) {
      if (stage && c.still && stage.scan(c.still, p, light)) return void (hudN.s++, showDom(null));
      stage?.hide();
      if (!domAllowed()) return void (hudN.x++, showDom(null));
      fallback([c.problem, c.resolved]);
      fadeDom(domImg(c, 0), domImg(c, 1), smooth(p));
    },
    motion(c: Card, p: number, light?: number) {
      if (stage && c.motion && stage.motion(c.motion, p, light)) return void (hudN.s++, showDom(null));
      stage?.hide();
      if (!domAllowed()) return void (hudN.x++, showDom(null));
      fallback([c.problem, c.resolved]);
      fadeDom(domImg(c, 0), domImg(c, 1), p);
    },
    clear() {
      stage?.hide();
      showDom(null);
    },
  };

  /* words: the reading column (wide) or the words under the stage (narrow) ---------------------------- */
  /*
   * The words change with the picture, at the middle of each passage, and then play on their own (CSS
   * transitions, as in the reference's reading column), so they are always whole at rest. Every element waits
   * above its place (`is-ahead`) or has gone below it (`is-behind`): scrolling on, the words come down into place
   * and the old ones go on down; scrolling back, the same path upward.
   */
  const ticks = cards.map((c) => c.tick);
  const tickState: string[] = [];
  let textKey = '';
  const setState = (el: HTMLElement, st: 'is-ahead' | 'is-on' | 'is-behind') => {
    if (el.classList.contains(st)) return;
    el.classList.remove('is-ahead', 'is-on', 'is-behind');
    el.classList.add(st);
  };
  /** v: what is seen, in cards, rounded to the nearer picture */
  const setWords = (v: number) => {
    const main = mode === 'grid' && v < 0;
    const k = main ? -1 : Math.floor(v);
    const solved = !main && k >= 0 && v - k >= 0.5;
    const key = `${k}:${solved ? 1 : 0}`;
    if (key === textKey) return;
    textKey = key;
    // wide: the heading and the section's text leave while the cards play (“kaydırırken sil”); narrow: the title
    // over the stage steps aside the same way
    if (mode === 'grid') setState(mainEl, main ? 'is-on' : 'is-behind');
    else sceneTitle.classList.toggle('is-away', k >= 0);
    // the head waits with the section's text, and comes with the first card's words
    sceneHead.classList.toggle('is-waiting', k < 0);
    cards.forEach((c, j) =>
      c.notes.forEach((el) => {
        setState(el, j < k ? 'is-behind' : j > k ? 'is-ahead' : 'is-on');
        el.classList.toggle('is-solved', j === k && solved);
      }),
    );
    ticks.forEach((el, j) => {
      if (!el) return;
      const done = j < k || (j === k && solved);
      const cur = j === k;
      const st = (done ? 'd' : '') + (cur ? 'c' : '');
      if (tickState[j] === st) return;
      tickState[j] = st;
      el.classList.toggle('is-done', done);
      el.classList.toggle('is-current', cur);
    });
  };
  /* drawing: everything is a function of x, the scene's position along the score -------------------- */
  let lastX = NaN;
  let shownV = -0.5; // what is seen, in cards (for review)
  const render = (x: number) => {
    x = Math.min(units, Math.max(0, x));
    if (x === lastX) return;
    lastX = x;
    const sg = segAt(x);
    const f = sg.kind === 'rest' ? 0 : (x - sg.a) / (sg.b - sg.a);
    const c = cards[sg.k];
    const v = visualAt(x);
    shownV = v;

    // picture (only once the section is near: before that there is nothing to see and nothing to load)
    if (loading) paint(sg, f, c);

    // words and ticks: the nearer picture (a step that cut in leaves the words alone until its own arrive)
    const near = Math.round(v * 2) / 2;
    if (!(frozen && sg.kind !== 'rest' && near === sg.v0)) setWords(near);
  };

  /** a step that cut another one short starts from the frame that was on screen, held still */
  let frozen: View | null = null;
  const held = () => (frozen && stage?.ready(frozen) ? frozen : null);

  /** while a step forward plays: where the light's line is, for the gathering's first frames (it is still running
   *  out of the frame); undefined once it has gone, and whenever the gathering is drawn outside such a step */
  let trailing = false;
  const trail = (c: Card, f: number) => {
    if (!trailing) return undefined;
    const at = LIGHT_THROUGH + (f * (c.still ? T.scan : T.gather)) / T.change;
    return at < LIGHT_GONE ? smooth(at) : undefined;
  };
  function paint(sg: Seg, f: number, c: Card) {
    switch (sg.kind) {
      case 'rest':
        if (sg.v0 < 0) return drop?.active() ? undefined : picture.still(home());
        return picture.still(sg.v0 - sg.k >= 0.5 ? endView(c) : startView(c));
      case 'intro':
        // the first step: the light takes the sphere away and brings the first card, scattered
        return picture.change(held() ?? arrivalView, startView(c), smooth(f));
      case 'gather':
        // the parts carry their own easing (stage.ts); the box of card 2 is scanned; a plain render crossfades softly
        return c.motion ? picture.motion(c, f, trail(c, f)) : c.still ? picture.scan(c, f, trail(c, f)) : picture.change(startView(c), endView(c), smooth(f));
      case 'change':
        return picture.change(held() ?? endView(c), startView(cards[sg.k + 1]), smooth(f));
    }
  }

  /* playing the steps: time moves the position along the score ------------------------------------- */
  const proxy = { x: stepX(0) };
  const drawX = () => render(proxy.x);
  /** going back one step: the light runs back over the card and leaves what stood before it (the previous card,
   *  gathered; before the first card, the sphere) */
  const drawBack = (ci: number, p: number) => {
    lastX = NaN;
    const e = smooth(p);
    if (loading) picture.change(ci > 0 ? endView(cards[ci - 1]) : arrivalView, endView(cards[ci]), 1 - e);
    setWords(p < 0.5 ? ci + 0.5 : ci - 0.5);
    shownV = ci + 0.5 - e;
  };
  const along = (tl: gsap.core.Timeline, a: number, b: number, dur: number) => {
    // a hair inside the passage, so its first frame is the passage itself (not the rest before it)
    const a0 = a + Math.sign(b - a) * 1e-5;
    tl.call(() => {
      proxy.x = a0;
      drawX();
    });
    tl.fromTo(proxy, { x: a0 }, { x: b, duration: dur, ease: 'none', onUpdate: drawX, immediateRender: false });
  };
  /** the timeline that takes the scene from step `from` to the next step `to` */
  const clip = (from: number, to: number) => {
    const tl = gsap.timeline({ paused: true });
    trailing = false;
    if (to > from) {
      // the light, up to where it is through (at its own pace: only the frames in which nothing changes are left out)
      const light = from === 0 ? passage('intro', 0) : passage('change', from - 1);
      along(tl, light.a, light.a + (light.b - light.a) * LIGHT_THROUGH, T.change * LIGHT_THROUGH);
      // the light has done its work: whatever it started from is let go
      tl.call(() => {
        frozen = null;
      });
      // and at once, without a pause, the parts gather by themselves and the answer comes (the line runs out over them)
      tl.call(() => {
        trailing = true;
      });
      along(tl, passage('gather', to - 1).a, passage('gather', to - 1).b, cards[to - 1].still ? T.scan : T.gather);
    } else {
      const p = { p: 0 };
      tl.to(p, { p: 1, duration: T.back, ease: 'none', onUpdate: () => drawBack(from - 1, p.p) });
    }
    return tl;
  };
  let shown = 0; // the step whose picture stands (or is being reached)
  let want = 0; // the step the reader has asked for
  let tl: gsap.core.Timeline | null = null;
  let tlTo = 0;
  const settle = (i: number) => {
    trailing = false;
    shown = i;
    proxy.x = stepX(i);
    lastX = NaN;
    drawX();
    if (i === 0) lightFollow();
  };
  let tlFrom = 0;
  const play = (from: number, to: number) => {
    const t = clip(from, to);
    tl = t;
    tlFrom = from;
    tlTo = to;
    t.eventCallback('onComplete', () => {
      tl = null;
      frozen = null;
      settle(to);
      advance();
    });
    if (want !== to) t.timeScale(FAST);
    t.play();
  };
  const advance = () => {
    if (tl || shown === want) return;
    frozen = null;
    play(shown, shown + (want > shown ? 1 : -1));
  };
  /**
   * A step forward never waits for what is playing (owner, 22 Nov 2026: “animasyonların bitmesi beklenmeyecek,
   * her kaydırma sonrasında bir sonraki adımın ilk hali yani dağınık anından başlayacak”): whatever plays is cut
   * where it is, the frame on screen is held, and the light takes it from there straight to the next card's
   * scattered picture; that card then plays as always.
   */
  const cutTo = (i: number) => {
    tl?.kill();
    tl = null;
    frozen = loading && stage ? stage.freeze() : null;
    shown = i - 1;
    want = i;
    lastX = NaN;
    play(i - 1, i);
  };
  /**
   * A step back does not wait either, and may go back several cards at once (the input layer: a second gesture back
   * right after one goes to the first step). Whatever plays is cut, the frame on screen is held, and the light runs
   * back over it once, leaving the picture of the step asked for (a card gathered, or the sphere).
   */
  const backTo = (i: number) => {
    const playing = !!tl;
    const src = playing ? Math.max(tlFrom, tlTo) : shown; // the step the words on screen belong to
    tl?.kill();
    tl = null;
    trailing = false;
    const heldNow = playing && loading && stage ? stage.freeze() : null;
    const from: View = heldNow ?? (src > 0 ? endView(cards[src - 1]) : arrivalView);
    const to: View = i > 0 ? endView(cards[i - 1]) : arrivalView;
    frozen = heldNow;
    want = i;
    const p = { p: 0 };
    const t = gsap.timeline({ paused: true });
    t.to(p, {
      p: 1,
      duration: T.back,
      ease: 'none',
      onUpdate: () => {
        lastX = NaN;
        const e = smooth(p.p);
        if (loading) picture.change(to, from, 1 - e);
        setWords(p.p < 0.5 ? src - 0.5 : i - 0.5);
        shownV = src - 0.5 + (i - src) * e;
      },
    });
    tl = t;
    tlFrom = src;
    tlTo = i;
    t.eventCallback('onComplete', () => {
      tl = null;
      frozen = null;
      settle(i);
      advance();
    });
    t.play();
  };
  /* the sphere's drop: when the section takes hold on its first step and the sphere has not come down yet ---- */
  let holds = () => false; // the input layer holds the stretch (set once it exists)
  /** whatever happens next starts from the sphere standing on the platform */
  const settleBall = () => {
    if (drop?.active()) drop.finish();
    ballHome = true;
  };
  /**
   * The light on the sphere while the section's own picture stands: the reflections on it follow the pointer (a
   * finger, on touch), eased, as if the light in the room moved with the visitor; its shadow leans the other way.
   * Nothing is added to the picture: what is there answers. It is drawn only while the light is on its way (a few
   * frames after each move); at rest nothing runs.
   */
  const LIGHT = { x: 0.2, y: 0.13, reach: 0.45, ease: 0.2 }; // radians at most; share of the window that is "far"; seconds
  const light = { x: 0, y: 0, tx: 0, ty: 0, raf: 0, last: 0, cx: 0, cy: 0, known: false };
  const lightFree = () => !!stage && loaded && ballHome && !tl && shown === 0 && !drop?.active();
  const lightStep = (now: number) => {
    light.raf = 0;
    if (!lightFree()) return;
    // (the frame's own clock only, and never a step back or a long one: the clock may be slowed from outside)
    const dt = light.last ? Math.max(0, Math.min(0.1, (now - light.last) / 1000)) : 1 / 60;
    const k = 1 - Math.exp(-dt / LIGHT.ease);
    light.last = now;
    light.x += (light.tx - light.x) * k;
    light.y += (light.ty - light.y) * k;
    const near = Math.abs(light.tx - light.x) < 2e-4 && Math.abs(light.ty - light.y) < 2e-4;
    if (near) {
      light.x = light.tx;
      light.y = light.ty;
    }
    stage!.light(light.x, light.y);
    picture.still(home());
    if (!near) light.raf = requestAnimationFrame(lightStep);
  };
  const lightFollow = () => {
    if (light.raf || !lightFree() || (light.x === light.tx && light.y === light.ty)) return;
    light.last = 0;
    light.raf = requestAnimationFrame(lightStep);
  };
  const lightAim = (e: PointerEvent) => {
    if (!stage) return;
    if (!light.known) {
      // where the sphere's middle is on screen (the picture is held while this matters)
      const r = visual.getBoundingClientRect();
      if (r.width < 2) return;
      light.cx = r.left + (r.width * ARRIVAL.pieces[0].b[0]) / 1054;
      light.cy = r.top + (r.width * (ARRIVAL.pieces[0].b[1] - ORB / 2)) / 1054;
      light.known = true;
    }
    const far = (v: number, span: number) => Math.max(-1, Math.min(1, v / (span * LIGHT.reach)));
    // (the pointer to the right: the reflections go right, which is the surroundings turned the other way)
    light.tx = -far(e.clientX - light.cx, window.innerWidth) * LIGHT.x;
    light.ty = -far(e.clientY - light.cy, window.innerHeight) * LIGHT.y;
    lightFollow();
  };
  window.addEventListener('pointermove', lightAim, { passive: true });
  /** the sphere is not there (it will drop in): its light is as its picture has it */
  const lightReset = () => {
    cancelAnimationFrame(light.raf);
    light.raf = 0;
    light.x = light.y = 0;
    stage?.light(0, 0);
  };
  /** the drop, made as soon as the canvas has its pictures: its stand-in is then drawn ahead of time, in an idle
   *  moment, and the frame in which the section takes hold only has to start two animations */
  function readyDrop() {
    if (!drop && stage && loaded)
      drop = createDrop({
        stage,
        scene: ARRIVAL,
        host: scene,
        clip: mode === 'stage',
        ceiling: () => document.querySelector<HTMLElement>('[data-header]')?.getBoundingClientRect().bottom ?? headerH(),
      });
    return drop;
  }
  const maybeDrop = () => {
    if (ballHome || !stage || !loaded || tl || shown !== 0 || !holds() || drop?.active()) return;
    if (!readyDrop()) return;
    lightReset();
    const landed = () => {
      ballHome = true;
      redraw();
      lightFollow();
    };
    if (!drop!.play(landed)) landed();
  };
  const go = (i: number, _dir: 1 | -1, how: How) => {
    hudLog?.(`${how[1]}${i}`); /* TEMP-HUD */
    if (i > 0) settleBall();
    if (how === 'sync' || (how === 'enter' && !tl && i !== shown)) {
      // followed or arriving: the step simply stands (the scrollbar moved the page, or the reader comes back)
      tl?.kill();
      tl = null;
      frozen = null;
      want = i;
      settle(i);
      if (i === 0) maybeDrop();
      return;
    }
    if (how === 'step' && i < want) return backTo(i);
    const forward = how === 'step' && i > want;
    want = i;
    if (tl) {
      if (forward && !(tlTo === i && tlFrom < tlTo)) cutTo(i);
      else if (want !== tlTo) tl.timeScale(FAST);
      return;
    }
    advance();
    if (i === 0 && how === 'enter') maybeDrop();
  };

  /** draw again exactly where the scene is, after anything that may have touched it */
  const redraw = () => {
    textKey = '';
    tickState.length = 0;
    lastX = NaN;
    if (!tl) drawX();
  };

  measure();
  const st = ScrollTrigger.create({
    trigger: mode === 'grid' ? pinEl : stageBox,
    start: () => `top ${mode === 'grid' ? headerH() : parseFloat(getComputedStyle(scene).top) || headerH() + 10}px`,
    end: () => `+=${pinD()}`,
    invalidateOnRefresh: true,
  });
  startY = st.start;
  // the title travels with the held stage on narrow screens: it fades in as the stage takes hold
  const titleFade =
    mode === 'stage'
      ? gsap.fromTo(
          sceneTitle,
          { opacity: 0 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: stageBox,
              start: () => `top ${(parseFloat(getComputedStyle(scene).top) || headerH()) + 140}px`,
              end: () => `top ${parseFloat(getComputedStyle(scene).top) || headerH()}px`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        )
      : null;

  const lenis = ctx.lenis;
  const stepper: Stepper = createStepper({
    lenis,
    count,
    at,
    go,
    ignore: (t) => t instanceof Element && !!t.closest('[data-header], [data-mobile-menu]'),
    paused: () => !!lenis?.isStopped || root.classList.contains('menu-open'),
  });
  holds = () => stepper.engaged();
  maybeDrop();
  // the visitor has gone back up until the picture is out of sight below: next time the sphere drops in again
  const away = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting || e.boundingClientRect.top < (e.rootBounds?.height ?? window.innerHeight) - 1) return;
      if (!ballHome || shown !== 0 || tl || !stage) return;
      ballHome = false;
      redraw();
    },
    { threshold: 0 },
  );
  away.observe(visual);
  const onRefreshInit = () => {
    if (drop?.active()) drop.finish(); // the picture is about to change size: the sphere stands
    measure();
  };
  const onRefresh = () => {
    startY = st.start;
    stepper.resync();
    light.known = false;
    redraw();
    drop?.prepare();
  };
  ScrollTrigger.addEventListener('refreshInit', onRefreshInit);
  ScrollTrigger.addEventListener('refresh', onRefresh);

  // wide: the link in the section's text can be reached by keyboard while a card's words stand in its place;
  // focusing it brings back the first step, where the section's text is shown
  const onFocus = () => {
    if (mainEl.classList.contains('is-on')) return;
    stepper.to(0);
  };
  if (mode === 'grid') mainEl.addEventListener('focusin', onFocus);
  redraw();

  // a page transition is about to copy the page (scripts/interlude/old-page.ts): the canvas is read back right after
  // this, in the same task, so the frame on screen is drawn again now (a WebGL canvas without preserveDrawingBuffer
  // cannot be read once its frame has been shown)
  const onSnapshot = () => {
    stage?.repaint();
  };
  document.addEventListener('interlude:snapshot', onSnapshot);

  /* TEMP-HUD */
  if (/[?&]hud\b/.test(location.search)) {
    const ev: string[] = [];
    const tE = performance.now();
    const push = (m: string) => { ev.push(`${Math.round((performance.now() - tE) / 100) / 10}:${m}`); if (ev.length > 34) ev.shift(); };
    hudLog = push;
    let ihLast = innerHeight;
    addEventListener('resize', () => { if (Math.abs(innerHeight - ihLast) > 12) { push(`rz${innerHeight - ihLast}`); ihLast = innerHeight; } });
    ScrollTrigger.addEventListener('refresh', () => push('RF'));
    document.addEventListener('webglcontextlost', () => push('LOST'), true);
    (window as unknown as { __hudEv: string[] }).__hudEv = ev;
    const hud = document.createElement('pre');
    hud.style.cssText = 'position:fixed;left:4px;bottom:100px;z-index:99999;font:9px/1.2 monospace;color:#0f0;background:rgba(0,0,0,.75);padding:4px;margin:0;pointer-events:none;white-space:pre';
    document.body.appendChild(hud);
    const errs: string[] = [];
    addEventListener('error', (e) => errs.push(('E ' + e.message).slice(0, 120)));
    addEventListener('unhandledrejection', (e) => errs.push(('R ' + String(e.reason)).slice(0, 120)));
    hud.style.whiteSpace = 'pre-wrap';
    hud.style.maxWidth = '96vw';
    const T = { start: 0, move: 0, nc: 0, firstDy: [] as number[], log: [] as string[] };
    let y0 = 0, firstSeen = false, lastCur = -1;
    addEventListener('touchstart', (e) => { T.start++; y0 = e.touches[0].clientY; firstSeen = false; if (!e.cancelable) T.log.push('S!nc'); }, { passive: true });
    addEventListener('touchmove', (e) => { T.move++; if (!e.cancelable) T.nc++; if (!firstSeen) { firstSeen = true; T.firstDy.push(Math.round((y0 - e.touches[0].clientY) * 10) / 10); if (T.firstDy.length > 6) T.firstDy.shift(); } }, { passive: true });
    const t0 = performance.now();
    let pTl: unknown = null, pT0 = 0, pF = 0, pG = 0, pLast = 0, wasLoaded = false;
    const tick = () => {
      const c = stepper.current();
      const tNow = performance.now();
      if (loaded && !wasLoaded) { wasLoaded = true; push('LD'); }
      if (tl !== pTl) {
        if (pTl) push(`P${shown}:${Math.round(tNow - pT0)}ms,f${pF},g${Math.round(pG)},s${hudN.s},d${hudN.d},x${hudN.x}`);
        pTl = tl; pT0 = tNow; pF = 0; pG = 0; pLast = tNow; hudN.s = hudN.d = hudN.x = 0;
      } else if (tl) { pF++; pG = Math.max(pG, tNow - pLast); pLast = tNow; }
      if (c !== lastCur) { T.log.push(`${Math.round(performance.now() - t0)}:${c}`); if (T.log.length > 10) T.log.shift(); lastCur = c; }
      const rackEl = document.querySelector('[data-shelf-rack]');
      const shelfCv = (window as unknown as { __shelfStage?: { diag(): string } }).__shelfStage;
      hud.textContent = `${errs.join('\n')}\nEXEC ${stage ? stage.diag() : 'no stage'}\nSHELF ${rackEl?.className.replace('shelf-rack', '')} ${shelfCv ? shelfCv.diag() : 'no canvas'}\nstage ${!!stage} ready ${stage ? stage.ready(ARRIVAL) : '-'} loaded ${loaded} fx ${fx}\ncur ${c} shown ${shown} want ${want} tl ${!!tl} eng ${stepper.engaged()}\ny ${Math.round(scrollY)} rel ${Math.round(scrollY - at(0))} ih ${innerHeight}\ntouch s${T.start} m${T.move} noncancel ${T.nc}\nfirstDy ${T.firstDy.join(',')}\n${ev.join(' ')}`;
      requestAnimationFrame(tick);
    };
    tick();
  }
  /* /TEMP-HUD */
  if (/[?&]debug\b/.test(location.search)) {
    const label = (i: number) => (i === 0 ? 'text' : `card ${i}`);
    (window as unknown as { __exec: unknown }).__exec = {
      mode,
      fx,
      units,
      cards: N,
      count,
      segs,
      /** every step: what is seen there and its label (where it lies on the page: scrollFor) */
      stops: Array.from({ length: count }, (_, i) => ({ i, v: stepV(i), label: label(i) })),
      /** page scroll position of a step */
      scrollFor: (i: number) => Math.round(at(i)),
      stepPx: () => stepPx,
      pinD,
      st: () => st,
      /** the step standing (or being reached), the one asked for, whether a step plays */
      step: () => shown,
      want: () => want,
      playing: () => !!tl,
      /** the input layer: the step it holds the page on, whether it holds it */
      cur: () => stepper.current(),
      engaged: () => stepper.engaged(),
      /** the scene's position along the score */
      x: () => proxy.x,
      /** review only: draw the scene at a position along the score (stops whatever plays) */
      render: (x: number) => {
        trailing = false;
        tl?.kill();
        tl = null;
        textKey = '';
        tickState.length = 0;
            lastX = NaN;
        proxy.x = x;
        drawX();
      },
      /** review only: the middle of the rest where something is seen (k scattered, k + 0.5 gathered, −0.5, N) */
      xFor: (v: number) => {
        const r = restOf(v);
        return (r.a + r.b) / 2;
      },
      /** what is seen, in cards: k = card k+1 scattered, k + 0.5 = gathered; −0.5 the section's own picture */
      visual: () => shownV,
      words: () => textKey,
      lenis: () => (lenis ? { target: lenis.targetScroll, animated: lenis.animatedScroll, limit: lenis.limit, scrolling: lenis.isScrolling } : null),
      preload,
      /** the sphere: has it come down; is it falling; let it fall again (review) */
      ball: () => ballHome,
      /** review only: say where the sphere is (true: it stands, so nothing drops on the next arrival) */
      setBall: (v: boolean) => {
        ballHome = v;
        redraw();
      },
      dropping: () => !!drop?.active(),
      dropAgain: () => {
        if (drop?.active() || tl || shown !== 0) return false;
        ballHome = false;
        redraw();
        maybeDrop();
        return !!drop?.active();
      },
      get stage() {
        return stage;
      },
      /** review only: turn the sphere's reflections (radians) and draw */
      light: (x: number, y: number) => {
        stage?.light(x, y);
        redraw();
      },
      /** review only: the sphere's ground as the drop draws it (lift in stage px, the ring 0..1 or -1, the sphere itself) */
      ground: (lift: number, pulse: number, pieces: boolean) => stage?.ground(ARRIVAL, lift, pulse, pieces),
      /** the start and end of every moving scene as PNG, for the renders shown without WebGL (1050 × 747) */
      exportStills: async () => {
        const host = document.createElement('div');
        Object.assign(host.style, { position: 'fixed', left: '0', top: '0', width: '1050px', height: '747px', zIndex: '-1' });
        document.body.appendChild(host);
        const s2 = createStage(host, { line: false, band: BAND['line-dots'], angle: FRONT_ANGLE, lattice: () => ({ pitch: 5.5, stagger: 0.5, ox: 0, oy: 0 }) });
        if (!s2) return null;
        await s2.load(partScenes);
        const out: Record<string, string> = {};
        s2.still({ kind: 'scene', scene: ARRIVAL, q: 1 });
        out[ARRIVAL.id] = s2.canvas.toDataURL('image/png');
        for (const sc of partScenes) {
          if (sc === ARRIVAL) continue;
          for (const q of [0, 1] as const) {
            s2.still({ kind: 'scene', scene: sc, q });
            out[`${sc.id}-${q ? 'resolved' : 'problem'}`] = s2.canvas.toDataURL('image/png');
          }
        }
        s2.destroy();
        host.remove();
        return out;
      },
    };
  }

  return () => {
    dead = true;
    document.removeEventListener('interlude:snapshot', onSnapshot);
    delete (window as unknown as { __exec?: unknown }).__exec;
    window.clearTimeout(idle);
    window.clearTimeout(primeIdle);
    window.removeEventListener('pointermove', lightAim);
    cancelAnimationFrame(light.raf);
    io.disconnect();
    tl?.kill();
    stepper.destroy();
    mainEl.removeEventListener('focusin', onFocus);
    ScrollTrigger.removeEventListener('refreshInit', onRefreshInit);
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    st.kill();
    titleFade?.scrollTrigger?.kill();
    titleFade?.kill();
    sceneTitle.style.opacity = '';
    fade.detach();
    showDom(null);
    away.disconnect();
    drop?.destroy();
    stage?.destroy();
    section.classList.remove('is-sequenced', 'pin-grid', 'pin-stage');
    section.style.removeProperty('--pin-d');
    section.style.removeProperty('--scene-h');
    scene.style.removeProperty('--scene-chrome');
    sceneHead.classList.remove('is-waiting');
    sceneTitle.classList.remove('is-away');
    mainEl.classList.remove('is-ahead', 'is-on', 'is-behind');
    cards.forEach((c) => c.notes.forEach((el) => el.classList.remove('is-ahead', 'is-on', 'is-behind', 'is-solved')));
    ticks.forEach((el) => el?.classList.remove('is-done', 'is-current'));
  };
}
