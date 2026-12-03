/**
 * The moving scenes of “Built for execution”: what lies where at the start (a) and where it comes to rest (b).
 * Units are pixels of the 1054 × 750 stage the renders were cropped to (generated-assets/execution/export.sh),
 * so a piece can be checked against its render by laying one over the other (?debug=scene).
 *
 *   box     w = width of its top face, e = height of its vertical edge; point = centre of its footprint
 *   sphere  w = diameter; point = where it touches what it stands on
 *   panel   w = horizontal extent; point = middle of its lower edge
 *
 * The sphere always means the same thing: an owner, the person who carries a piece of work (as on top of the
 * hero's structure). It appears on 4 (an owner on every outcome), 5 (the owners whose updates were chased,
 * now in one report) and 8 (an owner and a next step for every item), and in card 2's render on top of the
 * structure in the glass box. Cards 1, 3, 6 and 7 do not speak of owners and carry none. Before the cards, the
 * section's own picture is that owner alone on the bare platform (ARRIVAL).
 * Card 2 (black box → glass box) changes material, not arrangement: it keeps the light transition.
 */
import { KIT } from './kit';

export interface Piece {
  k: 'box' | 'sphere' | 'panel';
  w: number;
  e?: number;
  a: [number, number];
  b: [number, number];
  /** height of the hop while it travels, as a share of w (flat parts slide: 0) */
  hop?: number;
  /** sideways bow of its path, as a share of the path's length (default: alternating ±0.07; 0 = straight) */
  bow?: number;
  /** what lights up once it is in place: the top edges, or a status light on top */
  glow?: 'edges' | 'teal' | 'amber';
  /** a status light fixed to the stage that comes on with this piece */
  mark?: { p: [number, number]; c: 'teal' | 'amber' };
  /** the big sphere of the section's own picture: it stands on the glass itself (the glass mirrors it faintly) and
   *  its reflections follow the light (stage.light) */
  live?: boolean;
  /** index of the piece it comes to rest on */
  on?: number;
  /** it leaves: scope that does not belong */
  out?: boolean;
  /** it lands on a part that appears with the light: wait until the dots have filled in */
  late?: boolean;
  /** it is seated into something: lifted this many px, carried over its place, then lowered into it */
  seat?: number;
  /** once it is being lowered, the scene's `front` is drawn over it from this lane on (see MotionScene.front) */
  cover?: number;
}

export interface MotionScene {
  id: string;
  /**
   * What stands on the platform at the start and at rest: 'empty', or the name of a patch (KIT.patches,
   * public/media/exec/base/<name>-1x|2x.webp): the fixed part of the scene, cut out with the piece of platform
   * around it and drawn over the one empty stage every scene shares.
   */
  base: [string, string];
  pieces: Piece[];
  /** teal seams across joined modules once all have arrived: centre and width of the joined top face */
  seams?: { c: [number, number]; w: number };
  /**
   * A fixed part (the patch `img`) drawn again over the pieces that stand in it (the tray of scene 03). Over a piece with `cover`
   * it is drawn where it is nearer than the piece: from the lane t = y + kt·x ≥ cover on (the next slat and
   * everything in front of it), and everywhere on the near wall, s = y − ks·x ≥ s.
   */
  front?: { img: string; kt: number; ks: number; s: number };
}

/**
 * The platform's top face (the glass), measured on the empty stage (generated-assets/hero/platform-dark.png,
 * stage crop): its four edges run at ±0.56 and meet at the back (527, 96), right (993, 358), front (528, 611)
 * and left (62, 358) corners. Every arrangement that is meant to sit “in the middle”, “on the diagonal” or
 * “from corner to corner” is built from these numbers, so it is exact by construction.
 */
export const FACE = { cx: 527, cy: 356, a: 465.5, b: 257.5, back: 96, front: 611 } as const;
/** a point on the face from its centre: u along the left→right diagonal, v along the back→front one (−1…1 each, |u| + |v| ≤ 1) */
const face = (u: number, v: number): [number, number] => [FACE.cx + FACE.a * u, FACE.cy + FACE.b * v];
/** half height / half width of a box's top face (the kit's cube, straightened to the platform's angle) */
const BOX_RATIO = 0.571;

const box = (w: number, e: number, a: [number, number], b: [number, number], more: Partial<Piece> = {}): Piece => ({ k: 'box', w, e, a, b, ...more });
const sphere = (w: number, a: [number, number], b: [number, number], more: Partial<Piece> = {}): Piece => ({ k: 'sphere', w, a, b, ...more });
const panel = (w: number, a: [number, number], b: [number, number], more: Partial<Piece> = {}): Piece => ({ k: 'panel', w, a, b, ...more });

