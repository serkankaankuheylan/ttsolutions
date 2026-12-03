/**
 * The six service objects (TASARIM.md 10.2) and the emblem structure (12.1): one idea each, built on the platform
 * every scene of the site shares and drawn by the same engine (stage.ts `objects`). The shelf (8.4), the catalogue
 * (9.1), the service pages' hero and closing (10.1), the menu panel's window (7.1) and About (12.1) all show them.
 *
 * An object is a choreography: `at(t)` is what it draws at a time of its signature (t ≥ sig: at rest), as marks
 * (scene/marks.ts) in px of the shared stage. Every placement is built from the platform's measured top face
 * (scenes.ts FACE) and the parts' measured corners (object-kit.ts, site/scripts/make-object-kit.py), so what is
 * meant to stand “at the corner”, “on top of” or “in the middle of” something does so exactly.
 * Three states (10.2): unresolved (the completed picture seen through the dot lattice: the closed compartment of the
 * shelf, the menu panel), start (t = 0) and complete (t ≥ sig). Motion is computed where it is physical (the drop
 * uses the very trajectory of the sphere's drop into “Built for execution”, drop.ts `path`), and otherwise rides the
 * approved gathering curve (smootherstep of time to the 0.75: a still start, a quick rise, a long soft landing).
 */
import { FACE, RISE } from './scenes';
import { FRONT_ANGLE, BAND } from './transitions';
import { OBJECT_KIT } from './object-kit';
import { KIT } from './kit';
import { path as dropPath, give as dropGive, RING } from './drop';
import type { Base, Diamond, Mark, ObjFrame, P2, RGB } from './marks';

/** a square on the platform is drawn this flat (half depth / half width of the platform's top face) */
export const RATIO = FACE.b / FACE.a;
/** the site's tempo (tokens.css --tempo): the calm loops beat with it */
export const TEMPO = 5.6;

