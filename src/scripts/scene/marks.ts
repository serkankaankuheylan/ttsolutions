/**
 * What a service object draws in one frame (scene/objects.ts makes them, scene/stage.ts `objects` draws them), in the
 * order given, in px of the shared stage (the 1054 × 750 picture every scene of the site stands on; scenes.ts FACE).
 *
 * A point on a surface is where something stands; `lift` raises it straight up, in px as drawn (an upright length
 * is drawn at RISE = 0.83 of itself: the stage is seen from 33.6° above the horizon). A Diamond is a square lying
 * on a surface, drawn as the platform draws one: `hh` = RATIO × `hw`.
 * `dot` (0..1): the part seen through the dot lattice, its dots this big (a share of a cell); absent or ≥ 0.8: whole.
 * A part resolves out of the lattice as its dots grow (TASARIM.md 4.2). Colours `c` are lights (rgb 0..1): the
 * object's own tone in the cool arc (10.2); teal when absent.
 */
export interface Diamond {
  cx: number;
  cy: number;
  /** half its width (centre to the left and right corners) */
  hw: number;
  /** half its depth (centre to the back and front corners) */
  hh: number;
}

export type RGB = [number, number, number];
export type P2 = [number, number];

export type Mark =
  /** a navy cube of the family, rebuilt to any height: (x, y) the middle of its footprint, w the width of its top face,
   *  e its upright edges as drawn; with its shadow on the ground (`shadow`: how much of it). `glow`: its top edges lit;
   *  `tint`: an old, dull material (rgb multiplied in, and how much) */
  | { k: 'cube'; x: number; y: number; w: number; e: number; lift?: number; a?: number; glow?: number; c?: RGB; tint?: [number, number, number, number]; shadow?: number; dot?: number }
  /** the glass floor (S—01) and the glass layers (S—06): (x, y) the middle of its footprint on the ground, w the
   *  width of its top face, e its thickness as drawn (default: the render's own, at that width), lift how high its
   *  underside is; `thick`: the same glass made thicker (S—06's layers: drawn at their own thickness, no stretch) */
  | { k: 'slab'; x: number; y: number; w: number; e?: number; lift?: number; a?: number; dot?: number; thick?: boolean }
  /** the steel sphere (or its glass twin): (x, y) the point it touches, w its diameter; `on`: the glass it stands on
   *  (it mirrors in it); `live`: its reflections follow the light (stage.light) */
  | { k: 'sphere'; x: number; y: number; w: number; lift?: number; a?: number; live?: boolean; on?: Diamond; glass?: boolean; dot?: number }
  /** the sphere's shadow where it touches (as the scenes draw it): drawn before what stands in front of it */
  | { k: 'contact'; x: number; y: number; w: number; lift?: number; a?: number }
  /** a soft shadow the shape of a diamond, on the surface it lies in */
  | { k: 'shade'; d: Diamond; soft: number; a: number }
  /** a soft band along a segment: dark (a groove, the foot of a frame) or a light (`c`) */
  | { k: 'band'; a: P2; b: P2; soft: number; alpha: number; c?: RGB }
  /** a dotted outline on a surface: what does not exist yet (TASARIM.md 3.3: “noktalı çizgi henüz tanımlanmamış”) */
  | { k: 'dots'; d: Diamond; pitch: number; r: number; a: number; c?: RGB }
  /** a dotted segment (an outline not decided yet) */
  | { k: 'dline'; a: P2; b: P2; pitch: number; r: number; alpha: number; c?: RGB }
  /** a lit segment, drawn from `a` as far as `upto` (0..1); `pulse` [where 0..1, how long, how bright]: a light
   *  running along it (the tempo's beat); `core`/`soft` its width and glow (stage px); `rail` 0..1: its core whiter
   *  towards the middle (a lit rail, as the hero's), `glow` its glow's strength (default 0.32) */
  | { k: 'line'; a: P2; b: P2; alpha: number; upto?: number; pulse?: [number, number, number]; core?: number; soft?: number; rail?: number; glow?: number; c?: RGB; mitre?: [number, number] }
  /** a lit ring rail lying on a surface: a circle of radius rx seen flattened to ry, (x, y) its middle; `base` its own
   *  light; `mark` [angle, half width (radians), how bright]: a brighter arc (the direction mark); `pulse` the same, a
   *  light running round it; `rail` its middle whiter. Angles as drawn on the circle: 0 to the right, +π/2 the near side */
  | { k: 'oval'; x: number; y: number; rx: number; ry: number; alpha: number; base?: number; core?: number; soft?: number; rail?: number; mark?: [number, number, number]; pulse?: [number, number, number]; c?: RGB }
  /** a lit edge around a top face: `charge` 0..1 how much of it is lit, running from the front corner up both sides
   *  to the back one, with a brighter head while it runs; `wave` [where 0..1, how long, how bright]: a brighter band
   *  on the same path (the tempo's beat); `loop`: the wave goes once around instead (a closed loop) */
  | { k: 'edge'; d: Diamond; a: number; charge?: number; head?: number; wave?: [number, number, number]; loop?: boolean; c?: RGB }
  /** the light of an impact (as the drop into “Built for execution” makes it): a glow, and one ring running out over
   *  the glass, u 0..1 */
  | { k: 'ring'; x: number; y: number; w: number; u: number; c?: RGB }
  /** a soft light on a surface (where a part locks into place) */
  | { k: 'glow'; x: number; y: number; rx: number; ry: number; a: number; c?: RGB }
  /** a part of its own (object-kit.ts `parts`): drawn with its anchor on (x, y), `w` wide (its measured span).
   *  `grow` [x0, x1] (stage px): seen through dots of `dot` right of x1, grown whole left of x0 (a light passing over
   *  it resolves it where it has been); `glass`: drawn only on that glass face (an image in the glass) */
  | { k: 'part'; name: string; x: number; y: number; w: number; lift?: number; a?: number; dot?: number; grow?: [number, number]; glass?: Diamond }
  /** the family's upright glass sheet (card 3's), small: a document. (x, y) the middle of its lower edge */
  | { k: 'panel'; x: number; y: number; w: number; lift?: number; a?: number; glow?: number; c?: RGB };

/** a copy of the shared platform under the object: its top face's centre on (x, y), s its size (1: the stage's own) */
export interface Base {
  x: number;
  y: number;
  s: number;
  a?: number;
}

export interface ObjFrame {
  marks: Mark[];
  /** everything (the platform too) a few px lower: an object giving on its mount under a blow */
  dy?: number;
  /** the platforms under it (default: the one platform, as every scene has it) */
  bases?: Base[];
  /** review only: the marks alone, without the platform under them (the geometry check measures each part) */
  bare?: boolean;
}