/* 01 · scope creep → scope, boundaries and what “done” means ---------------------------------------- */
const TILE = 150;
const tileAt = (i: number, j: number): [number, number] => [527 + (j - i) * 107, 242 + (i + j) * 60];
const scope: MotionScene = {
  id: '01-scope',
  base: ['empty', '01-scope'],
  pieces: [
    box(TILE, 22, [478, 214], tileAt(0, 0), { late: true }),
    box(TILE, 22, [330, 318], tileAt(1, 0), { late: true }),
    box(TILE, 22, [655, 250], tileAt(0, 1), { late: true }),
    box(TILE, 22, [445, 372], tileAt(2, 0), { late: true }),
    box(TILE, 22, [610, 352], tileAt(1, 1), { late: true }),
    box(TILE, 22, [805, 370], tileAt(0, 2), { late: true }),
    box(TILE, 22, [338, 470], tileAt(2, 1), { late: true }),
    box(TILE, 22, [575, 468], tileAt(1, 2), { late: true }),
    box(TILE, 22, [470, 560], tileAt(2, 2), { late: true }),
    // the scope that does not belong leaves the platform
    box(TILE, 22, [212, 395], [150, 430], { out: true }),
    box(TILE, 22, [748, 455], [810, 495], { out: true }),
    box(TILE, 22, [395, 268], [360, 228], { out: true }),
  ],
};

/* 03 · decisions not documented → the decision log --------------------------------------------------- */
/**
 * Nine sheets seated in the tray, one in each of its nine channels (owner, 22 Nov 2026: “camların slotlarına
 * tam olarak oturması”, then “9 olsun, arkadaki yer boş kalmasın”), and the tray standing on the middle of
 * the glass (its footprint centred on the top face: make-scene-kit.py lays it down again there).
 * The tray is deep and its slats divide it into channels; everything here is measured on it by
 * make-scene-kit.py (KIT.tray): where each slat's top begins (lanes t = y + kt·x; the ninth entry is the front
 * wall), the near and far walls (s = y − ks·x) and the walls' height. A sheet stands on the floor of its
 * channel, so its foot lies SINK px behind the top of the slat in front of it and is hidden by it; the sheets
 * are spaced evenly, each in its own channel, and centred between the near and far walls.
 * Each sheet is lifted clear of the tray, carried over its channel and lowered into it (`seat`); from then on
 * the tray's front is drawn over it from its own slat on (`cover`).
 */
const TRAY = KIT.tray;
const PANEL = 214;
const SINK = 18;
/** a point on the platform's surface from the tray's two lanes */
const lanes = (t: number, s: number): [number, number] => {
  const x = (t - s) / (TRAY.kt + TRAY.ks);
  return [Math.round(x * 10) / 10, Math.round((s + TRAY.ks * x) * 10) / 10];
};
const TRAY_MID = (TRAY.sFar + TRAY.sFront) / 2 + TRAY.wall;
const SLOTS = TRAY.tops.length; // nine: eight slats and the front wall, each with a channel behind it
const SLOT_STEP = (TRAY.tops[SLOTS - 1] - TRAY.tops[0]) / (SLOTS - 1);
const slot = (n: number): [number, number] => lanes(TRAY.tops[0] + SINK + n * SLOT_STEP, TRAY_MID);
const sheet = (a: [number, number], n: number): Piece => panel(PANEL, a, slot(n), { glow: 'edges', seat: 36, cover: TRAY.tops[n] - 0.5 });
const log: MotionScene = {
  id: '03-log',
  base: ['empty', '03-log'],
  // where the sheets lie at the start, from the back of the platform to its front (each goes to the channel of
  // the same rank, so none has to pass through another)
  pieces: [
    sheet([352, 222], 0),
    sheet([289, 316], 1),
    sheet([470, 262], 2),
    sheet([456, 363], 3),
    sheet([612, 304], 4),
    sheet([488, 458], 5),
    sheet([655, 414], 6),
    sheet([631, 491], 7),
    sheet([815, 441], 8),
  ],
  front: { img: '03-log', kt: TRAY.kt, ks: TRAY.ks, s: TRAY.sFront - 0.5 },
};

/* 00 · the section's own picture: the platform bare, one owner standing in its middle ----------------- */
/**
 * What stands while the section's text is read (owner, 22 Nov 2026: “bu blok üzerinde hiç bir taş olmasın,
 * bomboş olsun; küre en ideal büyüklükte bu bloğun tam ortasında dursun”): the hero's sphere, alone.
 * Its diameter is the hero's share of the platform (216 of a 948 px face there) taken a little larger, since
 * here it is the only thing on the stage. It stands on the middle of the glass (owner, 22 Nov 2026: “görselin
 * tamamına göre değil, cam tabanın tam ortasında, mantıksal olarak”): the point where it touches the glass is
 * the centre of the top face. The first version centred its body in the picture instead, which put it in front
 * of the middle.
 */