export interface ObjectDef {
  id: string;
  code: string;
  /** the idea's name (TASARIM.md 10.2, 12.1), for the review page */
  idea: string;
  /** the object's light in the cool arc (10.2: “vurgu ışığı serin yay içinde birkaç derece kendi tonuna kayar”) */
  tone: RGB;
  /**
   * The closer frame of its unresolved picture (the shelf's closed compartment, ~170 px wide): the stage px [left,
   * right, top, bottom] that hold the object with a little of the platform around it, so that six such pictures side
   * by side tell their objects apart at a glance.
   */
  tight: [number, number, number, number];
  /**
   * The frame of the object at rest with its platform whole: the platform's outermost points and a little room
   * around them (the menu panel's window and the catalog, where the objects resolve straight into their rest: no
   * signature, so nothing needs room to fall or slide in). The same for all six (S—05's own platforms stand inside
   * it), so side by side they keep the family's one scale and one ground line. Without it, the closer frame.
   */
  whole?: [number, number, number, number];
  /** the rows of the stage the object is framed in (it may rise above the platform's picture: room for what falls) */
  frame: { top: number; bottom: number };
  /** s: the signature is over and everything is at rest */
  sig: number;
  /** s: the moment the object's label takes its step */
  step: number;
  /** what it draws at time t of its signature (t ≥ sig: at rest), and, at rest, `beat` s into its calm loop */
  at(t: number, beat?: number): ObjFrame;
  /** does the calm loop change anything at this time (otherwise nothing needs drawing) */
  beating(beat: number): boolean;
  /** a calm loop whose beats leave the parts elsewhere (S—04's notches): which of its rests stands at this time, 0 for
   *  the rest it is complete in. Between beats the canvas draws `at(sig, beat)` for any other; without it, at(sig) */
  rest?(beat: number): number;
  /** the parts it needs loaded (stage.objectsLoad) */
  needs: string[];
  /**
   * The light's sweep when it resolves the object (share of its way across the frame, as stage.ts's LEAD is for the
   * scenes): from where it reaches the object to where the dots behind it have merged over the object's last point.
   * The object's parts then set off in the very next frame: no still frame while the light crosses empty corners.
   */
  sweep: [number, number];
  /** where its label's line ends on it at rest (stage px), which side of it the label stands, its two figures; and
   *  (S—01) the height the label stands at before its step: it rises with the step to `at` */
  label?: { at: [number, number]; side: 'left' | 'right'; text: [string, string]; from?: number };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ramp = (a: number, b: number, x: number) => clamp01((x - a) / (b - a));
const smoother = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** the approved gathering curve (stage.ts stateOf): still at first, then quick, then a long soft landing */
const gather = (x: number) => smoother(Math.pow(clamp01(x), 0.75));
const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

/**
 * Where a point lies along the light's sweep across a frame (0 at the first corner, 1 at the last), the way the
 * lattice shader measures it (stage.ts FS_DOTS: the frame's own middle, the logo cut's normal). The light is let
 * in a little before the first point and runs until the dots behind it (BAND) have merged over the last one.
 */
const sweepOf = (frame: { top: number; bottom: number }, pts: [number, number][]): [number, number] => {
  const W = 1054;
  const H = frame.bottom - frame.top;
  const N = [Math.cos(FRONT_ANGLE), Math.sin(FRONT_ANGLE)];
  const ext = Math.abs(N[0]) * W + Math.abs(N[1]) * H;
  const tc = pts.map(([x, y]) => ((x - W / 2) * N[0] + (y - frame.top - H / 2) * N[1]) / ext + 0.5);
  return [Math.min(...tc) - 0.02, Math.max(...tc) + BAND['line-dots']];
};
/** each object's light: the cool arc from aqua to azure and the green end (10.2), as rgb 0..1 */
export const TONE = {
  s01: [0.17, 0.9, 0.84],
  s02: [0.22, 0.84, 0.96],
  s03: [0.36, 0.72, 1.0],
  s04: [0.12, 0.78, 0.8],
  s05: [0.62, 0.77, 0.95],
  s06: [0.3, 0.95, 0.68],
  emblem: [0.17, 0.9, 0.84],
} satisfies Record<string, RGB>;
/** where a beat of the calm loop is (s into the current tempo) */
const inBeat = (beat: number) => ((beat % TEMPO) + TEMPO) % TEMPO;
/**
 * A point on the platform's top face from its square's own coordinates: s along the back→right edge, t along the
 * back→left edge, 0..1 each (the centre at 0.5, 0.5). Straight lines in s or t run parallel to the platform's edges.
 */
const sq = (s: number, t: number): P2 => [FACE.cx + FACE.a * (s - t), FACE.cy - FACE.b + FACE.b * (s + t)];
/** a square of side λ (in the square's units) centred at (s, t), as a Diamond */
const sqd = (s: number, t: number, lam: number): Diamond => {
  const [cx, cy] = sq(s, t);
  return { cx, cy, hw: FACE.a * lam, hh: FACE.b * lam };
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const mix2 = (a: P2, b: P2, u: number): P2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** up by h px as drawn */
const up = (p: P2, h: number): P2 => [p[0], p[1] - h];
/** the platform's own top face (the glass every part stands on unless it stands on something else) */
const PLATFORM: Diamond = { cx: FACE.cx, cy: FACE.cy, hw: FACE.a, hh: FACE.b };
/** the family's frame: room above the platform's picture for what falls or rises */
const FAMILY_FRAME = { top: -120, bottom: 750 };

/** the platform's outermost points on the stage (its metal base included): every object stands on it */
const PLATFORM_HULL: [number, number][] = [
  [47, 360],
  [527, 90],
  [1007, 360],
  [528, 700],
];
/** ObjectDef.whole: the platform's hull with room around it, from the object's own top if it rises above the hull */
const WHOLE_ROOM = 12;
const wholeFrom = (top: number): [number, number, number, number] => [
  PLATFORM_HULL[0][0] - WHOLE_ROOM,
  PLATFORM_HULL[2][0] + WHOLE_ROOM,
  Math.min(PLATFORM_HULL[1][1] - WHOLE_ROOM, top),
  PLATFORM_HULL[3][1] + WHOLE_ROOM,
];

/* ---------------------------------------------------------------------------------------------------------------- */
/*  S—01 · 0-to-1 Startup Execution · “İlk kat”, the first floor                                                     */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * A dotted footprint lies on the platform: the outline of what does not exist yet. Four corner modules slide in and
 * lock into its four corners, a glass floor comes down onto them and its edge lights up; the sphere (the owner)
 * falls onto the middle of that floor like a heavy metal and stays. The label beside it takes one step: 0 → 1.
 * At rest the floor's edge beats with the site's tempo: a light rises from its front corner up both sides.
 *
 * Geometry (stage px; the platform's top face is centred at 527, 356):
 *  - the footprint is a square on the platform's centre, F from its centre to its left and right corners;
 *  - each post is a cube rebuilt to POST_E high, its outer corner exactly on a corner of the footprint and its two
 *    outer edges on the footprint's edges;
 *  - the floor's footprint is the footprint itself: its underside lies on the four posts' tops, corner on corner;
 *  - the sphere touches the floor's top face at its centre (TASARIM.md 0: “ortada” is the middle of the surface it
 *    stands on), its centre RISE × radius above that point.
 */
const F = 300;
const C: [number, number] = [FACE.cx, FACE.cy];
const FOOT: Diamond = { cx: C[0], cy: C[1], hw: F, hh: F * RATIO };
const POST_W = 128;
const POST_E = 104;
const P = POST_W / 2;
const SLAB = OBJECT_KIT.slab;
const SLAB_W = 2 * F;
/** the floor's own thickness as drawn, at this width (measured on its render: its upright edges) */
const SLAB_E = SLAB.drop * (SLAB_W / (SLAB.right[0] - SLAB.left[0]));
/** its top face, at rest */
const FLOOR: Diamond = { cx: C[0], cy: C[1] - POST_E - SLAB_E, hw: F, hh: F * RATIO };
/** the lit line lies on the glass's bevel, a hair inside its outer edge (the render's bright front edges lie this
 *  far below the outer ones: object-kit `bevel`) */
const BEVEL = SLAB.bevel * (SLAB_W / (SLAB.right[0] - SLAB.left[0]));
const LIT: Diamond = { cx: FLOOR.cx, cy: FLOOR.cy, hw: F - BEVEL / RATIO / 2, hh: F * RATIO - BEVEL / 2 };
/**
 * The sphere is to the floor what the approved arrival sphere is to the platform (254 on its 931 px face; owner,
 * 22 Nov 2026): 600 × 254 / 931 ≈ 164. Its top then stays clearly under the floor's back corner (16 px), which shows
 * behind it whole; a sphere whose top meets that corner reads as having a nub (the arrival's first 270 px did).
 */
const ORB = 164;

/** the four posts: where each locks (its footprint's middle) and where it lies at the start */
const corner = {
  back: [C[0], C[1] - F * RATIO],
  right: [C[0] + F, C[1]],
  front: [C[0], C[1] + F * RATIO],
  left: [C[0] - F, C[1]],
} as const;
const POSTS: { b: [number, number]; a: [number, number]; corner: readonly [number, number]; dep: number }[] = [
  // back to front (the gathering's wave); each comes from outside its corner, a little off its diagonal
  { b: [C[0], C[1] - (F - P) * RATIO], a: [C[0] + 58, C[1] - (F - P) * RATIO - 62], corner: corner.back, dep: 0 },
  { b: [C[0] - (F - P), C[1]], a: [C[0] - (F - P) - 112, C[1] - 30], corner: corner.left, dep: 0.03 },
  { b: [C[0] + (F - P), C[1]], a: [C[0] + (F - P) + 110, C[1] + 28], corner: corner.right, dep: 0.05 },
  { b: [C[0], C[1] + (F - P) * RATIO], a: [C[0] - 64, C[1] + (F - P) * RATIO + 58], corner: corner.front, dep: 0.08 },
];
const SLIDE = 0.55;
/** the floor comes down from this high over its place, and lands */
const SLAB_DEP = 0.3;
const SLAB_ARR = 0.78;
const SLAB_FROM = 92;
/** its edge lights up from the front corner to the back one */
const CHARGE = [0.78, 1.08] as const;
/** the sphere: when it starts to fall, from how high above the floor (px as drawn) */
const DROP_AT = 0.7;
const DROP_H = 150;
const FALL = dropPath(DROP_H, ORB);
/** the calm loop: one light up the edge per tempo, taking the same share of it as the hero's rail pulse */
const WAVE = 1.46;
const STEADY = 0.55;

function s01(t: number, beat?: number): ObjFrame {
  const marks: Mark[] = [];
  // the footprint: there until the floor stands on it
  const slabT = ramp(SLAB_DEP, SLAB_ARR, t);
  const dotsA = 0.85 * (1 - smoother(ramp(SLAB_ARR - 0.12, SLAB_ARR + 0.22, t)));
  if (dotsA > 0.005) marks.push({ k: 'dots', d: FOOT, pitch: 13, r: 2.3, a: dotsA, c: TONE.s01 });
  // where a post locks: a short light at the corner it locks into
  POSTS.forEach((pc) => {
    const arr = pc.dep + SLIDE;
    const lit = t >= arr ? 1 - ramp(arr, arr + 0.32, t) : 0;
    if (lit > 0) marks.push({ k: 'glow', x: pc.corner[0], y: pc.corner[1], rx: 30, ry: 30 * RATIO, a: 0.34 * lit * lit, c: TONE.s01 });
  });
  // the floor's shadow on the platform, sharper as it comes down
  const slabA = smoother(ramp(0, 0.36, slabT));
  const slabLift = POST_E + SLAB_FROM * (1 - gather(slabT));
  if (slabA > 0) {
    const air = (slabLift - POST_E) / SLAB_FROM;
    marks.push({ k: 'shade', d: { cx: C[0] + 10 + 14 * air, cy: C[1] + 8 + 8 * air, hw: F * 0.98, hh: F * 0.98 * RATIO }, soft: 22 + 30 * air, a: 0.4 * slabA * (1 - 0.45 * air) });
  }
  // the posts, back to front
  POSTS.forEach((pc, i) => {
    const m = gather(ramp(pc.dep, pc.dep + SLIDE, t));
    const dx = pc.b[0] - pc.a[0];
    const dy = pc.b[1] - pc.a[1];
    const len = Math.hypot(dx, dy);
    // a gentle bow, as the gathering's parts take
    const bow = 0.05 * len * Math.sin(Math.PI * m) * (i % 2 ? 1 : -1);
    const x = pc.a[0] + dx * m + (-dy / len) * bow;
    const y = pc.a[1] + dy * m + (dx / len) * bow * 0.6;
    // (a hair taller than the floor's height: its top is tucked under the glass, never a sliver of light between)
    marks.push({ k: 'cube', x, y, w: POST_W, e: POST_E + 1 });
  });
  // the sphere's fall (computed: gravity, a stiff slab, a fifth of its speed back). Under the blow the whole object
  // gives a few px on its mount and comes back, as the platform does under the drop into “Built for execution”
  const ft = t - DROP_AT;
  const dy = ft > FALL.t1 ? dropGive(FALL, ft) : 0;
  if (slabA > 0) {
    marks.push({ k: 'slab', x: C[0], y: C[1], w: SLAB_W, lift: slabLift, a: slabA });
    const charge = smoother(ramp(CHARGE[0], CHARGE[1], t));
    if (charge > 0) {
      let wave: [number, number, number] | undefined;
      if (beat !== undefined && t >= 1) {
        const w = (((beat % TEMPO) + TEMPO) % TEMPO) / WAVE;
        // a narrow light with a white-hot core runs from the front corner up both sides to the back one: as legible as
        // the hero's rail pulse (owner's review, 23 Nov 2026: the first, faint wave could not be told from rest)
        if (w < 1) wave = [-0.12 + 1.24 * easeInOut(w), 0.06, 1.35 * Math.sin(Math.PI * w)];
      }
      marks.push({ k: 'edge', d: LIT, a: STEADY, charge, head: charge < 1 ? 1 : 0, wave, c: TONE.s01 });
    }
  }
  if (ft >= 0) {
    const lift = ft < FALL.end ? FALL.lift(ft) : 0;
    const a = smoother(ramp(0, 0.07, ft));
    const at: [number, number] = [FLOOR.cx, FLOOR.cy];
    marks.push({ k: 'contact', x: at[0], y: at[1], w: ORB, lift, a });
    if (ft >= FALL.t1 && ft < FALL.t1 + RING) marks.push({ k: 'ring', x: at[0], y: at[1], w: ORB, u: (ft - FALL.t1) / RING, c: TONE.s01 });
    marks.push({ k: 'sphere', x: at[0], y: at[1], w: ORB, lift, a, live: ft >= FALL.end, on: FLOOR });
  }
  return { marks, dy };
}

const S01_FRAME = { top: -120, bottom: 750 };
/** the highest point the start shows: the back module's top face, where it lies before it slides in */
const S01_HIGH: [number, number] = [POSTS[0].a[0], POSTS[0].a[1] - POST_E - P * RATIO];
const S01: ObjectDef = {
  id: 's01',
  code: 'S—01',
  idea: 'İlk kat · the first floor',
  tone: TONE.s01,
  tight: [176, 878, 40, 590],
  whole: wholeFrom(40),
  frame: S01_FRAME,
  sweep: sweepOf(S01_FRAME, [...PLATFORM_HULL, S01_HIGH]),
  sig: DROP_AT + FALL.t1 + RING,
  step: DROP_AT + FALL.t1,
  at: s01,
  beating: (beat) => (((beat % TEMPO) + TEMPO) % TEMPO) < WAVE + 0.05,
  needs: ['post', 'slab', 'sphere'],
  // the label stands to the left, as the hero's labels do. 0: its line ends on the footprint's left corner, on the
  // ground; with its step it rises one storey, to the same corner of the floor: 1 (ground floor 0, first floor 1).
  // TASLAK (TASARIM.md §19, 36): “0 → 1” is new short text, read from the service's name “0-to-1 Startup Execution”
  label: { at: [FLOOR.cx - FLOOR.hw, FLOOR.cy], side: 'left', text: ['0', '1'], from: FOOT.cy },
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  S—02 · Virtual CTO & IT Advisory · “Pusula”, the compass                                                       */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * A ring rail lies on the platform's glass: its metal band, lit along its top as a rail (the hero's rails' light), and
 * at one point of it the direction mark: a brighter arc of the rail, an index across the band out onto the glass, and
 * a pool of light there. The steel sphere, let go on the ring's near left, swings along it like a damped pendulum
 * (computed: a damped oscillator released from rest), each swing narrower, and comes to rest on the mark; a single line
 * of light reaches from the centre to it. Technical direction and balance. At rest the direction line beats with the
 * tempo: a light runs from the centre out to the sphere.
 *
 * Geometry: the ring is a circle on the glass, centred on the platform's centre (its middle line measured on its
 * render and laid down on the platform's flattening: object-kit.ts parts['part-ring']); the mark lies on the ring's
 * near right (50° from its right end towards the viewer), so the sphere at rest stands wholly within the platform's
 * face, and every swing stays on the ring's near side (the pendulum hangs towards the viewer, as down is drawn here);
 * the sphere touches the ring's band at the angle it has come to.
 */
const S02_R = 272;
const ringAt = (phi: number, rad = S02_R): P2 => [FACE.cx + rad * Math.cos(phi), FACE.cy + rad * RATIO * Math.sin(phi)];
/** the band's top lies this far above the glass (px as drawn): where the sphere touches it */
const S02_BAND = 4;
const S02_ORB = 136;
/** the direction: the ring's near right (angle on the ring's own circle, as drawn: 0 its right end, +π/2 its near side) */
const S02_DIR = (50 * Math.PI) / 180;
const S02_AMP = (80 * Math.PI) / 180;
const S02_WN = (2 * Math.PI) / 0.62;
const S02_Z = 0.4;
/** the damped swing, released from rest at S02_AMP from the mark (radians away from it) */
const swing = (t: number) => {
  if (t <= 0) return S02_AMP;
  const wd = S02_WN * Math.sqrt(1 - S02_Z * S02_Z);
  const x = S02_AMP * Math.exp(-S02_Z * S02_WN * t) * (Math.cos(wd * t) + (S02_Z / Math.sqrt(1 - S02_Z * S02_Z)) * Math.sin(wd * t));
  return Math.abs(x) < 0.003 && t > 0.9 ? 0 : x;
};
const S02_LINE: [number, number] = [0.7, 1.02];
const S02_SIG = 1.28;
/** the direction mark: the arc's half width, and the index from inside the band out onto the glass */
const S02_ARC = (17 * Math.PI) / 180;
const S02_INDEX: [number, number] = [S02_R - 20, S02_R + 62];

function s02(t: number, beat?: number): ObjFrame {
  const c = TONE.s02;
  const marks: Mark[] = [];
  const phi = S02_DIR + swing(t);
  const settled = smoother(ramp(0.95, 1.2, t));
  marks.push({ k: 'part', name: 'part-ring', x: FACE.cx, y: FACE.cy, w: 2 * S02_R });
  // the rail's light along the band's top, and the mark: a brighter arc of it
  marks.push({ k: 'oval', x: FACE.cx, y: FACE.cy - S02_BAND, rx: S02_R, ry: S02_R * RATIO, alpha: 1, base: 0.52, core: 2.9, soft: 6.5, rail: 0.5, mark: [S02_DIR, S02_ARC, 0.75 + 0.3 * settled], c });
  // the index across the band, out onto the glass, and its pool of light
  const pool = ringAt(S02_DIR, S02_R + 44);
  marks.push({ k: 'glow', x: pool[0], y: pool[1], rx: 42, ry: 42 * RATIO, a: 0.44 + 0.26 * settled, c });
  marks.push({ k: 'line', a: up(ringAt(S02_DIR, S02_INDEX[0]), S02_BAND), b: ringAt(S02_DIR, S02_INDEX[1]), alpha: 0.95, core: 2.6, soft: 6, rail: 0.7, glow: 0.45, c });
  // the centre and the line of light out to the sphere's foot
  const foot = ringAt(phi);
  const grow = smoother(ramp(S02_LINE[0], S02_LINE[1], t));
  marks.push({ k: 'glow', x: FACE.cx, y: FACE.cy, rx: 11, ry: 11 * RATIO, a: 0.3 + 0.6 * grow, c });
  if (grow > 0) {
    let pulse: [number, number, number] | undefined;
    if (beat !== undefined && t >= S02_SIG) {
      const w = inBeat(beat) / WAVE;
      if (w < 1) pulse = [-0.1 + 1.2 * easeInOut(w), 0.07, 1.4 * Math.sin(Math.PI * w)];
    }
    marks.push({ k: 'line', a: [FACE.cx, FACE.cy], b: foot, alpha: 0.7, upto: grow, pulse, core: 2.2, soft: 5.5, rail: 0.4, c });
  }
  const touch = up(foot, S02_BAND);
  marks.push({ k: 'contact', x: touch[0], y: touch[1] + S02_BAND, w: S02_ORB });
  marks.push({ k: 'sphere', x: touch[0], y: touch[1], w: S02_ORB, live: t >= S02_SIG, on: PLATFORM });
  return { marks };
}

const S02: ObjectDef = {
  id: 's02',
  code: 'S—02',
  idea: 'Pusula · the compass',
  tone: TONE.s02,
  tight: [200, 854, 150, 600],
  whole: wholeFrom(150),
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, [...PLATFORM_HULL, up(ringAt(S02_DIR + S02_AMP), S02_ORB * 1.9)]),
  sig: S02_SIG,
  step: 1.0,
  at: s02,
  beating: (beat) => inBeat(beat) < WAVE + 0.05,
  needs: ['part-ring', 'sphere'],
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  S—03 · Strategic Growth & Market Entry · “Geçit”, the gate                                                      */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * Three gate frames of the family's metal stand side by side near the platform's far edge: three candidate markets,
 * not decided yet, so seen through the dot lattice (the site's own “not resolved yet”). The sphere waits at the near
 * side. A light passes over the three; where it passes over one of them, that one resolves into a real frame (its dots
 * grow together behind the light), standing on the glass with its shade and its image in it, and its inner edge
 * lights up; a route rail of light is drawn from the sphere to that gate, the sphere runs along it and stops on its
 * threshold. Choosing the right segment and entering it. At rest the chosen gate's light beats with the tempo: a light
 * runs up its left post, along under its lintel and down its right post.
 *
 * Geometry: the gates stand on the line t = 0.24 (parallel to the back-right edge), at s = 0.195, 0.5 and 0.805, each
 * 0.27 of the square wide (make-object-kit.py GATE: one frame rendered from its own sizes, moved along s); the route
 * runs along the platform's own axes (an L: along s, then along t into the gate), and the sphere stops with its foot on
 * the middle of the chosen gate's threshold, clear of both posts.
 */
const GK = OBJECT_KIT.gate;
const S03_TG = GK.t;
const S03_GW = GK.w;
const S03_GS = [0.5 - (S03_GW + 0.035), 0.5, 0.5 + (S03_GW + 0.035)];
const S03_PICK = 1;
const S03_ORB = 124;
const S03_A: [number, number] = [0.84, 0.8];
const S03_LIGHT: [number, number] = [0.04, 0.56];
/** a gate's threshold middle (its picture's anchor) */
const gateAt = (g: number): P2 => sq(S03_GS[g], S03_TG);
/** a gate's corners on its front face (base left, top left, top right, base right): its outline or its opening's */
const gate = (g: number, which: 'outer' | 'inner' = 'outer'): [P2, P2, P2, P2] => {
  const [ax, ay] = gateAt(g);
  return GK[which].map(([dx, dy]) => [ax + dx, ay + dy] as P2) as [P2, P2, P2, P2];
};
/** the route: from the sphere's place along s to under the chosen gate, then along t into it */
const S03_ROUTE: P2[] = [sq(S03_A[0], S03_A[1]), sq(S03_GS[S03_PICK], S03_A[1]), gateAt(S03_PICK)];
const S03_LEN = [Math.hypot(S03_ROUTE[1][0] - S03_ROUTE[0][0], S03_ROUTE[1][1] - S03_ROUTE[0][1]), Math.hypot(S03_ROUTE[2][0] - S03_ROUTE[1][0], S03_ROUTE[2][1] - S03_ROUTE[1][1])];
const routeAt = (u: number): P2 => {
  const d = u * (S03_LEN[0] + S03_LEN[1]);
  return d <= S03_LEN[0] ? mix2(S03_ROUTE[0], S03_ROUTE[1], d / S03_LEN[0]) : mix2(S03_ROUTE[1], S03_ROUTE[2], (d - S03_LEN[0]) / S03_LEN[1]);
};
/** the passing light's place along s at a time, and its x on the stage */
const lightS = (t: number) => 0.02 + 0.96 * easeInOut(ramp(S03_LIGHT[0], S03_LIGHT[1], t));
/** when the light has passed a place along s */
const passedAt = (s: number) => {
  // invert lightS by bisection (it rises monotonically)
  let lo = S03_LIGHT[0];
  let hi = S03_LIGHT[1];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (lightS(mid) < s) lo = mid;
    else hi = mid;
  }
  return hi;
};
/** the chosen gate is whole once the light has passed its right post */
const S03_WHOLE = passedAt(S03_GS[S03_PICK] + S03_GW / 2 + 0.03);
const S03_DRAW: [number, number] = [S03_WHOLE - 0.02, S03_WHOLE + 0.26];
const S03_RUN: [number, number] = [S03_WHOLE + 0.08, S03_WHOLE + 0.86];
const S03_SIG = S03_RUN[1] + 0.2;
/** the candidates' dots (the site's “not resolved yet”) */
const S03_DOT = 0.3;

function s03(t: number, beat?: number): ObjFrame {
  const c = TONE.s03;
  const marks: Mark[] = [];
  const lu = ramp(S03_LIGHT[0], S03_LIGHT[1], t);
  const ls = lightS(t);
  const lightOn = Math.sin(Math.PI * lu);
  const lx = sq(ls, S03_TG)[0];
  // the chosen gate: resolved where the light has passed (its dots grown together on the light's left)
  const whole = t >= S03_WHOLE;
  const pickA = gateAt(S03_PICK);
  const gw = OBJECT_KIT.parts['part-gate'].span;
  const grow: [number, number] | undefined = whole ? undefined : [lx - 30, lx - 4];
  const real = whole ? 1 : smoother(ramp(pickA[0] - gw / 2, pickA[0] + gw / 2, lx));
  // its image in the glass and its shade, as it becomes real
  if (real > 0) marks.push({ k: 'part', name: 'part-gate-glass', x: pickA[0], y: pickA[1], w: gw, a: real, dot: whole ? undefined : S03_DOT, grow, glass: PLATFORM });
  // the route rail of light, drawn from the sphere to the gate (on the glass, under the frames)
  const drawn = smoother(ramp(S03_DRAW[0], S03_DRAW[1], t));
  if (drawn > 0) {
    const d = drawn * (S03_LEN[0] + S03_LEN[1]);
    const legs: [P2, P2, number][] = [[S03_ROUTE[0], S03_ROUTE[1], Math.min(1, d / S03_LEN[0])]];
    if (d > S03_LEN[0]) legs.push([S03_ROUTE[1], S03_ROUTE[2], (d - S03_LEN[0]) / S03_LEN[1]]);
    legs.forEach(([a, b, upto]) => {
      marks.push({ k: 'band', a, b: mix2(a, b, upto), soft: 12, alpha: 0.16, c });
      marks.push({ k: 'line', a, b, alpha: 0.95, upto, core: 3.4, soft: 7.5, rail: 0.55, glow: 0.5, c });
    });
  }
  // the three frames, back to front (s rising)
  S03_GS.forEach((gs, g) => {
    const at = gateAt(g);
    if (g === S03_PICK) {
      marks.push({ k: 'part', name: 'part-gate', x: at[0], y: at[1], w: gw, dot: whole ? undefined : S03_DOT, grow });
      if (real < 1) {
        const [bl, tl, tr, br] = gate(g);
        [[bl, tl], [tl, tr], [tr, br]].forEach(([p0, p1]) => marks.push({ k: 'dline', a: p0, b: p1, pitch: 8.5, r: 1.9, alpha: 0.62 * (1 - real), c }));
      }
      return;
    }
    // a candidate: the frame still dots, its outline a dotted line of light (TASARIM.md 10.2: “başta noktalı
    // çizgiyle”), a little brighter while the light is on it
    const near = Math.max(0, 1 - Math.abs(ls - gs) / 0.14) * lightOn;
    marks.push({ k: 'part', name: 'part-gate', x: at[0], y: at[1], w: gw, dot: S03_DOT + 0.06 * near, a: 0.78 + 0.22 * near });
    const [bl, tl, tr, br] = gate(g);
    const da = 0.62 + 0.38 * near;
    [[bl, tl], [tl, tr], [tr, br]].forEach(([p0, p1]) => marks.push({ k: 'dline', a: p0, b: p1, pitch: 8.5, r: 1.9, alpha: da, c }));
  });
  // the chosen one's inner edge lights up, from its threshold up both posts and along under its lintel
  const lit = smoother(ramp(S03_WHOLE - 0.1, S03_WHOLE + 0.22, t));
  if (lit > 0) {
    const [bl, tl, tr, br] = gate(S03_PICK, 'inner');
    let pulse: [number, number, number] | undefined;
    if (beat !== undefined && t >= S03_SIG) {
      const w = inBeat(beat) / WAVE;
      if (w < 1) pulse = [-0.08 + 1.16 * easeInOut(w), 0.06, 1.4 * Math.sin(Math.PI * w)];
    }
    // the pulse runs up the left post (0..1/3), along under the lintel (1/3..2/3) and down the right post
    const part = (k: number): [number, number, number] | undefined => (pulse ? [pulse[0] * 3 - k, pulse[1] * 3, pulse[2]] : undefined);
    const p2 = part(2);
    marks.push({ k: 'band', a: bl, b: br, soft: 7, alpha: 0.3 * lit, c });
    marks.push({ k: 'line', a: bl, b: tl, alpha: 0.9, upto: lit, pulse: part(0), core: 1.9, soft: 5, rail: 0.35, c });
    marks.push({ k: 'line', a: tl, b: tr, alpha: 0.9, upto: smoother(ramp(0.5, 1, lit)), pulse: part(1), core: 1.9, soft: 5, rail: 0.35, c });
    marks.push({ k: 'line', a: br, b: tr, alpha: 0.9, upto: lit, pulse: p2 ? [1 - p2[0], p2[1], p2[2]] : undefined, core: 1.9, soft: 5, rail: 0.35, c });
  }
  // the light passing over the frames: an upright line in their plane
  if (lightOn > 0.01) {
    const foot = sq(ls, S03_TG);
    marks.push({ k: 'band', a: up(foot, -8), b: up(foot, GK.h + 40), soft: 16, alpha: 0.16 * lightOn, c });
    marks.push({ k: 'line', a: up(foot, -8), b: up(foot, GK.h + 40), alpha: 0.92 * lightOn, core: 1.6, soft: 5.5, rail: 0.6, c: [0.75, 0.9, 1] });
  }
  // the sphere runs along the rail and stops on the threshold
  const at = routeAt(gather(ramp(S03_RUN[0], S03_RUN[1], t)));
  const arrived = ramp(S03_RUN[1] - 0.05, S03_RUN[1] + 0.25, t);
  if (arrived > 0 && arrived < 1) marks.push({ k: 'glow', x: at[0], y: at[1], rx: 60, ry: 60 * RATIO, a: 0.45 * Math.sin(Math.PI * arrived), c });
  marks.push({ k: 'contact', x: at[0], y: at[1], w: S03_ORB });
  marks.push({ k: 'sphere', x: at[0], y: at[1], w: S03_ORB, live: t >= S03_SIG, on: PLATFORM });
  return { marks };
}

const S03: ObjectDef = {
  id: 's03',
  code: 'S—03',
  idea: 'Geçit · the gate',
  tone: TONE.s03,
  tight: [150, 904, 20, 580],
  whole: wholeFrom(-75),
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, [...PLATFORM_HULL, ...gate(0).slice(1, 3), ...gate(2).slice(1, 3)]),
  sig: S03_SIG,
  step: S03_RUN[1],
  at: s03,
  beating: (beat) => inBeat(beat) < WAVE + 0.05,
  needs: ['part-gate', 'part-gate-glass', 'sphere'],
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  S—04 · Project Management Office (PMO) · “Eşzaman”, one rhythm                                                  */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * Three parallel channels in the platform's glass, one block in each, the blocks out of step at first. A light bar
 * across the channels runs from the back to the front, and as it passes the three blocks come into line at once.
 * At rest, on every beat of the tempo, the three move on together by one notch (three notches, then back to the
 * first: a week's cadence), a light running down the channels with them: one rhythm. No sphere in this object.
 *
 * Geometry: the channels run along s (parallel to the back-right edge) at t = 0.2, 0.5, 0.8, from s = 0.06 to 0.94;
 * each block's footprint is centred on its channel; they line up across the channels at s = 0.5 (a line parallel to
 * the platform's other edges), the notches 0.11 apart.
 */
const S04_T = [0.2, 0.5, 0.8];
const S04_S: [number, number] = [0.06, 0.94];
const S04_START = [0.27, 0.66, 0.41];
const S04_LINE = 0.5;
const S04_NOTCH = 0.11;
const S04_BW = 168;
const S04_BE = 112;
const S04_BAR: [number, number] = [0.0, 0.8];
const S04_GLIDE: [number, number] = [0.42, 0.98];
const S04_SIG = 1.18;
/** the bar's place along s at a time */
const barAt = (t: number) => 0.03 + 0.94 * easeInOut(ramp(S04_BAR[0], S04_BAR[1], t));

function s04(t: number, beat?: number): ObjFrame {
  const c = TONE.s04;
  const marks: Mark[] = [];
  // the channels: a groove (a soft dark band), its rail of light, and the notches on it
  let move = 0;
  let pulse: [number, number, number] | undefined;
  if (beat !== undefined && t >= S04_SIG) {
    const k = Math.floor(beat / TEMPO) % 3;
    const ph = inBeat(beat);
    // three steps forward, then back to the first notch in one glide
    const notch = k < 2 ? k + gather(ramp(0, 0.55, ph)) : 2 * (1 - gather(ramp(0, 0.8, ph)));
    const w = ph / 1.2;
    if (w < 1) pulse = [-0.1 + 1.2 * easeInOut(w), 0.05, 1.3 * Math.sin(Math.PI * w)];
    move = notch * S04_NOTCH;
  }
  const lineLit = smoother(ramp(S04_GLIDE[1] - 0.1, S04_GLIDE[1] + 0.15, t));
  S04_T.forEach((tc) => {
    const a = sq(S04_S[0], tc);
    const b = sq(S04_S[1], tc);
    marks.push({ k: 'band', a, b, soft: 9, alpha: 0.62 });
    marks.push({ k: 'line', a, b, alpha: 0.3 + 0.36 * lineLit, pulse, core: 2.1, soft: 4.6, rail: 0.35, c });
    // the notches: points of light on the rail (a cross would be the plus sign the site gave up)
    [0, 1, 2].forEach((n) => {
      const [nx, ny] = sq(S04_LINE + n * S04_NOTCH, tc);
      marks.push({ k: 'glow', x: nx, y: ny, rx: 7, ry: 7 * RATIO, a: 0.5 + 0.35 * lineLit, c });
    });
  });
  // the bar
  const bu = ramp(S04_BAR[0], S04_BAR[1], t);
  const barOn = Math.sin(Math.PI * bu);
  if (barOn > 0.01) {
    const sb = barAt(t);
    marks.push({ k: 'band', a: sq(sb, 0.08), b: sq(sb, 0.92), soft: 14, alpha: 0.2 * barOn, c });
    marks.push({ k: 'line', a: sq(sb, 0.08), b: sq(sb, 0.92), alpha: 0.95 * barOn, core: 2, soft: 5.5, rail: 0.6, c: [0.7, 1, 0.98] });
  }
  // the blocks, back to front (the channel furthest back first)
  const g = gather(ramp(S04_GLIDE[0], S04_GLIDE[1], t));
  const glowA = ramp(S04_GLIDE[1] - 0.02, S04_GLIDE[1] + 0.12, t);
  S04_T.forEach((tc, i) => {
    const sNow = lerp(S04_START[i], S04_LINE, g) + move;
    const [x, y] = sq(sNow, tc);
    marks.push({ k: 'cube', x, y, w: S04_BW, e: S04_BE, glow: glowA > 0 ? 0.25 + 0.75 * Math.sin((Math.PI / 2) * glowA) * (1 - 0.45 * ramp(0.12, 0.6, t - S04_GLIDE[1])) : 0, c });
  });
  return { marks };
}

const S04: ObjectDef = {
  id: 's04',
  code: 'S—04',
  idea: 'Eşzaman · one rhythm',
  tone: TONE.s04,
  tight: [150, 904, 120, 600],
  whole: wholeFrom(120),
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, PLATFORM_HULL),
  sig: S04_SIG,
  step: S04_GLIDE[1],
  at: s04,
  beating: (beat) => inBeat(beat) < 1.25,
  // between beats the blocks stand on the notch the last beat brought them to (one, two, then the first again)
  rest: (beat) => (Math.floor(beat / TEMPO) + 1) % 3,
  needs: ['post'],
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  S—05 · Corporate Representation & Proxy · “İkiz”, the twin                                                       */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * Two small platforms with a gap between them; the steel sphere stands on the near one. A thin line of light is drawn
 * across the gap; on the far platform the sphere's glass twin resolves out of the dot lattice; then glass documents
 * flow back from there, one after another, to stand beside the sphere: each a glass sheet with a few lines of light
 * on it, the latest report. Being present where it matters, and reporting back: “Be present where it matters, without
 * being everywhere.” At rest, on every beat, the next document comes back and takes the last one's place.
 *
 * Geometry: the two are the one platform's picture at half its size (TASARIM.md 0: every scene shares it), centred at
 * s = 0.5 and t = 0.84 / 0.16 of the big square, so their facing edges run parallel with a gap of 0.18 between them;
 * each sphere touches the middle of its platform's glass, and the line runs from one middle to the other. A document
 * leaves from beside the twin (s = 0.68) and lands on the near platform at the sphere's near right, on the same s,
 * standing upright with its face along t (card 3's glass sheet), clear of the sphere.
 */
const S05_SC = 0.5;
const S05_NEAR = sq(0.5, 0.84);
const S05_FAR = sq(0.5, 0.16);
const S05_BASES: Base[] = [
  { x: S05_FAR[0], y: S05_FAR[1], s: S05_SC },
  { x: S05_NEAR[0], y: S05_NEAR[1], s: S05_SC },
];
const faceOf = (p: P2): Diamond => ({ cx: p[0], cy: p[1], hw: FACE.a * S05_SC, hh: FACE.b * S05_SC });
/** the sphere as it stands on the arrival picture, at the half platform's size */
const S05_ORB = 127;
const S05_LINE: [number, number] = [0.0, 0.32];
const S05_TWIN: [number, number] = [0.1, 0.5];
const S05_DOCS = [0.4, 0.56, 0.72];
const S05_TRIP = 0.6;
const S05_SIG = S05_DOCS[2] + S05_TRIP;
const S05_DOC_W = 96;
/** where a document leaves from (beside the twin) and where it stands (beside the sphere) */
const S05_FROM = sq(0.68, 0.18);
const S05_REST = sq(0.68, 0.78);
/** a beat's document: how long its trip is, and how long the one it replaces takes to go */
const S05_BEAT_TRIP = 1.1;
const S05_GIVE = 0.3;
const PK = KIT.panel;
/** a document at u of its trip (0 leaving, 1 standing), as marks: the sheet and its lines of light */
const docMarks = (u: number, a: number): Mark[] => {
  if (a <= 0.003) return [];
  const m = smoother(u);
  const p = mix2(S05_FROM, S05_REST, m);
  const lift = 46 * Math.sin(Math.PI * m) * (1 - 0.2 * m);
  const out: Mark[] = [{ k: 'panel', x: p[0], y: p[1], w: S05_DOC_W, lift, a, glow: 1, c: TONE.s05 }];
  // its lines: parallel to the sheet's top edge, on its face (card 3's sheet, as drawn by stage.ts drawPiece)
  const s = S05_DOC_W / (PK.right - PK.left);
  const ax = (PK.left + PK.right) / 2;
  const ay = (PK.bl + PK.br) / 2;
  const top = (xs: number) => PK.tl + ((PK.tr - PK.tl) * (xs - PK.left)) / (PK.right - PK.left);
  const bot = (xs: number) => PK.bl + ((PK.br - PK.bl) * (xs - PK.left)) / (PK.right - PK.left);
  const at = (fx: number, fy: number): P2 => {
    const xs = PK.left + fx * (PK.right - PK.left);
    const ys = top(xs) + PK.face + fy * (bot(xs) - top(xs) - PK.face);
    return [p[0] + (xs - ax) * s, p[1] - lift + (ys - ay) * s];
  };
  [
    [0.16, 0.2, 0.84],
    [0.16, 0.4, 0.74],
    [0.16, 0.6, 0.58],
  ].forEach(([x0, y, x1]) => out.push({ k: 'line', a: at(x0, y), b: at(x1, y), alpha: 0.62 * a, core: 1.3, soft: 2.4, c: [0.82, 0.9, 1] }));
  return out;
};

function s05(t: number, beat?: number): ObjFrame {
  const c = TONE.s05;
  const marks: Mark[] = [];
  const drawn = smoother(ramp(S05_LINE[0], S05_LINE[1], t));
  if (drawn > 0) marks.push({ k: 'line', a: S05_NEAR, b: S05_FAR, alpha: 0.7, upto: drawn, core: 1.8, soft: 5, rail: 0.35, c });
  // the twin, out of the dot lattice on the far platform
  const twin = ramp(S05_TWIN[0], S05_TWIN[1], t);
  if (twin > 0) {
    marks.push({ k: 'contact', x: S05_FAR[0], y: S05_FAR[1], w: S05_ORB, a: 0.6 * smoother(twin) });
    // its dots grow at an even pace from the first moment, so the resolve never stands still
    const grown = twin;
    marks.push({ k: 'sphere', x: S05_FAR[0], y: S05_FAR[1], w: S05_ORB, glass: true, dot: twin >= 1 ? undefined : 0.02 + 0.8 * grown });
    if (twin < 1) marks.push({ k: 'glow', x: S05_FAR[0], y: S05_FAR[1], rx: 70, ry: 70 * RATIO, a: 0.35 * Math.sin(Math.PI * twin), c });
    // where it forms, a ring of light runs out over its glass (the drop's own light, TASARIM.md 4.2)
    const ru = ramp(S05_TWIN[0] + 0.12, S05_TWIN[1] + 0.3, t);
    if (ru > 0 && ru < 1) marks.push({ k: 'ring', x: S05_FAR[0], y: S05_FAR[1], w: S05_ORB, u: ru, c });
  }
  // the documents: (u of the trip, how present), the ones still to come back drawn last (nearer as they come)
  const docs: [number, number][] = [];
  const appear = (u: number) => smoother(ramp(0, 0.14, u));
  S05_DOCS.forEach((d0, k) => {
    const u = (t - d0) / S05_TRIP;
    if (u <= 0) return;
    // a landed document stands until the next one lands, then goes (the last one stays)
    const gone = k < S05_DOCS.length - 1 ? smoother(ramp(S05_DOCS[k + 1] + S05_TRIP, S05_DOCS[k + 1] + S05_TRIP + S05_GIVE, t)) : 0;
    docs.push([Math.min(1, u), appear(u) * (1 - gone)]);
  });
  if (beat !== undefined && t >= S05_SIG) {
    // at rest: the last one stands; each beat the next comes back and takes its place. What gives way is what stood
    // before the beat (before the first one: the signature's own last documents, as the rest showed them); the new one
    // stands to the beat's end and on through the rest after it (S05.rest), so no beat starts or ends on a jump
    const ph = inBeat(beat);
    const u = ph / S05_BEAT_TRIP;
    const gone = smoother(ramp(S05_BEAT_TRIP, S05_BEAT_TRIP + S05_GIVE, ph));
    if (beat >= TEMPO) {
      docs.length = 0;
      docs.push([1, 1]);
    }
    docs.forEach((d) => (d[1] *= 1 - gone));
    if (u > 0) docs.push([Math.min(1, u), appear(u)]);
  }
  // the sphere first, then what stands in front of it (the document stands nearer than the sphere's foot)
  marks.push({ k: 'contact', x: S05_NEAR[0], y: S05_NEAR[1], w: S05_ORB });
  marks.push({ k: 'sphere', x: S05_NEAR[0], y: S05_NEAR[1], w: S05_ORB, live: t >= S05_SIG, on: faceOf(S05_NEAR) });
  docs.forEach(([u, a]) => marks.push(...docMarks(u, a)));
  return { marks, bases: S05_BASES };
}

const S05: ObjectDef = {
  id: 's05',
  code: 'S—05',
  idea: 'İkiz · the twin',
  tone: TONE.s05,
  tight: [140, 914, 60, 610],
  whole: wholeFrom(60),
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, [
    [S05_NEAR[0] - FACE.a * S05_SC - 16, S05_NEAR[1]],
    [S05_NEAR[0], S05_NEAR[1] + (700 - FACE.cy) * S05_SC],
    [S05_FAR[0] + FACE.a * S05_SC + 16, S05_FAR[1]],
    [S05_FAR[0], S05_FAR[1] - FACE.b * S05_SC - S05_ORB * 1.9],
  ]),
  sig: S05_SIG,
  step: S05_TWIN[1],
  at: s05,
  beating: (beat) => inBeat(beat) < S05_BEAT_TRIP + S05_GIVE + 0.05,
  // after a beat the one document it brought stands (the signature's rest has its last ones over each other)
  rest: () => 1,
  needs: ['sphere', 'glass', 'panel', 'base'],
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  S—06 · Digital Transformation & Sustainability · “Yeniden diziliş”, rebuilt in stages                          */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * A monolithic, dark, old block. It does not shatter at once: its top slice lifts, slides to its new place beside it
 * and turns to glass, then the next one. In the end, in the old block's stead, a low and orderly structure of glass
 * layers stands on the platform's middle. “realistic, staged progress rather than risky ‘big rebuilds’”. At rest a
 * light circles each new layer's edge in a closed loop (sustainability). No sphere in this object.
 *
 * Geometry: the old block stands at the platform's back left (s = 0.13, t = 0.6), 220 px wide, four slices of 56 px;
 * the new structure on the platform's centre, four glass layers 460 px wide and 20 px thick (the floor's own glass,
 * made that thick: make-object-kit.py `thicken`, so a layer is drawn at its own thickness), one on another, each
 * landing square on the one below; the two footprints do not overlap. A slice changes material on its way, through
 * the dot lattice (its dark dots shrink as the glass's grow: TASARIM.md 3.6 “bir tarama ya da nokta matrisiyle başka
 * bir malzemeye dönüşebilirler”).
 */
const S06_OLD = sq(0.13, 0.6);
const S06_NEW: P2 = [FACE.cx, FACE.cy];
const S06_N = 4;
const S06_OW = 220;
const S06_SE = 56;
const S06_LW = 460;
const S06_LE = 20;
const S06_MOVE = 0.6;
const S06_GAP = 0.24;
const S06_T0 = 0.05;
const S06_SIG = S06_T0 + (S06_N - 1) * S06_GAP + S06_MOVE + 0.12;
/** an old, dull material: the family's navy cube darkened and greyed */
const OLD: [number, number, number, number] = [0.5, 0.52, 0.58, 1];
const layerTop = (j: number): Diamond => {
  const hw = S06_LW / 2 - 1;
  return { cx: S06_NEW[0], cy: S06_NEW[1] - (j + 1) * S06_LE, hw, hh: hw * RATIO };
};

function s06(t: number, beat?: number): ObjFrame {
  const c = TONE.s06;
  const marks: Mark[] = [];
  const moving: Mark[] = [];
  // the slices, the top one first: k-th to move is slice N-1-k of the old block, layer k of the new one
  const u = (k: number) => ramp(S06_T0 + k * S06_GAP, S06_T0 + k * S06_GAP + S06_MOVE, t);
  // the old block: the slices that have not left yet (the bottom one casts the block's shadow)
  for (let i = 0; i < S06_N; i++) {
    const k = S06_N - 1 - i;
    if (u(k) > 0) continue;
    marks.push({ k: 'cube', x: S06_OLD[0], y: S06_OLD[1], w: S06_OW, e: S06_SE, lift: i * S06_SE, tint: OLD, shadow: i === 0 ? 1 : 0 });
  }
  // the new structure's shadow, as soon as its first layer is down
  const first = u(0);
  if (first > 0.6) marks.push({ k: 'shade', d: { cx: S06_NEW[0] + 10, cy: S06_NEW[1] + 6, hw: S06_LW / 2, hh: (S06_LW / 2) * RATIO }, soft: 20, a: 0.36 * smoother(ramp(0.6, 1, first)) });
  for (let k = 0; k < S06_N; k++) {
    const uk = u(k);
    if (uk <= 0) continue;
    const i = S06_N - 1 - k;
    // across the platform on the approved gathering curve, lifted clear first and set down square at the end
    const m = gather(ramp(0.1, 1, uk));
    const x = lerp(S06_OLD[0], S06_NEW[0], m);
    const y = lerp(S06_OLD[1], S06_NEW[1], m);
    const lift = lerp(i * S06_SE, k * S06_LE, m) + 28 * smoother(ramp(0, 0.14, uk)) * (1 - smoother(ramp(0.74, 1, uk))) + 22 * Math.sin(Math.PI * m);
    const v = smoother(ramp(0.22, 0.78, uk));
    const w = lerp(S06_OW, S06_LW, v);
    const e = lerp(S06_SE, S06_LE, v);
    const list = uk < 1 ? moving : marks;
    if (uk < 1) list.push({ k: 'shade', d: { cx: x + 8, cy: y + 5, hw: w / 2, hh: (w / 2) * RATIO }, soft: 12 + lift * 0.2, a: 0.28 * (1 - Math.min(1, lift / 180)) });
    // the old material through shrinking dots while the glass's grow
    if (v < 1) list.push({ k: 'cube', x, y, w, e, lift, tint: OLD, shadow: 0, dot: v > 0 ? 0.82 * (1 - v) : undefined });
    if (v > 0) list.push({ k: 'slab', thick: true, x, y, w, e, lift, dot: v >= 1 ? undefined : 0.02 + 0.8 * v });
    if (uk >= 1) {
      // landed: its edge lights up from the front corner back, then a light circles it at the tempo
      const since = t - (S06_T0 + k * S06_GAP + S06_MOVE);
      const charge = smoother(ramp(0, 0.18, since));
      let wave: [number, number, number] | undefined;
      if (beat !== undefined && t >= S06_SIG) wave = [(beat / TEMPO + 0.22 * k) % 1, 0.05, 1.25];
      marks.push({ k: 'edge', d: layerTop(k), a: 0.42, charge, head: charge < 1 ? 1 : 0, wave, loop: !!wave, c });
    }
  }
  marks.push(...moving);
  return { marks };
}

const S06: ObjectDef = {
  id: 's06',
  code: 'S—06',
  idea: 'Yeniden diziliş · rebuilt in stages',
  tone: TONE.s06,
  tight: [190, 864, 110, 560],
  whole: wholeFrom(110),
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, [...PLATFORM_HULL, up(S06_OLD, S06_N * S06_SE + 60)]),
  sig: S06_SIG,
  step: S06_SIG - 0.12,
  at: s06,
  // the light goes round all the time, slowly
  beating: () => true,
  needs: ['post', 'slab6'],
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  About · the emblem structure (TASARIM.md 12.1)                                                                 */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * The logo built of the site's material, from the vector emblem's own numbers (site/scripts/emblem3d.py) and of the
 * family's metal as measured on its cube (site/scripts/metal3d.py): two legs, one deck on them, a diagonal joint in
 * its middle. The legs stand on the glass, their image in it and their shade where they stand. As the page opens the
 * legs stand; the deck slides in along its own length, lifted, and sets down on them on the gathering curve; the
 * moment it sits, a single light runs through the joint and on down the left leg's curve (the logo's `seam` path), and
 * stays lit. At rest that light beats with the tempo. Its three labels (12.1) are About's, drawn there from
 * GEOMETRY.emblem.labels.
 */
const EMB = OBJECT_KIT.emblem;
/** the deck comes from this far along the platform's X (world units), this high above its seat */
const EMB_SLIDE = 320;
const EMB_LIFT = 70;
const EMB_SEAT: [number, number] = [0, 0.98];
const EMB_PASS: [number, number] = [0.88, 1.32];
const EMB_SIG = 1.4;
/** a polyline of light: its segments, the drawn share and a pulse given along its whole length */
const polyLight = (pts: readonly (readonly [number, number])[], alpha: number, upto: number, pulse: [number, number, number] | undefined, c: RGB, core = 1.6, soft = 4.5): Mark[] => {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = len.reduce((a, b) => a + b, 0);
  const out: Mark[] = [];
  let acc = 0;
  pts.slice(1).forEach((b, i) => {
    const a = pts[i];
    const u0 = acc / total;
    const u1 = (acc + len[i]) / total;
    acc += len[i];
    if (upto <= u0) return;
    const local = Math.min(1, (upto - u0) / (u1 - u0));
    const pl: [number, number, number] | undefined = pulse ? [(pulse[0] - u0) / (u1 - u0), pulse[1] / (u1 - u0), pulse[2]] : undefined;
    // (an inner joint is cut along its mitre, the two segments' mean direction: two round caps on one joint would light
    // it twice)
    const dir = (k: number) => Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]);
    const mean = (k: number) => {
      const u = dir(k - 1);
      const v = dir(k);
      return Math.atan2(Math.sin(u) + Math.sin(v), Math.cos(u) + Math.cos(v));
    };
    const mitre: [number, number] = [i > 0 ? mean(i) : 10, i < len.length - 1 ? mean(i + 1) : 10];
    out.push({ k: 'line', a: [a[0], a[1]], b: [b[0], b[1]], alpha, upto: local, pulse: pl, core, soft, c, mitre });
  });
  return out;
};

function emblemAt(t: number, beat?: number): ObjFrame {
  const c = TONE.emblem;
  const marks: Mark[] = [];
  // the legs' image in the glass and their shade where they stand (one picture, drawn on the glass only)
  marks.push({ k: 'part', name: 'part-emblem-glass', x: FACE.cx, y: FACE.cy, w: OBJECT_KIT.parts['part-emblem-glass'].span, glass: PLATFORM });
  marks.push({ k: 'part', name: 'part-emblem-legs', x: FACE.cx, y: FACE.cy, w: OBJECT_KIT.parts['part-emblem-legs'].span });
  // the deck: along X, lifted, then set down
  const m = gather(ramp(EMB_SEAT[0], EMB_SEAT[1] * 0.8, t));
  const dX = EMB_SLIDE * (1 - m);
  const lift = EMB_LIFT * (1 - gather(ramp(EMB_SEAT[1] * 0.5, EMB_SEAT[1], t)));
  const dx = EMB.alongX[0] * dX;
  const dy = EMB.alongX[1] * dX + EMB.up[1] * lift;
  marks.push({ k: 'part', name: 'part-emblem-deck', x: FACE.cx + dx, y: FACE.cy + dy, w: OBJECT_KIT.parts['part-emblem-deck'].span });
  // the joint's light: once through as it sits, then lit; at rest, a beat runs down it
  const pass = ramp(EMB_PASS[0], EMB_PASS[1], t);
  if (pass > 0) {
    let pulse: [number, number, number] | undefined = pass < 1 ? [easeInOut(pass) * 1.1 - 0.05, 0.08, 1.4] : undefined;
    if (beat !== undefined && t >= EMB_SIG) {
      const w = inBeat(beat) / WAVE;
      if (w < 1) pulse = [-0.08 + 1.16 * easeInOut(w), 0.07, 1.4 * Math.sin(Math.PI * w)];
    }
    const lit = smoother(ramp(0, 0.6, pass));
    marks.push(...polyLight(EMB.seamTop, 0.75 * lit, 1, undefined, c, 1.5, 4));
    marks.push(...polyLight(EMB.seam, 0.75, smoother(pass), pulse, c));
  }
  return { marks };
}

const EMBLEM: ObjectDef = {
  id: 'emblem',
  code: 'About',
  idea: 'Amblem yapısı · the emblem structure',
  tone: TONE.emblem,
  tight: [250, 820, 0, 480],
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, [...PLATFORM_HULL, [EMB.deck[0][0], EMB.deck[0][1] - 100]]),
  sig: EMB_SIG,
  step: EMB_PASS[0],
  at: emblemAt,
  beating: (beat) => inBeat(beat) < WAVE + 0.05,
  needs: ['part-emblem-glass', 'part-emblem-legs', 'part-emblem-deck'],
};