export const ORB = 254; // (270 at first: its top then met the platform's far corner, which showed as a nub on the sphere)
/**
 * How far above the point it stands on a sphere's centre is drawn, in radii. The scene is seen from about 34°
 * above the horizon (the platform's square top is drawn 0.553 as deep as it is wide, the sine of that angle),
 * so anything upright is drawn at cos 34° = 0.83 of its height. (A piece's own point is the bottom of its
 * circle, 0.17 of a radius below where it touches.)
 */
export const RISE = 0.83;
const stand: [number, number] = [FACE.cx, FACE.cy + (ORB / 2) * (1 - RISE)];
export const ARRIVAL: MotionScene = { id: '00-owner', base: ['empty', 'empty'], pieces: [sphere(ORB, stand, stand, { live: true })] };
/** the platform before the sphere has come down on it (drop.ts) */
export const BARE: MotionScene = { id: '00-bare', base: ['empty', 'empty'], pieces: [] };

/* 04 · ownership is fragmented → every outcome has a clear owner ------------------------------------ */
const MOD = 236;
const owner: MotionScene = {
  id: '04-owner',
  base: ['empty', 'empty'],
  pieces: [
    box(MOD, 47, [540, 232], [527, 283]),
    box(MOD, 47, [282, 375], [409, 352]),
    box(MOD, 47, [792, 345], [645, 352]),
    box(MOD, 47, [512, 545], [527, 421]),
    sphere(48, [418, 262], [527, 248], { on: 0 }),
    sphere(48, [400, 478], [409, 317], { on: 1 }),
    sphere(48, [660, 252], [645, 317], { on: 2 }),
    sphere(48, [668, 462], [527, 386], { on: 3 }),
  ],
  seams: { c: [527, 305], w: 472 },
};

/* 05 · chasing updates → one weekly status report, risks and blockers marked ------------------------ */
/**
 * The rail lies through the platform's middle, parallel to its edges, from one edge to the other (owner, 22 Nov
 * 2026: “tam paralel, tam ortasında, blokla aynı boyutta”). It is the render's own rail, laid down again on that
 * line by make-scene-kit.py, which also carries over what was measured on it: the line the owners stand on and
 * where the lamps sit (KIT.rail5). Five owners, evenly spaced, the middle one on the platform's centre.
 */
const R = 72;
/** a point on the report rail's top, from its back end (0) to its front end (1) */
const rail5 = (u: number): [number, number] => [
  Math.round(KIT.rail5.a[0] + (KIT.rail5.b[0] - KIT.rail5.a[0]) * u),
  Math.round(KIT.rail5.a[1] + (KIT.rail5.b[1] - KIT.rail5.a[1]) * u),
];
const lamp = (u: number): [number, number] => [rail5(u)[0] + KIT.rail5.lamp[0], rail5(u)[1] + KIT.rail5.lamp[1]];
/** where owner n of five stands: the third over the platform's centre, the others at even steps either side */
const MID5 = (FACE.cx - KIT.rail5.a[0]) / (KIT.rail5.b[0] - KIT.rail5.a[0]);
const seat = (n: number) => MID5 + (n - 2) * 0.205;
const report: MotionScene = {
  id: '05-report',
  base: ['empty', '05-report'],
  pieces: [
    sphere(R, [430, 196], rail5(seat(0)), { mark: { p: lamp(seat(0)), c: 'teal' } }),
    sphere(R, [246, 398], rail5(seat(1)), { mark: { p: lamp(seat(1)), c: 'amber' } }),
    sphere(R, [668, 272], rail5(seat(2)), { mark: { p: lamp(seat(2)), c: 'teal' } }),
    sphere(R, [548, 552], rail5(seat(3)), { mark: { p: lamp(seat(3)), c: 'amber' } }),
    sphere(R, [826, 398], rail5(seat(4)), { mark: { p: lamp(seat(4)), c: 'teal' } }),
  ],
};

/* 06 · deadlines slip → progress and risks always visible -------------------------------------------- */
/**
 * The rail runs on the platform's left→right diagonal, from corner to corner (owner, 22 Nov 2026: “tam köşegen,
 * köşelerden başlasın”): the render's own rail, laid down again on that line by make-scene-kit.py (KIT.rail6:
 * the height at which a block stands astride it). Four dates evenly spaced about the platform's centre.
 */
const BLK = 108;
const BLK_E = 48;
const DATES = 210;
/** a point on the rail, at x */
const rail6 = (x: number): [number, number] => [x, KIT.rail6.y];
const date = (n: number) => rail6(FACE.cx + (n - 1.5) * DATES);
const risks: MotionScene = {
  id: '06-visible-risks',
  base: ['06-visible-risks', '06-visible-risks'],
  pieces: [
    box(BLK, BLK_E, rail6(650), date(0), { glow: 'teal', bow: 0 }),
    box(BLK, BLK_E, rail6(758), date(1), { glow: 'teal', bow: 0 }),
    box(BLK, BLK_E, rail6(866), date(2), { glow: 'teal', bow: 0 }),
    // the one that slipped off: back on its date, and marked as the risk it is
    box(BLK, BLK_E, [790, 442], date(3), { glow: 'amber', hop: 0.35, bow: 0.12 }),
  ],
};

/* 07 · priorities unclear → weekly plan and priorities ------------------------------------------------ */
const STEP7 = 172;
const priorities: MotionScene = {
  id: '07-priorities',
  base: ['empty', 'empty'],
  pieces: [
    box(STEP7, 180, [455, 295], [307, 258], { glow: 'edges' }),
    box(STEP7, 145, [330, 404], [417, 308], { glow: 'edges' }),
    box(STEP7, 110, [650, 290], [527, 358], { glow: 'edges' }),
    box(STEP7, 78, [562, 462], [637, 408], { glow: 'edges' }),
    box(STEP7 - 14, 46, [282, 312], [747, 458], { glow: 'edges', bow: 0.1 }),
  ],
};

/* 08 · missed milestones → an owner and a next step for every item --------------------------------- */
/**
 * Four plates in a row from the platform's back corner to its front corner (owner, 22 Nov 2026: “en yukarıdan en
 * aşağıya kadar dizilsin, boşluk kalmasın”), each with its owner. The scene is drawn without perspective, so
 * the four are the same size; they are spaced evenly along the back→front diagonal, the same small margin at
 * both corners.
 */
const PLATE = 182;
const PLATE_E = 8;
const OWNER = 75; // the same share of its plate as before (62 on 150)
const PLATE_HH = (PLATE / 2) * BOX_RATIO;
const CORNER_GAP = 16;
// the lit top faces are what the eye measures against the corners: the same gap at the back and at the front
const firstStep = FACE.back + CORNER_GAP + PLATE_HH + PLATE_E;
const lastStep = FACE.front - CORNER_GAP - PLATE_HH + PLATE_E;
const stepAt = (n: number): [number, number] => [FACE.cx, firstStep + (n * (lastStep - firstStep)) / 3];
/** an owner standing on a plate: a little in front of its centre, so it reads as standing in the middle */
const onPlate = (n: number): [number, number] => [FACE.cx, stepAt(n)[1] - PLATE_E + OWNER * 0.4];
const steps: MotionScene = {
  id: '08-next-steps',
  base: ['empty', 'empty'],
  pieces: [
    box(PLATE, PLATE_E, [704, 262], stepAt(0), { glow: 'edges' }),
    box(PLATE, PLATE_E, [306, 300], stepAt(1), { glow: 'edges' }),
    box(PLATE, PLATE_E, [384, 468], stepAt(2), { glow: 'edges' }),
    box(PLATE, PLATE_E, [676, 466], stepAt(3), { glow: 'edges' }),
    sphere(OWNER, [548, 196], onPlate(0), { on: 0 }),
    sphere(OWNER, [226, 404], onPlate(1), { on: 1 }),
    sphere(OWNER, [540, 566], onPlate(2), { on: 2 }),
    sphere(OWNER, [846, 384], onPlate(3), { on: 3 }),
  ],
};

/* 02 · “black box” delivery → scope and decisions stay visible ----------------------------------------- */
/**
 * Nothing moves here: the box changes material (black, then glass), and the light makes that change. Both pictures
 * are the shared empty stage with the box set on the middle of the glass (make-scene-kit.py takes each box off
 * its own render and brings both to the same place).
 */
const visible: MotionScene = { id: '02-visible', base: ['02-visible-problem', '02-visible-resolved'], pieces: [] };
/** scenes without moving parts: two pictures, and the light between them */
export const STILL: Record<string, MotionScene> = { '02-visible': visible };

export const MOTION: Record<string, MotionScene> = {
  '01-scope': scope,
  '03-log': log,
  '04-owner': owner,
  '05-report': report,
  '06-visible-risks': risks,
  '07-priorities': priorities,
  '08-next-steps': steps,
};