/* ---------------------------------------------------------------------------------------------------------------- */
/*  About · the lean core team and its network (TASARIM.md §12.5, “kenetlenme”)                                       */
/* ---------------------------------------------------------------------------------------------------------------- */
/**
 * A small, dense core in the middle of the platform (the core team: a low, broad cube, its top edges lit)
 * and five modules waiting at the platform's edges, dull (the network: not tied to the core). A module chosen on the
 * page slides over the platform straight to the core's nearest face and locks there, its top edges lit and a light
 * where it meets the core; let go, it slides back. Not a signature: the page moves the modules (`networkFrame`,
 * objects/canvas.ts `draw`); `at` is everything at rest, waiting.
 */
const NET_CORE = { s: 0.5, t: 0.5, w: 156, e: 112 };
const NET_MOD = { w: 100, e: 64 };
/** where each module waits (on the platform's edge, square units) and the way it goes to the core: four faces and
 *  the front corner */
const NET_WAIT: P2[] = [
  [0.12, 0.5],
  [0.5, 0.12],
  [0.88, 0.5],
  [0.5, 0.88],
  [0.86, 0.86],
];
/** the core's and a module's half side, in square units (a cube's top face is a square of side w / (2·FACE.a)) */
const NET_HALF = { core: NET_CORE.w / (4 * FACE.a), mod: NET_MOD.w / (4 * FACE.a) };
/** where it locks: against the core's face (a corner: against its corner), a hair apart */
const netDock = ([s, t]: P2): P2 => {
  const ds = s - NET_CORE.s;
  const dt = t - NET_CORE.t;
  const gap = NET_HALF.core + NET_HALF.mod + 0.006;
  const k = Math.max(Math.abs(ds), Math.abs(dt));
  return [NET_CORE.s + (ds / k) * gap, NET_CORE.t + (dt / k) * gap];
};
export const NET_DOCK = NET_WAIT.map(netDock);

/** the network as drawn: `dock[i]` 0 (waiting) … 1 (locked to the core) for each of the five modules */
export function networkFrame(dock: number[]): ObjFrame {
  const c = TONE.emblem;
  const marks: Mark[] = [];
  type Cube = { s: number; t: number; mark: Mark };
  const cubes: Cube[] = [];
  const [cx, cy] = sq(NET_CORE.s, NET_CORE.t);
  cubes.push({ s: NET_CORE.s, t: NET_CORE.t, mark: { k: 'cube', x: cx, y: cy, w: NET_CORE.w, e: NET_CORE.e, glow: 0.7, c } });
  NET_WAIT.forEach((w, i) => {
    const u = clamp01(dock[i] ?? 0);
    const [s, t] = mix2(w, NET_DOCK[i], gather(u));
    const [x, y] = sq(s, t);
    // (dull while it waits: the same solid cube, its colour taken down; lit when it locks)
    cubes.push({ s, t, mark: { k: 'cube', x, y, w: NET_MOD.w, e: NET_MOD.e, glow: u > 0.85 ? (u - 0.85) / 0.15 : 0, tint: [0.5, 0.56, 0.62, 0.6 * (1 - u)], c } });
    // the light where it locks
    if (u > 0.9) {
      const [jx, jy] = sq((s + NET_CORE.s) / 2, (t + NET_CORE.t) / 2);
      marks.push({ k: 'glow', x: jx, y: jy, rx: 42, ry: 42 * RATIO, a: 0.55 * (u - 0.9) / 0.1, c });
    }
  });
  // back to front: the further (smaller s + t) first
  cubes.sort((p, q) => p.s + p.t - (q.s + q.t)).forEach((q) => marks.push(q.mark));
  return { marks };
}

const NETWORK: ObjectDef = {
  id: 'network',
  code: 'About',
  idea: 'Kenetlenme · the core and its network',
  tone: TONE.emblem,
  tight: [150, 904, 120, 600],
  whole: wholeFrom(150),
  frame: FAMILY_FRAME,
  sweep: sweepOf(FAMILY_FRAME, PLATFORM_HULL),
  sig: 0,
  step: 0,
  at: () => networkFrame([0, 0, 0, 0, 0]),
  beating: () => false,
  needs: ['post'],
};

export const OBJECTS: Record<string, ObjectDef> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, emblem: EMBLEM, network: NETWORK };

/** where things are, for the review page and the checks (tools/qc/objects): stage px */
export const GEOMETRY = {
  s01: { foot: FOOT, floor: FLOOR, lit: LIT, posts: POSTS.map((p) => ({ at: p.b, from: p.a, corner: p.corner })), postW: POST_W, postE: POST_E, slabE: SLAB_E, orb: ORB, rise: RISE, fall: { from: DROP_H, at: DROP_AT, hit: DROP_AT + FALL.t1, rest: DROP_AT + FALL.end } },
  s02: { ring: { cx: FACE.cx, cy: FACE.cy, rx: S02_R, ry: S02_R * RATIO }, band: S02_BAND, orb: S02_ORB, dir: S02_DIR, rest: ringAt(S02_DIR), rise: RISE },
  s03: { gates: [0, 1, 2].map((g) => gate(g)), openings: [0, 1, 2].map((g) => gate(g, 'inner')), anchors: [0, 1, 2].map(gateAt), pick: S03_PICK, route: S03_ROUTE, orb: S03_ORB, rise: RISE },
  s04: { channels: S04_T.map((tc) => [sq(S04_S[0], tc), sq(S04_S[1], tc)]), blocks: S04_T.map((tc) => sq(S04_LINE, tc)), bw: S04_BW, be: S04_BE },
  s05: { near: S05_NEAR, far: S05_FAR, scale: S05_SC, orb: S05_ORB, rise: RISE, rest: S05_REST, from: S05_FROM, docW: S05_DOC_W, docSlope: (PK.br - PK.bl) / (PK.right - PK.left) },
  s06: { old: S06_OLD, centre: S06_NEW, layers: [0, 1, 2, 3].map(layerTop), lw: S06_LW, le: S06_LE },
  emblem: {
    ...EMB,
    /** where About's three labels (12.1) end on the structure: the deck's face, the left leg, the right leg */
    labels: {
      'Scope and decision control': mix2(EMB.deck[0] as P2, [EMB.deck[1][0], EMB.deck[0][1] + (EMB.deck[1][0] - EMB.deck[0][0]) * EMB.alongX[1] / EMB.alongX[0]], 0.2),
      'Structured delivery cadence': mix2(EMB.feet[0][0] as P2, EMB.feet[0][1] as P2, 0.5),
      'Weekly status reporting': mix2(EMB.feet[1][0] as P2, EMB.feet[1][1] as P2, 0.5),
    },
  },
};
