/**
 * The “Built for execution” stage: one WebGL2 canvas that draws everything the scene shows.
 *
 *  - change(a, b, p)  the approved transition: a thin line of light runs parallel to the logo's diagonal cut
 *                     and right behind it the new view resolves out of the dawn band's dot lattice.
 *  - motion(s, p)     inside a card: the loose parts lift, travel and settle behind the same line of light.
 *  - still(v)         a view at rest.
 *  - freeze()         the frame on screen, kept as a view: a step cut short by the next one hands it to change().
 *  - scan(s, p)       card 2: a plane of light reads the black box from its lid down to its foot, and where it has
 *                     passed the shell is glass (the scene's two pictures, split along the plane).
 *  - grab(s), ground(s, lift, pulse)  the sphere's drop into the section (drop.ts): the falling sphere itself is a
 *                     stand-in moved by the compositor; the canvas keeps its shadow and the light of the impact.
 *  - objects(slots)   the service objects (scene/objects.ts): each slot is a rectangle of the canvas with one object's
 *                     frame in it, or its frame seen through the dot lattice (unresolved), or resolving out of it.
 *                     Several objects share one canvas (the shelf); a canvas may hold one (a service page's hero).
 *
 * Views are either a finished render (an <img> that stays in the DOM) or a moving scene at its start or end.
 * Moving scenes are built from separately generated parts (one cube rebuilt to any height, one glass panel,
 * the hero's own sphere) on an empty stage; contact shadows and the teal lights are drawn here.
 * Nothing is drawn unless something changed. Returns null without WebGL2: the caller crossfades the renders.
 */
import { KIT } from './kit';
import { FACE, RISE, type Piece, type MotionScene } from './scenes';
import { OBJECT_KIT } from './object-kit';
import type { Diamond, Mark, ObjFrame } from './marks';

export interface Lattice {
  pitch: number; // CSS px between dots
  stagger: number; // 0.5: every other row shifted half a step (the halftone band), 0: square lattice
  ox: number; // a dot centre, CSS px from the stage's top-left
  oy: number;
}

export type View =
  | { kind: 'img'; img: HTMLImageElement }
  | { kind: 'scene'; scene: MotionScene; q: 0 | 1 }
  /** the frame that was on screen when freeze() was called, held still (a step cut short leaves it behind) */
  | { kind: 'frozen'; id: number };

export interface StageOptions {
  line: boolean; // the light line leads the change
  band: number; // share of the sweep over which a dot grows
  angle: number; // direction the front travels (radians, y down)
  lattice: () => Lattice;
}

/** what one rectangle of the canvas shows (stage.objects) */
export type SlotShow =
  /** a frame; `trail`: the light's line still on its way out of the frame (where it is along the sweep, how much of it
   *  shows), drawn over the first frames of the signature as the scenes' light is over their gathering (`under`) */
  | { kind: 'frame'; frame: ObjFrame; trail?: { lead: number; live: number } }
  /**
   * the dot lattice: `a` seen through small dots (radius `r0`, a share of a cell; the unresolved look) and, behind the
   * light's line at `p`, `b` whose dots grow from `r0` until they merge. A picture is a frame and the key it is kept
   * under (drawn once into a target of the slot's size). a = null: nothing before the line (a picture resolving out of
   * nothing); b = null: no light (the unresolved picture at rest, p = 0)
   */
  | {
      kind: 'dots';
      a: { key: string; frame: ObjFrame } | null;
      b: { key: string; frame: ObjFrame } | null;
      p: number;
      r0: number;
      line: boolean;
      lead?: [number, number];
      live?: number;
      /** the light on the dots that are just growing (default: with the line). A row of slots resolved by one line of
       *  their own (objects/canvas.ts `row`) keeps it without drawing a line in each slot */
      rim?: number;
      /** drawn first, through dots of radius `rUnder`: the platform, quieter than the object over it */
      under?: { key: string; frame: ObjFrame };
      rUnder?: number;
    };

export interface ObjSlot {
  /** the rectangle, device px of the canvas from its top-left; its height follows from the window */
  x: number;
  y: number;
  w: number;
  /** the rows of the stage it shows (an object's frame: ObjectDef.frame), and its columns (default the stage's) */
  top: number;
  bottom: number;
  left?: number;
  right?: number;
  show: SlotShow;
}

export interface Stage {
  readonly ok: boolean;
  readonly canvas: HTMLCanvasElement;
  still(v: View): boolean;
  change(a: View | null, b: View | null, p: number): boolean;
  /** `light` (0..1, optional): the light's line is still on its way out of the frame, at this point of its sweep */
  motion(s: MotionScene, p: number, light?: number): boolean;
  /** a scene of two pictures of one box (KIT.box2): the scan that turns the first into the second */
  scan(s: MotionScene, p: number, light?: number): boolean;
  /**
   * The drop (drop.ts): the scene's pieces at rest, alone on a clear ground, as pixels with their place on the
   * canvas (device px). A stand-in made of these is the canvas's own drawing to the pixel, so it can take the
   * pieces' place and give it back unseen.
   */
  grab(s: MotionScene): { pixels: ImageData; x: number; y: number } | null;
  /**
   * The scene while its pieces are in the air: the ground, their shadow for a height of `lift` stage px above
   * their place, and (pulse 0..1, or -1) the ring of light that runs out from where they struck. `pieces`: they
   * have come to rest and are drawn too (the ring may still be running).
   */
  ground(s: MotionScene, lift: number, pulse: number, pieces?: boolean): boolean;
  /** hold the frame on screen as a view of its own (null when nothing is drawn): the next change starts from it */
  freeze(): View | null;
  /** draw the frame on screen once more onto the canvas itself, so it can be read back in this same task (a page
   *  transition copies the page: scripts/interlude/old-page.ts); false when nothing is drawn */
  repaint(): boolean;
  /** start fetching and decoding what these scenes need */
  load(scenes: MotionScene[], imgs?: HTMLImageElement[]): Promise<void>;
  /** draw once out of sight, so shaders are compiled and textures resident before the first visible frame */
  warm(scenes: MotionScene[]): void;
  ready(v: View | MotionScene | null): boolean;
  /** review only: the state of the context, its programs and pictures, in a line */
  diag(): string;
  hide(): void;
  resize(): void;
  /** turn the surroundings the section's own sphere mirrors (radians; 0, 0: as its picture is). Draw again after it */
  light(x: number, y: number): void;
  /** what one of the canvas's own px is in CSS px, as the canvas lies on the page (see resize) */
  box(): { sx: number; sy: number };
  /**
   * The service objects: the canvas is cleared and every slot drawn into its own rectangle. `key`: what the frame
   * shows; the same key twice draws nothing. False until the parts are in (objectsLoad).
   */
  objects(slots: ObjSlot[], key?: string): boolean;
  /** fetch what the objects need: the platform and their parts, at the size the largest slot draws them (`scale`:
   *  device px per stage px). Under 0.75 the pictures get mipmaps (a small slot reads them at a fraction of their size) */
  objectsLoad(needs: string[], scale: number): Promise<void>;
  objectsReady(needs: string[]): boolean;
  /** give back the targets of a slot's size that are no longer read (a resolve is over): keep those `keep` says */
  objectsTrim(keep: (key: string) => boolean): void;
  destroy(): void;
}

const SW = KIT.stageSize[0];
/** px: up to this width the canvas is drawn from the 1× pictures (1054 px wide), above it from the 2× */
const SMALL = 1120;
const SH = KIT.stageSize[1];
const TEAL: [number, number, number] = [0.17, 0.9, 0.84];
const AMBER: [number, number, number] = [0.96, 0.71, 0.27];

/* ---------------------------------------------------------------------------------------------- */
/*  shaders                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

const VS_FULL = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const VS_QUAD = `#version 300 es
in vec2 p;
uniform vec4 uDst;
uniform vec2 uRes;
out vec2 vQ;
void main() {
  vQ = p;
  vec2 px = uDst.xy + p * uDst.zw;
  vec2 c = px / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const FS_DOTS = `#version 300 es
precision highp float;
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uRes;
uniform float uP;
uniform float uPitch;
uniform float uStagger;
uniform vec2 uOrigin;
uniform vec2 uN;
uniform float uBand;
uniform float uLine;
uniform float uRim;
uniform float uDpr;
uniform vec2 uHas;
uniform float uFlipA;
uniform float uFlipB;
uniform vec2 uLead;
#ifdef OBJ
uniform vec4 uView;   // the rectangle drawn into: x, y from the target's top-left, width, height (device px)
uniform float uR0;    // the new picture's dots start this big (share of a cell; 0: out of nothing)
uniform float uDotA;  // the old picture is seen through dots this big (0: whole)
uniform float uLive;  // how much of the line shows (< 0: as uP has it, fading in and out at the ends)
#endif
out vec4 o;
const vec3 LIGHT = vec3(0.50, 0.95, 0.91);
const vec3 RIM = vec3(0.56, 0.93, 0.89);
void main() {
#ifdef OBJ
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uView.xy;
  vec2 uv = fc / uView.zw;
#else
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = fc / uRes;
#endif
  vec4 a = uHas.x > 0.5 ? texture(uA, uFlipA > 0.5 ? vec2(uv.x, 1.0 - uv.y) : uv) : vec4(0.0);
  vec4 b = uHas.y > 0.5 ? texture(uB, uFlipB > 0.5 ? vec2(uv.x, 1.0 - uv.y) : uv) : vec4(0.0);
#ifdef OBJ
  float ext = abs(uN.x) * uView.z + abs(uN.y) * uView.w;
  vec2 c0 = 0.5 * uView.zw;
#else
  float ext = abs(uN.x) * uRes.x + abs(uN.y) * uRes.y;
  vec2 c0 = 0.5 * uRes;
#endif
  float lead = mix(uLead.x, uLead.y, uP);
  vec2 g = (fc - uOrigin) / uPitch + 0.5;
  float row = floor(g.y);
  float s = uStagger * mod(row, 2.0);
  float gx = g.x - s;
  float n = floor(gx);
  vec2 cell = vec2(gx - n, g.y - row) - 0.5;
  vec2 centre = uOrigin + vec2(n + s, row) * uPitch;
  float tc = dot(centre - c0, uN) / ext + 0.5;
  float k = clamp((lead - tc) / uBand, 0.0, 1.0);
  float e = k * k * (3.0 - 2.0 * k);
#ifdef OBJ
  float r = mix(uR0, 0.78, e);
  float aa = 0.9 / uPitch;
  // behind the line the new picture's dots grow (from uR0); ahead of it the old one is seen whole, or through dots
  float covered = k >= 1.0 ? 1.0 : (1.0 - smoothstep(r - aa, r + aa, length(cell))) * step(0.0001, k);
  if (uDotA > 0.0) a *= 1.0 - smoothstep(uDotA - aa, uDotA + aa, length(cell));
#else
  float r = e * 0.78;
  float aa = 0.9 / uPitch;
  float covered = k >= 1.0 ? 1.0 : (1.0 - smoothstep(r - aa, r + aa, length(cell))) * step(0.0001, k);
#endif
  float light = covered * (1.0 - smoothstep(0.0, 0.5, e)) * 0.24 * max(a.a, b.a) * uRim;
  vec3 tint = RIM;
  if (uLine > 0.5) {
    float t = dot(fc - c0, uN) / ext + 0.5;
    float d = (t - lead) * ext / uDpr;
    float line = smoothstep(-0.9, 0.0, d) * (1.0 - smoothstep(1.1, 2.1, d));
    float glow = exp(-pow(d / 9.0, 2.0)) * 0.16 * step(0.0, d);
#ifdef OBJ
    float live = uLive >= 0.0 ? uLive : smoothstep(0.0, 0.06, uP) * (1.0 - smoothstep(0.94, 1.0, uP));
#else
    float live = smoothstep(0.0, 0.06, uP) * (1.0 - smoothstep(0.94, 1.0, uP));
#endif
    // the picture stands in open space, no frame around it: the line dies away before the canvas's edges
    float open = smoothstep(0.0, 0.05, uv.x) * smoothstep(0.0, 0.05, 1.0 - uv.x) * smoothstep(0.0, 0.07, uv.y) * smoothstep(0.0, 0.07, 1.0 - uv.y);
    float l = (line * 0.92 + glow) * live * open;
    tint = mix(RIM, LIGHT, clamp(l / max(light + l, 1e-4), 0.0, 1.0));
    light += l;
  }
  light = clamp(light, 0.0, 1.0);
  vec4 c = mix(a, b, covered);
  o = vec4(tint * light, light) + c * (1.0 - light);
}`;

/**
 * The scan (card 2, owner 22 Nov 2026: the box must not become see-through by the same light that changes the
 * cards; “teknolojik, structural, bilişim alanında mantıklı”). It is the site's own idea made literal: structured
 * light, a regular pattern of light cast on an object to read its shape. A plane of light enters at the far corner
 * of the lid, crosses it, and goes down the walls as a horizontal slice of the box; ahead of it fine fringe lines
 * run over the dark shell (the pattern being read), behind it the shell is glass and what is inside stands
 * revealed. The slice itself is seen through the glass (its far edges, a faint sheet of light), the box's edges
 * light first as a wireframe, and when the plane reaches the foot the base answers once.
 * Geometry: the box's six outline corners and the near corner of its lid (KIT.box2), so every line lies on the
 * drawn box. uA is the black box, uB the glass box, both the whole stage.
 */
const FS_SCAN = `#version 300 es
precision highp float;
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uRes;
uniform float uK;      // device px per stage px
uniform float uDpr;
uniform float uP;
uniform float uLit;    // 0: the picture alone, without the light (a held frame)
uniform vec2 uPts[7];  // stage px: top, top-right, bottom-right, bottom, bottom-left, top-left, the lid's near corner
out vec4 o;
const vec3 LIGHT = vec3(0.50, 0.95, 0.91);
float segd(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
// the height at x of the bent line through l, c, r
float bent(float x, vec2 l, vec2 c, vec2 r) {
  return x < c.x ? mix(c.y, l.y, (c.x - x) / (c.x - l.x)) : mix(c.y, r.y, (x - c.x) / (r.x - c.x));
}
void main() {
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = vec2(fc.x / uRes.x, 1.0 - fc.y / uRes.y);
  vec2 st = fc / uK;
  vec4 a = texture(uA, uv);
  vec4 b = texture(uB, uv);
  vec2 T = uPts[0], TR = uPts[1], BR = uPts[2], F = uPts[3], BL = uPts[4], TL = uPts[5], C = uPts[6];
  // around the box (its reflection on the glass) the two pictures simply cross over
  float around = smoothstep(0.2, 0.85, uP);
  float sd = -1e5;
  for (int i = 0; i < 6; i++) {
    vec2 p0 = uPts[i];
    vec2 d = uPts[(i + 1) % 6] - p0;
    sd = max(sd, dot(st - p0, normalize(vec2(d.y, -d.x))));
  }
  if (sd > 40.0) {
    o = mix(a, b, around);
    return;
  }
  float aa = 0.75 / uK;
  float inside = 1.0 - smoothstep(-aa, aa, sd);
  // the plane's front: a bent line that crosses the lid from its far corner (D < 0) and then goes down the walls
  float lid = C.y - T.y;
  float wall = F.y - C.y;
  float t = clamp((uP - 0.07) / 0.83, 0.0, 1.0);
  float D = -lid + (lid + wall) * mix(t, t * t * (3.0 - 2.0 * t), 0.55);
  float top = bent(st.x, TL, C, TR);
  float yV = D <= 0.0 ? top + D : mix(top, bent(st.x, BL, F, BR), D / wall);
  float dv = st.y - yV;                       // below the front: positive
  float passed = 1.0 - smoothstep(-aa, aa, dv);
  vec4 c = mix(a, b, mix(around, passed, inside));
  if (uLit < 0.5) {
    o = c;
    return;
  }
  float css = uK / uDpr;                      // CSS px per stage px
  float dn = dv * 0.876 * css;                // distance from the front, across it
  float live = smoothstep(0.03, 0.09, uP) * (1.0 - smoothstep(0.9, 0.96, uP));
  float front = ((1.0 - smoothstep(0.55, 1.5, abs(dn))) * 0.95 + exp(-dn * dn / 64.0) * 0.3) * inside * live;
  // the fringe: fine lines running ahead of the front, over what is still dark
  float ahead = max(dn, 0.0);
  float lines = 1.0 - smoothstep(0.3, 0.95, abs(fract(ahead / 5.0 - uP * 16.0) - 0.5) * 5.0);
  float fringe = lines * exp(-ahead / 22.0) * step(0.6, dn) * 0.4 * inside * live;
  // the slice seen through the glass: its far edges and a faint sheet of light, while it goes down the walls
  float walls = step(0.0, D);
  float dB = (st.y - (bent(st.x, TL, T, TR) + max(D, 0.0))) * 0.876 * css;
  float slice = ((1.0 - smoothstep(0.5, 1.3, abs(dB))) * 0.32 + step(0.0, dB) * step(dn, 0.0) * 0.05) * inside * walls * live;
  // the box's edges as a wireframe: they come on from the top, stay on the dark shell, and leave with the scan
  float de = 1e5;
  for (int i = 0; i < 6; i++) de = min(de, segd(st, uPts[i], uPts[(i + 1) % 6]));
  de = min(de, min(segd(st, C, TL), min(segd(st, C, TR), segd(st, C, F)))) * css;
  float traced = 1.0 - smoothstep(-10.0, 10.0, st.y - mix(T.y - 12.0, F.y + 12.0, smoothstep(0.0, 0.12, uP)));
  float edges = ((1.0 - smoothstep(0.5, 1.4, de)) * 0.64 + exp(-de * de / 20.0) * 0.16) * traced * mix(1.0, 0.18, passed) * (1.0 - smoothstep(0.84, 0.96, uP));
  // where the front meets the three near edges
  float nodes = 0.0;
  for (int i = 0; i < 3; i++) {
    float x = i == 0 ? TL.x : i == 1 ? C.x : TR.x;
    float yn = D <= 0.0 ? bent(x, TL, C, TR) + D : mix(bent(x, TL, C, TR), bent(x, BL, F, BR), D / wall);
    float dd = length(st - vec2(x, yn)) * css;
    nodes += (1.0 - smoothstep(1.5, 2.8, dd)) + exp(-dd * dd / 30.0) * 0.5;
  }
  nodes *= walls * live;
  // the foot answers once when the plane arrives
  float dF = abs(st.y - bent(st.x, BL, F, BR)) * 0.876 * css;
  float lock = ((1.0 - smoothstep(0.6, 1.6, dF)) * 0.9 + exp(-dF * dF / 60.0) * 0.4) * (1.0 - smoothstep(0.0, 5.0, sd)) * step(TL.x, st.x) * step(st.x, TR.x)
    * smoothstep(0.86, 0.9, uP) * (1.0 - smoothstep(0.92, 1.0, uP));
  float light = clamp(front + fringe + slice + edges + nodes + lock, 0.0, 1.0);
  o = vec4(LIGHT * light, light) + c * (1.0 - light);
}`;

const FS_SPRITE = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexSize;
uniform float uAlpha;
uniform int uMode;
uniform vec4 uBox;   // cx, half width, side, front (sprite px)
uniform vec4 uBox2;  // original edge, new edge, output height, bevel (sprite px)
uniform vec4 uDst;
uniform float uK;    // device px per stage px
uniform vec4 uCut;   // kt, t0, ks, s0 (stage px): drawn only where y + kt x >= t0 or y - ks x >= s0
uniform float uCutOn;
uniform vec4 uOrb;   // the sphere in its picture: centre x, y, radius (uv); 0 off, 1 its reflections turned, 2 its image in the glass
uniform vec2 uTilt;  // how far the reflections are turned (radians: about the upright axis, about the level one)
uniform vec4 uFace;  // the glass: centre x, y, half width, half height of its top face (stage px)
#ifdef OBJ
uniform vec2 uOrg;   // where stage px (0, 0) lies in the target (device px): a slot's own origin
uniform vec2 uRes;   // the target's size (device px)
uniform vec4 uDotM;  // a part seen through the dot lattice: pitch (px), radius (share of a cell; 0: whole), origin (px)
uniform vec4 uTint;  // rgb multiplied in, and how much of it (an old, dull material)
uniform vec4 uGrow;  // the dots grow to whole across the part: whole left of x, as uDotM right of y (stage px); z > 0.5 on
uniform vec4 uGlass; // drawn only on a glass top face (an image in the glass): centre x, y, half width, half height (stage px); z > 0 on
#endif
in vec2 vQ;
out vec4 o;
void main() {
  vec2 uv = vQ;
  if (uOrb.w > 1.5) {
    // the sphere's image in the frosted glass: upside down, blurred, strongest where it touches and soon gone,
    // and only on the glass's top face
#ifdef OBJ
    vec2 st = (uDst.xy - uOrg + vQ * uDst.zw) / uK;
#else
    vec2 st = (uDst.xy + vQ * uDst.zw) / uK;
#endif
    float onGlass = 1.0 - smoothstep(0.93, 1.0, abs(st.x - uFace.x) / uFace.z + abs(st.y - uFace.y) / uFace.w);
    float depth = (vQ.y - (uOrb.y - uOrb.z)) / (2.0 * uOrb.z); // 0 at the image's top (the touching side), 1 at its far end
    vec4 c = texture(uTex, vec2(vQ.x, 1.0 - vQ.y), 3.4);
    float fade = (1.0 - smoothstep(0.02, 0.62, depth));
    o = c * uAlpha * fade * fade * onGlass;
    return;
  }
  if (uOrb.w > 0.5) {
    // a polished sphere shows its surroundings: its picture is read as that mirror image, and turning the
    // surroundings a little slides every reflection over the ball (the outline and its rim of light stay)
    vec2 d = (vQ - uOrb.xy) / uOrb.z;
    float r = length(d);
    if (r < 0.985) {
      vec3 n = vec3(d, sqrt(max(0.0, 1.0 - r * r)));
      float ca = cos(uTilt.x), sa = sin(uTilt.x);
      n = vec3(ca * n.x + sa * n.z, n.y, ca * n.z - sa * n.x);
      float cb = cos(uTilt.y), sb = sin(uTilt.y);
      n = vec3(n.x, cb * n.y + sb * n.z, cb * n.z - sb * n.y);
      vec2 w = n.z > 0.0 ? n.xy : normalize(n.xy);
      float hold = 1.0 - smoothstep(0.80, 0.985, r);
      uv = uOrb.xy + mix(d, w, hold) * uOrb.z;
    }
  }
  if (uMode == 1) {
    // rebuild the cube at another height: the top face and the lower edges stay, the sides are re-sampled
    float lx = vQ.x * uTexSize.x;
    float ly = vQ.y * uBox2.z;
    float topV = uBox.z + (uBox.w - uBox.z) * clamp(1.0 - abs(lx - uBox.x) / uBox.y, 0.0, 1.0);
    float d = ly - topV;
    float E0 = uBox2.x;
    float E2 = uBox2.y;
    float b = min(uBox2.w, 0.45 * E2);
    float sd;
    if (d <= b) sd = d;
    else if (d >= E2 - b) sd = d + (E0 - E2);
    else sd = b + (d - b) * (E0 - 2.0 * b) / max(E2 - 2.0 * b, 1e-3);
    uv = vec2(lx, topV + sd) / uTexSize;
  }
  o = texture(uTex, uv) * uAlpha;
#ifdef OBJ
  if (uTint.w > 0.0) o.rgb = mix(o.rgb, o.rgb * uTint.rgb, uTint.w);
  vec2 stp = (uDst.xy - uOrg + vQ * uDst.zw) / uK;
  float rad = uDotM.y;
  // where a light has passed, the dots have grown together (whole on its left, still dots on its right)
  if (uGrow.z > 0.5 && rad > 0.0) rad = mix(rad, 0.9, 1.0 - smoothstep(uGrow.x, uGrow.y, stp.x));
  if (rad > 0.0 && rad < 0.89) {
    // the lattice of the dawn band and of every change: rows half a step apart; a dot of this radius per cell
    vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uDotM.zw;
    vec2 g = fc / uDotM.x + 0.5;
    float row = floor(g.y);
    float gx = g.x - 0.5 * mod(row, 2.0);
    vec2 cell = vec2(gx - floor(gx), g.y - row) - 0.5;
    float aa = 0.9 / uDotM.x;
    o *= 1.0 - smoothstep(rad - aa, rad + aa, length(cell));
  }
  if (uGlass.z > 0.0) o *= 1.0 - smoothstep(0.985, 1.0, abs(stp.x - uGlass.x) / uGlass.z + abs(stp.y - uGlass.y) / uGlass.w);
#endif
  if (uCutOn > 0.5) {
#ifdef OBJ
    vec2 st = (uDst.xy - uOrg + vQ * uDst.zw) / uK;
#else
    vec2 st = (uDst.xy + vQ * uDst.zw) / uK;
#endif
    float t = st.y + uCut.x * st.x;
    float s = st.y - uCut.z * st.x;
    o *= max(smoothstep(uCut.y - 0.75, uCut.y + 0.25, t), smoothstep(uCut.w - 0.75, uCut.w + 0.25, s));
  }
}`;

const FS_SHAPE = `#version 300 es
precision highp float;
uniform int uShape;    // 0 soft rhombus, 1 soft ellipse, 2 lit rhombus outline, 3 lit dot, 4 soft segment, 5 lit segment, 6 lit ring on the ground
uniform vec4 uGeo;     // centre x, y, half width, half height (quad px) | segment x0, y0, x1, y1
uniform vec2 uSoft;    // softness, core width (px)
uniform vec4 uColor;   // premultiplied
uniform vec4 uDst;
#ifdef OBJ
// the objects' own kinds: 7 a dotted rhombus on a surface, 8 a lit rhombus outline that charges and beats, 9 a dotted
// segment, 10 a lit segment drawn as far as it has come, with a pulse running along it
uniform vec4 uExtra;   // 7, 9: pitch, dot radius (px) | 8: charge, head, where the wave is, how bright | 10: how far, pulse at, its length, how bright
uniform vec4 uExtra2;  // 8: how long the wave is, 1: once around (a closed loop) instead of up both sides | 10: its middle white (a lit rail), its glow's strength
// 11 a lit ring rail lying on the ground: uExtra the mark's angle, its half width (radians), how bright, its middle white;
// uExtra2 a pulse's angle, its half width, how bright, and the ring's own light
#endif
in vec2 vQ;
out vec4 o;
float segd(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
void main() {
  vec2 px = vQ * uDst.zw;
  float a = 0.0;
#ifdef OBJ
  float hot = 0.0;   // how much of the light is white-hot (a pulse's core)
  float halo = 0.0;  // a wider glow around a pulse
#endif
  if (uShape == 0 || uShape == 2) {
    vec2 q = abs(px - uGeo.xy) / uGeo.zw;
    float sd = (q.x + q.y - 1.0) * (uGeo.z * uGeo.w) / length(uGeo.zw);
    if (uShape == 0) a = 1.0 - smoothstep(-uSoft.x * 0.6, uSoft.x, sd);
    else a = (1.0 - smoothstep(uSoft.y * 0.5, uSoft.y * 0.5 + 1.0, abs(sd))) + exp(-pow(sd / uSoft.x, 2.0)) * 0.32;
  } else if (uShape == 1) {
    float r = length((px - uGeo.xy) / uGeo.zw);
    float sd = (r - 1.0) * min(uGeo.z, uGeo.w);
    a = 1.0 - smoothstep(-uSoft.x * 0.6, uSoft.x, sd);
  } else if (uShape == 3) {
    float r = length((px - uGeo.xy) / uGeo.zw);
    a = (1.0 - smoothstep(0.55, 1.0, r)) + exp(-r * r * 0.9) * 0.45;
#ifdef OBJ
  } else if (uShape == 7) {
    // round dots at an even pitch along the four edges, one on every corner, flattened as the surface they lie on
    vec2 c = uGeo.xy;
    vec2 h = uGeo.zw;
    float squash = h.y / h.x;
    float best = 1e5;
    for (int i = 0; i < 4; i++) {
      vec2 A = i == 0 ? c + vec2(-h.x, 0.0) : i == 1 ? c + vec2(0.0, -h.y) : i == 2 ? c + vec2(h.x, 0.0) : c + vec2(0.0, h.y);
      vec2 B = i == 0 ? c + vec2(0.0, -h.y) : i == 1 ? c + vec2(h.x, 0.0) : i == 2 ? c + vec2(0.0, h.y) : c + vec2(-h.x, 0.0);
      vec2 d = B - A;
      float len = length(d);
      float n = max(1.0, floor(len / uExtra.x + 0.5));
      float s = clamp(dot(px - A, d) / (len * len), 0.0, 1.0);
      vec2 q = (px - (A + d * (floor(s * n + 0.5) / n))) / vec2(1.0, squash);
      best = min(best, length(q));
    }
    a = 1.0 - smoothstep(uExtra.y - 0.7, uExtra.y + 0.7, best);
  } else if (uShape == 8) {
    // the outline as kind 2; lit from the front corner (0) up both sides (the side corners at 0.5) to the back (1) as
    // far as the charge, a brighter head where it is, and a wave of light running along the same path
    vec2 q = abs(px - uGeo.xy) / uGeo.zw;
    float sd = (q.x + q.y - 1.0) * (uGeo.z * uGeo.w) / length(uGeo.zw);
    float line = (1.0 - smoothstep(uSoft.y * 0.5, uSoft.y * 0.5 + 1.0, abs(sd))) + exp(-pow(sd / uSoft.x, 2.0)) * 0.32;
    float qx = clamp(q.x, 0.0, 1.0);
    float lit;
    float head;
    float wave;
    if (uExtra2.y > 0.5) {
      // once around, clockwise from the front corner: the left corner at 0.25, the back one at 0.5, the right one at 0.75
      bool left = px.x < uGeo.x;
      bool front = px.y >= uGeo.y;
      float m = left ? (front ? 0.25 * qx : 0.5 - 0.25 * qx) : (front ? 1.0 - 0.25 * qx : 0.5 + 0.25 * qx);
      float dw = abs(fract(m - uExtra.z + 0.5) - 0.5);
      wave = uExtra.w * exp(-pow(dw / max(uExtra2.x, 1e-3), 2.0));
      lit = 1.0;
      head = 0.0;
    } else {
      float m = px.y >= uGeo.y ? 0.5 * qx : 1.0 - 0.5 * qx;
      lit = 1.0 - smoothstep(uExtra.x - 0.015, uExtra.x + 0.004, m);
      head = uExtra.y * exp(-pow((m - uExtra.x) / 0.03, 2.0)) * step(0.0001, uExtra.x);
      wave = uExtra.w * exp(-pow((m - uExtra.z) / max(uExtra2.x, 1e-3), 2.0));
    }
    a = line * (lit * (1.0 + wave) + head);
    hot = clamp(wave * 0.75, 0.0, 0.8) * lit;
    halo = exp(-pow(sd / (uSoft.x * 2.6), 2.0)) * wave * 0.4 * lit;
  } else if (uShape == 9) {
    // round dots at an even pitch along a segment, one at each end
    vec2 A = uGeo.xy;
    vec2 d = uGeo.zw - A;
    float len = length(d);
    float n = max(1.0, floor(len / uExtra.x + 0.5));
    float s = clamp(dot(px - A, d) / (len * len), 0.0, 1.0);
    a = 1.0 - smoothstep(uExtra.y - 0.7, uExtra.y + 0.7, length(px - (A + d * (floor(s * n + 0.5) / n))));
  } else if (uShape == 10) {
    // a lit segment drawn from its start as far as uExtra.x (0..1), and a pulse running along it
    vec2 A = uGeo.xy;
    vec2 d = uGeo.zw - A;
    float s = dot(px - A, d) / dot(d, d);
    float dist = length(px - (A + d * clamp(s, 0.0, 1.0)));
    float gk = uExtra2.y > 0.0 ? uExtra2.y : 0.32;
    float line = (1.0 - smoothstep(uSoft.y * 0.5, uSoft.y * 0.5 + 1.0, dist)) + exp(-pow(dist / uSoft.x, 2.0)) * gk;
    float drawn = 1.0 - smoothstep(uExtra.x - 0.003, uExtra.x + 0.003, s);
    // (drawn whole and ending on a mitre: the mitre is its end, not s = 1, or the joint's outer wedge goes unlit)
    if (uExtra2.w < 9.0 && uExtra.x >= 1.0) drawn = 1.0;
    float pulse = uExtra.w * exp(-pow((s - uExtra.y) / max(uExtra.z, 1e-3), 2.0));
    a = line * drawn * (1.0 + pulse);
    // a lit rail (the hero's): its core whiter towards the middle
    float mid = uExtra2.x * (1.0 - smoothstep(0.0, max(uSoft.y * 0.5, 0.5), dist));
    hot = clamp(max(pulse * 0.75, mid * 0.8), 0.0, 0.8) * drawn;
    halo = exp(-pow(dist / (uSoft.x * 2.6), 2.0)) * pulse * 0.4 * drawn;
    // a polyline's inner joints (uExtra2.z at its start, .w at its end: the joint's mitre, as the angle of the two
    // segments' mean direction; 10 where the segment ends free, with its round cap): the plane is cut along the mitre,
    // so two segments share their joint without overlapping (a bright tick at every joint along a curve) or a gap
    float keep = 1.0;
    if (uExtra2.z < 9.0) keep *= step(0.0, dot(px - A, vec2(cos(uExtra2.z), sin(uExtra2.z))));
    if (uExtra2.w < 9.0) keep *= step(0.0, dot(uGeo.zw - px, vec2(cos(uExtra2.w), sin(uExtra2.w))));
    a *= keep;
    hot *= keep;
    halo *= keep;
  } else if (uShape == 11) {
    // a circle lying on the ground, seen flattened (as kind 6), lit as a rail: its own light, a brighter arc where its
    // mark is, and a pulse running round it
    vec2 q = (px - uGeo.xy) / vec2(1.0, uGeo.w / uGeo.z);
    float d = abs(length(q) - uGeo.z);
    float th = atan(q.y, q.x);
    float dm = abs(mod(th - uExtra.x + 3.14159265, 6.2831853) - 3.14159265);
    float mark = uExtra.z * (1.0 - smoothstep(uExtra.y * 0.6, uExtra.y, dm));
    float dp = abs(mod(th - uExtra2.x + 3.14159265, 6.2831853) - 3.14159265);
    float pulse = uExtra2.z * exp(-pow(dp / max(uExtra2.y, 1e-3), 2.0));
    float line = (1.0 - smoothstep(uSoft.y * 0.5, uSoft.y * 0.5 + 1.0, d)) + exp(-pow(d / uSoft.x, 2.0)) * 0.45;
    a = line * (uExtra2.w + mark + pulse);
    float mid = uExtra.w * (1.0 - smoothstep(0.0, max(uSoft.y * 0.5, 0.5), d));
    hot = clamp(max((mark + pulse) * 0.7, mid * 0.8 * min(1.0, uExtra2.w + mark)), 0.0, 0.85);
    halo = exp(-pow(d / (uSoft.x * 2.6), 2.0)) * (mark + pulse) * 0.45;
#endif
  } else if (uShape == 6) {
    // a circle of radius uGeo.z lying on the platform, seen flattened to uGeo.w / uGeo.z: measured on the platform,
    // so its line is as thin at the near and far side as the flattening makes it
    vec2 q = (px - uGeo.xy) / vec2(1.0, uGeo.w / uGeo.z);
    float d = abs(length(q) - uGeo.z);
    a = (1.0 - smoothstep(uSoft.y * 0.5, uSoft.y * 0.5 + 1.0, d)) + exp(-pow(d / uSoft.x, 2.0)) * 0.32;
  } else {
    float d = segd(px, uGeo.xy, uGeo.zw);
    if (uShape == 4) a = exp(-pow(d / uSoft.x, 2.0));
    else a = (1.0 - smoothstep(uSoft.y * 0.5, uSoft.y * 0.5 + 1.0, d)) + exp(-pow(d / uSoft.x, 2.0)) * 0.32;
  }
#ifdef OBJ
  o = uColor * clamp(a + halo, 0.0, 1.0);
  o.rgb = mix(o.rgb, vec3(0.88, 1.0, 0.98) * o.a, hot);
#else
  o = uColor * clamp(a, 0.0, 1.0);
#endif
}`;

/* ---------------------------------------------------------------------------------------------- */
/*  helpers                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoother = (x: number) => {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const ramp = (a: number, b: number, x: number) => clamp01((x - a) / (b - a));

interface Tex {
  tex: WebGLTexture;
  w: number;
  h: number;
  flip: boolean;
}

/* ---------------------------------------------------------------------------------------------- */

export function createStage(host: HTMLElement, opt: StageOptions): Stage | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  // Shaders compile on the GPU process's own thread where the browser allows it (KHR_parallel_shader_compile):
  // linking never blocks the page, the stage simply reports “not ready” until it is done.
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  const program = (vs: string, fs: string) => {
    const pr = gl.createProgram()!;
    const shaders = [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ].map(([type, src]) => {
      const sh = gl.createShader(type as number)!;
      gl.shaderSource(sh, src as string);
      gl.compileShader(sh);
      gl.attachShader(pr, sh);
      return sh;
    });
    gl.bindAttribLocation(pr, 0, 'p');
    gl.linkProgram(pr);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      pr,
      shaders,
      u(name: string) {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(pr, name));
        return cache.get(name)!;
      },
    };
  };
  const P = { dots: program(VS_FULL, FS_DOTS), sprite: program(VS_QUAD, FS_SPRITE), shape: program(VS_QUAD, FS_SHAPE), scan: program(VS_FULL, FS_SCAN) };
  const progs = [P.dots, P.sprite, P.shape, P.scan];
  /**
   * The service objects draw with the same three programs built once more with `#define OBJ` (a slot's origin, the
   * two shapes of their own, the lattice inside a slot): the scenes' programs stay exactly as they were, to the last
   * bit of their output. Built only when objects are first loaded (objectsLoad).
   */
  type Prog = ReturnType<typeof program>;
  let O: { dots: Prog; sprite: Prog; shape: Prog } | null = null;
  let oCompiled = false;
  let inObj = false; // drawing a slot: the objects' programs
  const withObj = (fs: string) => fs.replace('#version 300 es\n', '#version 300 es\n#define OBJ\n');
  const objPrograms = () => {
    if (O) return;
    O = { dots: program(VS_FULL, withObj(FS_DOTS)), sprite: program(VS_QUAD, withObj(FS_SPRITE)), shape: program(VS_QUAD, withObj(FS_SHAPE)) };
    const list = [O.dots, O.sprite, O.shape];
    const check = () => {
      if (lost) return;
      if (parallel && !list.every((p) => gl.getProgramParameter(p.pr, parallel.COMPLETION_STATUS_KHR))) {
        requestAnimationFrame(check);
        return;
      }
      if (!list.every((p) => gl.getProgramParameter(p.pr, gl.LINK_STATUS))) {
        list.forEach((p) => p.shaders.forEach((sh) => gl.getShaderInfoLog(sh) && console.warn('[objects]', gl.getShaderInfoLog(sh))));
        return;
      }
      oCompiled = true;
    };
    check();
  };
  let compiled = false;
  let failed = false;
  const compiling = new Promise<boolean>((resolve) => {
    const check = () => {
      if (parallel && !progs.every((p) => gl.getProgramParameter(p.pr, parallel.COMPLETION_STATUS_KHR))) {
        requestAnimationFrame(check);
        return;
      }
      if (!progs.every((p) => gl.getProgramParameter(p.pr, gl.LINK_STATUS))) {
        progs.forEach((p) => p.shaders.forEach((sh) => gl.getShaderInfoLog(sh) && console.warn('[scene]', gl.getShaderInfoLog(sh))));
        failed = true;
        resolve(false);
        return;
      }
      compiled = true;
      resolve(true);
    };
    check();
  });
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const empty = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, empty);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  host.appendChild(canvas);
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    canvas.style.visibility = 'hidden';
  });

  /* textures -------------------------------------------------------------------------------- */
  const texByKey = new Map<string, Tex>();
  const pending = new Map<string, Promise<void>>();
  /** flat pictures that a small slot reads at a fraction of their size: they get mipmaps after all (objectsLoad) */
  const mipKeys = new Set<string>();
  const upload = (key: string, src: TexImageSource, w: number, h: number, premultiply: boolean) => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    // the stage and its patches are drawn at about their own size: no mipmaps (they would only soften them, and a
    // 2108 px stage would carry a third more memory for nothing); the loose parts are drawn at many sizes
    const flat = (key.startsWith('stage:') || key.startsWith('patch:') || key === 'obj:slab' || key.startsWith('obj:part-')) && !mipKeys.has(key);
    if (!flat) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flat ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const t = { tex, w, h, flip: false };
    texByKey.set(key, t);
    return t;
  };
  /**
   * Decoded off the main thread (ImageBitmap, already premultiplied), then uploaded one per frame and only
   * after the shaders are built: an upload never waits behind the compiler, and no frame does more than one.
   */
  let uploads: Promise<unknown> = Promise.resolve();
  const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
  const fetchTex = (key: string, url: string) => {
    if (texByKey.has(key)) return Promise.resolve();
    if (!pending.has(key)) {
      const viaImage = () => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        return img.decode().then(() => ({ src: img as TexImageSource, w: img.naturalWidth, h: img.naturalHeight, pre: true, close: () => {} }));
      };
      const decoded =
        typeof createImageBitmap === 'function'
          ? fetch(url)
              .then((r) => r.blob())
              .then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply' }))
              .then((bm) => ({ src: bm as TexImageSource, w: bm.width, h: bm.height, pre: false, close: () => bm.close() }))
              .catch(viaImage)
          : viaImage();
      const job = Promise.all([decoded, compiling]).then(([d]) => {
        uploads = uploads.then(nextFrame).then(() => {
          if (!lost && !texByKey.has(key)) upload(key, d.src, d.w, d.h, d.pre);
          d.close();
        });
        return uploads;
      });
      pending.set(
        key,
        job.then(
          () => undefined,
          () => undefined,
        ),
      );
    }
    return pending.get(key)!;
  };
  const imgUrl = (img: HTMLImageElement) => {
    const set = img.dataset.srcset ?? '';
    const small = set.split(',')[0]?.trim().split(' ')[0];
    return canvas.width > 620 || !small ? img.dataset.src || img.src : small;
  };
  const imgTex = (img: HTMLImageElement): Tex | null => texByKey.get('img:' + (img.dataset.src || img.src)) ?? null;
  /**
   * The stage is one picture (the empty platform) and each scene's fixed part is a patch over it. Both come at the
   * size the stage is drawn (1054 px wide) and at twice that: the canvas is up to 1900 device px wide, and a
   * picture stretched to nearly twice its size shows every edge as a blur (that was the “pikselli” look).
   */
  const big = () => canvas.width > SMALL;
  // (stage and patches always come from the same size, so the platform inside a patch and around it is the same picture)
  const stageUrl = () => `/media/exec/base/empty-${big() ? 2108 : 1054}w.webp`;
  const patchUrl = (name: string) => `/media/exec/base/${name}-${big() ? '2x' : '1x'}.webp`;
  const patches = KIT.patches as Record<string, { x: number; y: number; w: number; h: number }>;
  const emptyTex = () => texByKey.get('stage:empty') ?? null;
  const patchTex = (name: string) => texByKey.get('patch:' + name) ?? null;
  /** the fixed parts a scene needs (not the empty stage itself) */
  const partsOf = (s: MotionScene) => [...new Set([...s.base, ...(s.front ? [s.front.img] : [])])].filter((b) => b !== 'empty');

  /* geometry ------------------------------------------------------------------------------ */
  let dpr = 1;
  let k = 1; // device px per stage px
  // where stage px (0, 0) lies in the target being drawn (device px), and that target's size when it is not the
  // canvas: both only ever set while a slot of the service objects is drawn (stage.objects)
  let ox = 0;
  let oy = 0;
  let tgt: { w: number; h: number } | null = null;
  let lat: Lattice = { pitch: 5.5, stagger: 0.5, ox: 0, oy: 0 };
  const N: [number, number] = [Math.cos(opt.angle), Math.sin(opt.angle)];
  const ext = () => Math.abs(N[0]) * SW + Math.abs(N[1]) * SH;
  /** position along the sweep, 0 at the first corner, 1 at the last (stage px in) */
  const sweep = (x: number, y: number) => ((x - SW / 2) * N[0] + (y - SH / 2) * N[1]) / ext() + 0.5;
  /**
   * The light only matters where there is something to light: the platform and what stands on it lie between
   * 0.21 and 0.77 of the frame's diagonal. The sweep runs over that stretch (with a margin, plus the band in
   * which the last dots grow), so every frame of a change shows the change instead of an empty frame edge.
   */
  const LEAD: [number, number] = [0.18, 0.8 + opt.band + 0.02];

  /**
   * The canvas's box is given a whole number of device px, and the canvas is made that many px.
   *
   * Its host's box is rarely one (930.28 CSS px wide at 2×: 1860.56 device px). Filling that box, a canvas of
   * round(clientWidth × dpr) = 1860 px is laid over the 1861 px the box covers and resampled by the compositor:
   * softest in the middle of the picture, where the drift is half a px, which is where everything stands. And how
   * many px such a box covers depends on where its edges fall (1860 or 1861): it changes as the section takes hold.
   * A box of a whole number of px covers exactly that many wherever it lies, so the canvas is drawn px for px, and
   * the drop's stand-in (drop.ts) can be laid on the very px the stage draws the sphere on.
   *
   * Where the screen has a whole number of px to the CSS px, the box is a whole number of CSS px as well: the same
   * then holds under a device emulation (developer tools lay the page out in CSS px and scale the result).
   */
  let boxW = 1; // the canvas's box, device px
  let boxH = 1;
  let scale = 1; // device px to the CSS px
  /**
   * The canvas's px to a device px. One, up to two px to the CSS px. Past that, still one while the canvas is no
   * wider than the small pictures are (1120 px): a phone of three px to the CSS px has a canvas of about 1050 px,
   * the 1× pictures at their own size, drawn px for px instead of at two thirds and scaled up by the compositor.
   * Wider than that (a desktop screen of three px to the CSS px), two to the CSS px, scaled.
   */
  const shareOf = (w: number, d: number) => Math.min(1, Math.max(2, Math.min(d, (SMALL * d) / Math.max(1, w))) / d);
  const resize = () => {
    const d = window.devicePixelRatio || 1;
    const cs = getComputedStyle(host);
    const r = host.getBoundingClientRect();
    // the host's box inside its border, with its fractions (clientWidth is rounded)
    const pw = r.width - (parseFloat(cs.borderLeftWidth) || 0) - (parseFloat(cs.borderRightWidth) || 0);
    const ph = r.height - (parseFloat(cs.borderTopWidth) || 0) - (parseFloat(cs.borderBottomWidth) || 0);
    const whole = Math.abs(d - Math.round(d)) < 1e-3;
    scale = d;
    boxW = Math.max(1, whole ? Math.round(pw) * Math.round(d) : Math.round(pw * d));
    boxH = Math.max(1, whole ? Math.round(ph) * Math.round(d) : Math.round(ph * d));
    // (as the host's own size plus the fraction that makes it whole: between two calls, while a window is being
    // dragged, the canvas still follows its host. The browser keeps lengths in 64ths of a device px and cuts off
    // the rest; a quarter of a 64th more, and what it keeps is the whole number)
    const nudge = 0.25 / 64 / d;
    canvas.style.width = `calc(100% + ${(boxW / d - pw + nudge).toFixed(5)}px)`;
    canvas.style.height = `calc(100% + ${(boxH / d - ph + nudge).toFixed(5)}px)`;
    const f = shareOf(boxW, d);
    dpr = d * f;
    const w = Math.max(1, Math.round(boxW * f));
    const h = Math.max(1, Math.round(boxH * f));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      snaps.forEach((s) => (s.key = ''));
      holds.forEach((s) => (s.key = ''));
      replay = null;
    }
    k = canvas.width / SW;
    lat = opt.lattice();
    last = '';
  };

  /* snapshots of moving scenes at rest, for the change between cards ---------------------------- */
  interface Snap {
    fb: WebGLFramebuffer;
    tex: WebGLTexture;
    w: number;
    h: number;
    key: string;
  }
  const snaps: Snap[] = [];
  /** a canvas-sized target in a slot of a list, made (or made again after a resize) and bound, cleared */
  const target = (list: Snap[], slot: number): Snap => {
    let sn = list[slot];
    if (!sn || sn.w !== canvas.width || sn.h !== canvas.height) {
      if (sn) {
        gl.deleteFramebuffer(sn.fb);
        gl.deleteTexture(sn.tex);
      }
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      sn = list[slot] = { fb, tex, w: canvas.width, h: canvas.height, key: '' };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, sn.fb);
    gl.viewport(0, 0, sn.w, sn.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return sn;
  };
  const snap = (slot: number, s: MotionScene, q: 0 | 1): Tex | null => {
    if (!sceneReady(s)) return null;
    const key = s.id + ':' + q + lk(s);
    let sn = snaps[slot];
    if (!sn || sn.w !== canvas.width || sn.h !== canvas.height || sn.key !== key) {
      sn = target(snaps, slot);
      drawScene(s, q === 0 ? 0 : 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      sn.key = key;
    }
    return { tex: sn.tex, w: sn.w, h: sn.h, flip: true };
  };
  /* frozen frames: two targets taken in turn, since a frozen frame may itself show one (a second cut) */
  const holds: Snap[] = [];
  let holdSlot = 0;
  let holdId = 0;
  /** draws the frame on screen once more, into whatever target is bound; `bare`: without the line of light
   *  (a held frame keeps the picture as it stood, and the change that starts from it brings its own line) */
  let replay: ((bare: boolean) => void) | null = null;
  const holdTex = (id: number): Tex | null => {
    const sn = holds.find((h) => h && h.key === 'held:' + id && h.w === canvas.width && h.h === canvas.height);
    return sn ? { tex: sn.tex, w: sn.w, h: sn.h, flip: true } : null;
  };

  /* drawing primitives ---------------------------------------------------------------------- */
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  const dots = (a: Tex | null, b: Tex | null, p: number, line: boolean, rim: number, view?: { x: number; y: number; w: number; h: number; r0: number; dotA: number; lead: [number, number]; live?: number }) => {
    const L = lat;
    const U = inObj && O ? O.dots : P.dots;
    gl.useProgram(U.pr);
    gl.uniform2f(U.u('uRes'), canvas.width, canvas.height);
    if (view) gl.uniform4f(U.u('uView'), view.x, view.y, view.w, view.h);
    else gl.uniform4f(U.u('uView'), 0, 0, canvas.width, canvas.height);
    gl.uniform1f(U.u('uR0'), view ? view.r0 : 0);
    gl.uniform1f(U.u('uDotA'), view ? view.dotA : 0);
    gl.uniform1f(U.u('uLive'), view?.live ?? -1);
    gl.uniform1f(U.u('uP'), p);
    gl.uniform1f(U.u('uPitch'), L.pitch * dpr);
    gl.uniform1f(U.u('uStagger'), L.stagger);
    gl.uniform2f(U.u('uOrigin'), view ? 0 : L.ox * dpr, view ? 0 : L.oy * dpr);
    gl.uniform2f(U.u('uN'), N[0], N[1]);
    gl.uniform1f(U.u('uBand'), opt.band);
    gl.uniform1f(U.u('uLine'), line && opt.line ? 1 : 0);
    gl.uniform1f(U.u('uRim'), rim);
    gl.uniform1f(U.u('uDpr'), dpr);
    gl.uniform2f(U.u('uHas'), a ? 1 : 0, b ? 1 : 0);
    gl.uniform1f(U.u('uFlipA'), a?.flip ? 1 : 0);
    gl.uniform1f(U.u('uFlipB'), b?.flip ? 1 : 0);
    gl.uniform2f(U.u('uLead'), view ? view.lead[0] : LEAD[0], view ? view.lead[1] : LEAD[1]);
    gl.uniform1i(U.u('uA'), 0);
    gl.uniform1i(U.u('uB'), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a?.tex ?? empty);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b?.tex ?? empty);
    quad();
  };

  /**
   * A frame with the light's line still crossing it: the frame is drawn into a target of its own and shown through
   * the light's program at that point of the sweep (both pictures the same: only the line is added). For the
   * moments after the light has left the platform and the parts already move, while its line runs out of the frame.
   */
  const under = (draw: () => void, light: number) => {
    const sn = target(snaps, 2);
    sn.key = '';
    draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const t: Tex = { tex: sn.tex, w: sn.w, h: sn.h, flip: true };
    dots(t, t, light, true, 1);
  };

  const B2 = KIT.box2;
  const boxPts = new Float32Array([...B2.top, ...B2.tr, ...B2.br, ...B2.bottom, ...B2.bl, ...B2.tl, ...B2.lid]);
  /** the scan between two pictures of the box (FS_SCAN) */
  const scanDraw = (a: Tex, b: Tex, p: number, lit: boolean) => {
    const U = P.scan;
    gl.useProgram(U.pr);
    gl.uniform2f(U.u('uRes'), canvas.width, canvas.height);
    gl.uniform1f(U.u('uK'), k);
    gl.uniform1f(U.u('uDpr'), dpr);
    gl.uniform1f(U.u('uP'), p);
    gl.uniform1f(U.u('uLit'), lit ? 1 : 0);
    gl.uniform2fv(U.u('uPts'), boxPts);
    gl.uniform1i(U.u('uA'), 0);
    gl.uniform1i(U.u('uB'), 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.tex);
    quad();
  };

  const sprite = (
    t: Tex,
    x: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    box?: { E0: number; E2: number; outH: number; m?: [number, number, number, number, number] },
    cut?: { kt: number; t0: number; ks: number; s0: number },
    orb = 0,
    face?: Diamond,
  ) => {
    const U = inObj && O ? O.sprite : P.sprite;
    const L0 = lat;
    gl.useProgram(U.pr);
    gl.uniform2f(U.u('uRes'), tgt ? tgt.w : canvas.width, tgt ? tgt.h : canvas.height);
    gl.uniform4f(U.u('uDst'), ox + x * k, oy + y * k, w * k, h * k);
    gl.uniform2f(U.u('uOrg'), ox, oy);
    if (inObj) {
      gl.uniform4f(U.u('uDotM'), L0.pitch * dpr, partDot, latX, latY);
      gl.uniform4f(U.u('uTint'), partTint[0], partTint[1], partTint[2], partTint[3]);
      gl.uniform4f(U.u('uGrow'), partGrow ? partGrow[0] : 0, partGrow ? partGrow[1] : 0, partGrow ? 1 : 0, 0);
      gl.uniform4f(U.u('uGlass'), partGlass ? partGlass.cx : 0, partGlass ? partGlass.cy : 0, partGlass ? partGlass.hw : 0, partGlass ? partGlass.hh : 1);
    }
    gl.uniform2f(U.u('uTexSize'), t.w, t.h);
    gl.uniform1f(U.u('uAlpha'), alpha);
    gl.uniform1f(U.u('uK'), k);
    gl.uniform1f(U.u('uCutOn'), cut ? 1 : 0);
    gl.uniform4f(U.u('uOrb'), KIT.sphere.cx, KIT.sphere.cy, KIT.sphere.r, orb);
    if (orb) {
      gl.uniform2f(U.u('uTilt'), tilt[0], tilt[1]);
      if (face) gl.uniform4f(U.u('uFace'), face.cx, face.cy, face.hw, face.hh);
      else gl.uniform4f(U.u('uFace'), FACE.cx, FACE.cy, FACE.a, FACE.b);
    }
    if (cut) gl.uniform4f(U.u('uCut'), cut.kt, cut.t0, cut.ks, cut.s0);
    gl.uniform1i(U.u('uMode'), box ? 1 : 0);
    if (box) {
      if (box.m) {
        // another cube's own metrics: cx, half width, side, front, bevel (the objects' posts)
        gl.uniform4f(U.u('uBox'), box.m[0], box.m[1], box.m[2], box.m[3]);
        gl.uniform4f(U.u('uBox2'), box.E0, box.E2, box.outH, box.m[4]);
      } else {
        const B = KIT.box;
        gl.uniform4f(U.u('uBox'), B.cx, (B.right - B.left) / 2, B.side, B.front);
        gl.uniform4f(U.u('uBox2'), box.E0, box.E2, box.outH, (B.base - B.side) * 0.07);
      }
    }
    gl.uniform1i(U.u('uTex'), 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    quad();
  };

  /** shapes in stage px; geo relative to the quad's top-left */
  const shape = (
    kind: number,
    x: number,
    y: number,
    w: number,
    h: number,
    geo: [number, number, number, number],
    soft: number,
    core: number,
    color: [number, number, number],
    alpha: number,
    extra?: [number, number, number, number],
    extra2?: [number, number, number, number],
  ) => {
    if (alpha <= 0.002) return;
    const U = inObj && O ? O.shape : P.shape;
    gl.useProgram(U.pr);
    gl.uniform2f(U.u('uRes'), tgt ? tgt.w : canvas.width, tgt ? tgt.h : canvas.height);
    gl.uniform4f(U.u('uDst'), ox + x * k, oy + y * k, w * k, h * k);
    if (extra) gl.uniform4f(U.u('uExtra'), extra[0], extra[1], extra[2], extra[3]);
    if (extra2) gl.uniform4f(U.u('uExtra2'), extra2[0], extra2[1], extra2[2], extra2[3]);
    gl.uniform1i(U.u('uShape'), kind);
    gl.uniform4f(U.u('uGeo'), geo[0] * k, geo[1] * k, geo[2] * k, geo[3] * k);
    gl.uniform2f(U.u('uSoft'), soft * k, Math.max(1.2 * dpr, core * k));
    gl.uniform4f(U.u('uColor'), color[0] * alpha, color[1] * alpha, color[2] * alpha, alpha);
    quad();
  };
  const BLACK: [number, number, number] = [0, 0, 0.01];

  /* pieces -------------------------------------------------------------------------------- */
  interface State {
    x: number;
    y: number;
    lift: number;
    m: number;
    alpha: number;
    lit: number;
    depth: number;
    /** it is being lowered into its place (or stands in it): drawn in depth order, behind what is nearer */
    seated: boolean;
    /** how much of its shadow on the platform is left (a seated piece casts none there) */
    shade: number;
  }

  /**
   * Inside a card the parts glide from where they lie to where they belong, all on their way together: a slight
   * wave from the back of the platform to the front, each path long enough to follow, a soft start and a soft
   * landing, gently bowed so that parts which cross do not run through each other. No light brings the order:
   * the light only carries the change from one card to the next. Times are shares of the assembly (0..1).
   */
  const WAVE = 0.2; // the last piece sets off this much later than the first
  const DUR = 0.7; // each path takes this share of the assembly
  const timing = (s: MotionScene) => {
    const cached = (s as MotionScene & { _t?: { dep: number; arr: number }[] })._t;
    if (cached) return cached;
    const n = s.pieces.length;
    const t: { dep: number; arr: number }[] = new Array(n);
    s.pieces
      .map((pc, i) => ({ i, at: sweep(pc.b[0], pc.b[1]) }))
      .sort((a, b) => a.at - b.at)
      .forEach((o, rank) => {
        const dep = WAVE * (n > 1 ? rank / (n - 1) : 0);
        t[o.i] = { dep, arr: dep + DUR };
      });
    // a piece that comes to rest on another one lands just after it
    s.pieces.forEach((pc, i) => {
      if (pc.on === undefined) return;
      const arr = Math.max(t[i].arr, t[pc.on].arr + 0.06);
      t[i] = { dep: Math.max(t[i].dep, arr - DUR * 0.85), arr };
    });
    // everything is in place by 0.94 and lit by the end
    t.forEach((x) => {
      if (x.arr > 0.94) {
        const d = x.arr - 0.94;
        x.arr -= d;
        x.dep = Math.max(0, x.dep - d);
      }
    });
    (s as MotionScene & { _t: typeof t })._t = t;
    return t;
  };

  const stateOf = (s: MotionScene, i: number, q: number): State => {
    const pc = s.pieces[i];
    const T = timing(s)[i];
    // soft at both ends, but seen to move from its first frames (the plain curve spends a tenth of a second on
    // its first pixel: the parts are to set off the moment the light is through)
    const t = ramp(T.dep, T.arr, q);
    // a piece that is seated: lifted clear, carried to over its place by 0.78 of its time, then lowered straight down
    const SEAT = 0.78;
    const m = pc.seat ? smoother(Math.pow(ramp(0.04, SEAT, t), 0.75)) : smoother(Math.pow(t, 0.75));
    const dx = pc.b[0] - pc.a[0];
    const dy = pc.b[1] - pc.a[1];
    const len = Math.hypot(dx, dy);
    // a gentle bow to one side, alternating, so crossing paths pass each other
    const bow = (pc.bow ?? (i % 2 ? 0.07 : -0.07)) * len * Math.sin(Math.PI * m);
    const x = pc.a[0] + dx * m + (len ? (-dy / len) * bow : 0);
    const y = pc.a[1] + dy * m + (len ? (dx / len) * bow * 0.6 : 0);
    // flat parts slide; a sphere hops only where it has to climb onto something
    const hop = pc.hop ?? (pc.k === 'sphere' ? (pc.on !== undefined ? 0.55 : 0.12) : 0);
    const lift = pc.seat ? pc.seat * (smoother(ramp(0, 0.22, t)) - smoother(ramp(SEAT, 1, t))) : 4 * m * (1 - m) * hop * pc.w;
    const alpha = pc.out ? 1 - ramp(0.5, 1, m) : 1;
    const lit = ramp(T.arr, T.arr + 0.06, q);
    let depth = pc.a[1] + dy * m;
    if (pc.on !== undefined && m > 0.5) depth = stateOf(s, pc.on, q).depth + 0.5;
    const seated = !!pc.seat && t >= SEAT;
    const shade = pc.seat ? 1 - smoother(ramp(0.45, SEAT, t)) : 1;
    return { x, y, lift, m, alpha, lit, depth, seated, shade };
  };

  const B = KIT.box;
  const boxRatio = (B.side - B.top) / ((B.right - B.left) / 2); // half height / half width of a top face

  /* the light on the section's own sphere (execution.ts moves it with the pointer) ------------------ */
  let tilt: [number, number] = [0, 0];
  let flat = false; // the sphere as its picture is, whatever the light (the drop's stand-in is made of it)
  const lk = (s: MotionScene) => (s.pieces.some((pc) => pc.live) ? `~${tilt[0].toFixed(4)},${tilt[1].toFixed(4)}` : '');
  /**
   * The sphere's image in the frosted glass it stands on. A point of the sphere at a height above the glass is seen
   * in it as far below: the image is the sphere upside down, its centre RISE·(2·lift/RISE + 2r) under the sphere's
   * own, so it comes up to meet the sphere as the sphere comes down.
   */
  const MIRROR = 0.26;
  const drawMirror = (pc: Piece, st: State, face?: Diamond) => {
    const t = texByKey.get('kit:sphere');
    if (!t || !pc.live) return;
    const Sph = KIT.sphere;
    const size = pc.w / (2 * Sph.r);
    const r = pc.w / 2;
    const cy = st.y + st.lift + r * (2 * RISE - 1);
    // fainter the higher the sphere is: frosted glass only shows what is close to it
    const near = 1 / (1 + st.lift / (0.9 * r));
    sprite(t, st.x - Sph.cx * size, cy - Sph.cy * size, size, size, MIRROR * near * near * st.alpha, undefined, undefined, 2, face);
  };
  const drawShadow = (pc: Piece, st: State) => {
    const air = clamp01(st.lift / (0.25 * pc.w + 1));
    const settleFade = pc.on !== undefined ? 1 - 4 * st.m * (1 - st.m) : 1;
    if (pc.k === 'box') {
      const hw = pc.w / 2;
      const hh = hw * boxRatio;
      const ox = pc.w * 0.05;
      const oy = pc.w * 0.025;
      // ambient: broad and soft, spreads as the box rises
      const spread = 1.1 + air * 0.25;
      shape(0, st.x - hw * 1.6 + ox, st.y - hh * 1.6 + oy, hw * 3.2, hh * 3.2, [hw * 1.6, hh * 1.6, hw * spread, hh * spread], pc.w * (0.12 + air * 0.1), 0, BLACK, 0.34 * (1 - air * 0.5) * st.alpha * settleFade);
      // contact: tight, only while it touches
      shape(0, st.x - hw * 1.2, st.y - hh * 1.2, hw * 2.4, hh * 2.4, [hw * 1.2, hh * 1.2, hw * 1.0, hh * 1.0], pc.w * 0.03, 0, BLACK, 0.5 * (1 - air) * st.alpha * settleFade);
    } else if (pc.k === 'sphere') {
      const r = pc.w / 2;
      const ox = r * 0.18 + (pc.live ? tilt[0] * r * 0.9 : 0); // (the light moves: the shadow goes the other way)
      // far above the platform (the sphere dropping into the section) the shadow is wide and faint; it gathers as
      // the sphere comes down. Nothing changes for the hops of the cards (they stay under 0.6 of a diameter)
      const high = clamp01((st.lift - 0.6 * pc.w) / (1.8 * pc.w));
      const wide = 1 + high * 0.7;
      shape(1, st.x - r * 1.5 * wide + ox, st.y - r * 0.9 * wide, r * 3 * wide, r * 1.8 * wide, [r * 1.5 * wide, r * 0.9 * wide, r * (0.8 + air * 0.3) * wide, r * 0.42 * (1 + air * 0.3) * wide], r * (0.3 + air * 0.3) * wide, 0, BLACK, 0.42 * (1 - air * 0.6) * (1 - high * 0.92) * st.alpha * settleFade);
      shape(1, st.x - r, st.y - r * 0.5, r * 2, r, [r, r * 0.5, r * 0.36, r * 0.14], r * 0.12, 0, BLACK, 0.55 * (1 - air) * st.alpha * settleFade);
    } else {
      const K = KIT.panel;
      const s = pc.w / (K.right - K.left);
      const ax = (K.left + K.right) / 2;
      const ay = (K.bl + K.br) / 2;
      const x0 = st.x + (K.left - ax) * s;
      const y0 = st.y + (K.bl - ay) * s;
      const x1 = st.x + (K.right - ax) * s;
      const y1 = st.y + (K.br - ay) * s;
      const pad = 24;
      const bx = Math.min(x0, x1) - pad;
      const by = Math.min(y0, y1) - pad;
      shape(4, bx, by, Math.abs(x1 - x0) + pad * 2, Math.abs(y1 - y0) + pad * 2, [x0 - bx + 3, y0 - by + 2, x1 - bx + 3, y1 - by + 2], 7 + air * 6, 0, BLACK, 0.4 * (1 - air * 0.6) * st.alpha * st.shade);
      shape(4, bx, by, Math.abs(x1 - x0) + pad * 2, Math.abs(y1 - y0) + pad * 2, [x0 - bx, y0 - by, x1 - bx, y1 - by], 2.2, 0, BLACK, 0.5 * (1 - air) * st.alpha * st.shade);
    }
  };

  const drawPiece = (pc: Piece, st: State) => {
    if (pc.k === 'box') {
      const t = texByKey.get('kit:box');
      if (!t) return;
      const s = pc.w / (B.right - B.left);
      const E0 = B.base - B.side;
      const E2 = (pc.e ?? pc.w * 0.5) / s;
      const outH = t.h + (E2 - E0);
      const x = st.x - B.cx * s;
      const y = st.y - st.lift - (B.base + E2 - E0) * s;
      sprite(t, x, y, t.w * s, outH * s, st.alpha, { E0, E2, outH });
      if (pc.glow && st.lit > 0) {
        const tx = st.x;
        const ty = y + ((B.top + B.front) / 2) * s;
        const hw = ((B.right - B.left) / 2) * s * 0.97;
        const hh = ((B.front - B.top) / 2) * s * 0.97;
        if (pc.glow === 'edges') {
          shape(2, tx - hw - 8, ty - hh - 8, hw * 2 + 16, hh * 2 + 16, [hw + 8, hh + 8, hw, hh], 5, 1.4, TEAL, 0.95 * st.lit * st.alpha);
        } else {
          const c = pc.glow === 'amber' ? AMBER : TEAL;
          const r = Math.max(4.5, pc.w * 0.075);
          shape(3, tx - r * 2.2, ty - r * 2.2 * 0.6, r * 4.4, r * 4.4 * 0.6, [r * 2.2, r * 1.32, r, r * 0.6], 0, 0, c, st.lit * st.alpha);
        }
      }
    } else if (pc.k === 'sphere') {
      const t = texByKey.get('kit:sphere');
      if (!t) return;
      const Sph = KIT.sphere;
      const size = pc.w / (2 * Sph.r);
      const cx = st.x;
      const cy = st.y - st.lift - pc.w / 2;
      const turned = pc.live && !flat && (tilt[0] !== 0 || tilt[1] !== 0);
      sprite(t, cx - Sph.cx * size, cy - Sph.cy * size, size, size, st.alpha, undefined, undefined, turned ? 1 : 0);
    } else {
      const t = texByKey.get('kit:panel');
      if (!t) return;
      const K = KIT.panel;
      const s = pc.w / (K.right - K.left);
      const ax = (K.left + K.right) / 2;
      const ay = (K.bl + K.br) / 2;
      const x = st.x - ax * s;
      const y = st.y - st.lift - ay * s;
      sprite(t, x, y, t.w * s, t.h * s, st.alpha);
      if (pc.glow && st.lit > 0) {
        // the line of light lies on the sheet's top face: on the middle of that narrow band, exactly parallel to
        // the top edge (its slope is the edge's own, fitted between the corners), and it ends where the edge
        // starts to round off, the glow's reach before that: it never leaves the glass
        const REACH = 3.5;
        const edge = (xs: number) => K.tl + ((K.tr - K.tl) * (xs - K.left)) / (K.right - K.left);
        const xa = K.left + K.capL + REACH / s;
        const xb = K.right - K.capR - REACH / s;
        const x0 = x + xa * s;
        const y0 = y + (edge(xa) + K.face / 2) * s;
        const x1 = x + xb * s;
        const y1 = y + (edge(xb) + K.face / 2) * s;
        const pad = 10;
        const bx = Math.min(x0, x1) - pad;
        const by = Math.min(y0, y1) - pad;
        shape(5, bx, by, Math.abs(x1 - x0) + pad * 2, Math.abs(y1 - y0) + pad * 2, [x0 - bx, y0 - by, x1 - bx, y1 - by], 2.6, 1.5, TEAL, 0.95 * st.lit * st.alpha);
      }
    }
    if (pc.mark && st.lit > 0) {
      const c = pc.mark.c === 'amber' ? AMBER : TEAL;
      // a status lamp on the rail's front face: an oval set into the metal, with its glow
      const r = 7.5;
      shape(3, pc.mark.p[0] - r * 3.2, pc.mark.p[1] - r * 3.2, r * 6.4, r * 6.4, [r * 3.2, r * 3.2, r * 1.25, r * 0.8], 0, 0, c, st.lit);
    }
  };

  /** the ground a scene stands on at progress p: the empty stage and the scene's fixed part; returns how far that part is in */
  const drawBase = (s: MotionScene, p: number) => {
    const stageT = emptyTex();
    if (!stageT) return -1;
    sprite(stageT, 0, 0, SW, SH, 1);
    const patch = (name: string, alpha: number) => {
      const t = patchTex(name);
      const r = patches[name];
      if (name !== 'empty' && alpha > 0 && t && r) sprite(t, r.x, r.y, r.w, r.h, alpha);
    };
    // a fixed part that belongs to the answer (plate, rail, tray) fades in under the parts as they gather; a scene
    // whose two pictures are two different parts (card 2) is only ever drawn at its start or at rest
    const reveal = s.base[0] === s.base[1] ? 1 : smoother(ramp(0.12, 0.55, p));
    if (reveal < 1) patch(s.base[0], 1);
    patch(s.base[1], reveal);
    return reveal;
  };

  /** the whole moving scene at progress p (0 start, 1 at rest) */
  const drawScene = (s: MotionScene, p: number) => {
    const reveal = drawBase(s, p);
    if (reveal < 0) return;
    const states = s.pieces.map((_, i) => stateOf(s, i, p));
    const order = s.pieces.map((_, i) => i).sort((i, j) => states[i].depth - states[j].depth);
    // shadows on the platform first, then every piece back to front (a piece resting on another brings its own)
    order.forEach((i) => {
      if (s.pieces[i].on === undefined || states[i].m < 0.5) drawShadow(s.pieces[i], states[i]);
    });
    order.forEach((i) => drawMirror(s.pieces[i], states[i]));
    const piece = (i: number) => {
      if (s.pieces[i].on !== undefined && states[i].m >= 0.5) drawShadow(s.pieces[i], states[i]);
      drawPiece(s.pieces[i], states[i]);
    };
    const front = s.front;
    const f = front ? patchTex(front.img) : null;
    const fr = front ? patches[front.img] : undefined;
    if (front && f && fr && s.pieces.some((pc) => pc.cover !== undefined)) {
      // what stands in the fixed part (the sheets in the tray): back to front, and over each one the fixed part
      // again where it is nearer, so each is hidden exactly up to the slat in front of it; then, above all of
      // that, what is still being carried
      order.forEach((i) => {
        if (!states[i].seated) return;
        piece(i);
        const t0 = s.pieces[i].cover;
        if (t0 !== undefined) sprite(f, fr.x, fr.y, fr.w, fr.h, reveal, undefined, { kt: front.kt, t0, ks: front.ks, s0: front.s });
      });
      order.forEach((i) => {
        if (!states[i].seated) piece(i);
      });
    } else order.forEach(piece);
    if (s.seams) {
      const T = timing(s);
      const lastArr = Math.max(...T.map((t) => t.arr));
      const lit = ramp(lastArr, lastArr + 0.06, p);
      if (lit > 0) {
        const { c, w } = s.seams;
        const hw = w / 2;
        const hh = hw * boxRatio;
        // two seams across the joined top face, from the middle of one edge to the middle of the opposite edge
        const segs: [number, number, number, number][] = [
          [c[0] - hw / 2, c[1] - hh / 2, c[0] + hw / 2, c[1] + hh / 2],
          [c[0] + hw / 2, c[1] - hh / 2, c[0] - hw / 2, c[1] + hh / 2],
        ];
        segs.forEach(([x0, y0, x1, y1]) => {
          const pad = 10;
          const bx = Math.min(x0, x1) - pad;
          const by = Math.min(y0, y1) - pad;
          shape(5, bx, by, Math.abs(x1 - x0) + pad * 2, Math.abs(y1 - y0) + pad * 2, [x0 - bx, y0 - by, x1 - bx, y1 - by], 4, 1.4, TEAL, 0.9 * lit);
        });
      }
    }
  };


  /* the service objects (scene/objects.ts) ---------------------------------------------------------------------- */
  const OK = OBJECT_KIT;
  const RATIO = OK.ratio;
  /** a cube's metrics for the box mode of FS_SPRITE: cx, half width, side, front, bevel; its bottom and height */
  const POST = (() => {
    const M = OK.post;
    const L = M.left[0];
    const R = M.right[0];
    const side = (M.left[1] + M.right[1]) / 2;
    const base = (M.leftBot[1] + M.rightBot[1]) / 2;
    return { L, R, cx: (L + R) / 2, half: (R - L) / 2, side, front: M.front[1], base, E0: base - side };
  })();
  /** the glass floor: its top face's middle and its underside's, in its 1x file's px (S—06's thicker glass too) */
  type SlabM = typeof OK.slab;
  const slabOf = (M: SlabM) => {
    const L = M.left[0];
    const R = M.right[0];
    const cy = (M.left[1] + M.right[1]) / 2;
    return { L, R, cx: (L + R) / 2, under: cy + M.drop };
  };
  const SLAB = slabOf(OK.slab);
  const SLAB6 = slabOf(OK.slab6 as unknown as SlabM);
  const PARTS = (OK as unknown as { parts?: Record<string, { src: string; w: number; h: number; ax: number; ay: number; span: number }> }).parts ?? {};
  const GLASS = (OK as unknown as { glass?: { src: string; cx: number; cy: number; r: number } }).glass;
  const objTex = (n: string) =>
    texByKey.get(n === 'sphere' ? 'kit:sphere' : n === 'panel' ? 'kit:panel' : n === 'base' ? 'stage:empty-mip' : 'obj:' + n) ?? null;
  /** what the next sprite is seen through: the dot lattice (a dot's radius, a share of a cell; 0 whole), a tint */
  let partDot = 0;
  let partTint: [number, number, number, number] = [1, 1, 1, 0];
  /** where its dots have grown whole (stage px: whole left of [0], dots right of [1]); the glass face it is drawn on */
  let partGrow: [number, number] | null = null;
  let partGlass: Diamond | null = null;
  /** the dot lattice of a slot: its top-left in the target (device px) */
  let latX = 0;
  let latY = 0;
  const through = (dot: number | undefined, tint: [number, number, number, number] | undefined, draw: () => void, grow?: [number, number], glass?: Diamond) => {
    partDot = dot !== undefined && dot < 0.8 ? Math.max(0.0001, dot) : 0;
    partTint = tint ?? [1, 1, 1, 0];
    partGrow = grow ?? null;
    partGlass = glass ?? null;
    draw();
    partDot = 0;
    partTint = [1, 1, 1, 0];
    partGrow = null;
    partGlass = null;
  };

  /** a cube's shadow on what it stands on, as the scenes' boxes cast theirs (drawShadow), on the platform's flattening */
  const cubeShadow = (x: number, y: number, w: number, lift: number, alpha: number) => {
    const air = clamp01(lift / (0.25 * w + 1));
    const hw = w / 2;
    const hh = hw * RATIO;
    const spread = 1.1 + air * 0.25;
    shape(0, x - hw * 1.6 + w * 0.05, y - hh * 1.6 + w * 0.025, hw * 3.2, hh * 3.2, [hw * 1.6, hh * 1.6, hw * spread, hh * spread], w * (0.12 + air * 0.1), 0, BLACK, 0.34 * (1 - air * 0.5) * alpha);
    shape(0, x - hw * 1.2, y - hh * 1.2, hw * 2.4, hh * 2.4, [hw * 1.2, hh * 1.2, hw * 1.0, hh * 1.0], w * 0.03, 0, BLACK, 0.5 * (1 - air) * alpha);
  };
  /** a segment's quad: the box around it, padded */
  const seg = (kind: number, A: [number, number], Bp: [number, number], pad: number, soft: number, core: number, c: [number, number, number], alpha: number, extra?: [number, number, number, number], extra2?: [number, number, number, number]) => {
    const bx = Math.min(A[0], Bp[0]) - pad;
    const by = Math.min(A[1], Bp[1]) - pad;
    shape(kind, bx, by, Math.abs(Bp[0] - A[0]) + pad * 2, Math.abs(Bp[1] - A[1]) + pad * 2, [A[0] - bx, A[1] - by, Bp[0] - bx, Bp[1] - by], soft, core, c, alpha, extra, extra2);
  };

  /** review only: the parts alone, without the platform and their shadows on it (ObjFrame.bare) */
  let bareNow = false;
  const drawMark = (mk: Mark) => {
    switch (mk.k) {
      case 'cube': {
        const t = objTex('post');
        if (!t) return;
        const lift = mk.lift ?? 0;
        const a = mk.a ?? 1;
        if (!bareNow && (mk.shadow ?? 1) > 0) cubeShadow(mk.x, mk.y, mk.w, lift, a * (mk.shadow ?? 1));
        const s = mk.w / (POST.R - POST.L);
        const E2 = mk.e / s;
        const outH = OK.post.h + (E2 - POST.E0);
        const y = mk.y - lift - (POST.base + E2 - POST.E0) * s;
        const ts = t.w / OK.post.w;
        through(mk.dot, mk.tint, () =>
          sprite(t, mk.x - POST.cx * s, y, OK.post.w * s, outH * s, a, {
            E0: POST.E0 * ts,
            E2: E2 * ts,
            outH: outH * ts,
            m: [POST.cx * ts, POST.half * ts, POST.side * ts, POST.front * ts, POST.E0 * 0.07 * ts],
          }),
        );
        if (mk.glow && mk.glow > 0) {
          // its top edges lit (the scenes' boxes' 'edges'), on the cube's own top face
          const tx = mk.x;
          const ty = y + ((OK.post.back[1] + POST.front) / 2) * s;
          const hw = POST.half * s * 0.97;
          const hh = ((POST.front - OK.post.back[1]) / 2) * s * 0.97;
          shape(2, tx - hw - 8, ty - hh - 8, hw * 2 + 16, hh * 2 + 16, [hw + 8, hh + 8, hw, hh], 5, 1.4, mk.c ?? TEAL, 0.95 * mk.glow * a);
        }
        return;
      }
      case 'slab': {
        const t = objTex(mk.thick ? 'slab6' : 'slab');
        if (!t) return;
        const M = (mk.thick ? OK.slab6 : OK.slab) as SlabM;
        const SL = mk.thick ? SLAB6 : SLAB;
        const s = mk.w / (SL.R - SL.L);
        if (mk.e === undefined || Math.abs(mk.e / s - M.drop) < 0.02) {
          through(mk.dot, undefined, () => sprite(t, mk.x - SL.cx * s, mk.y - (mk.lift ?? 0) - SL.under * s, M.w * s, M.h * s, mk.a ?? 1));
          return;
        }
        // another thickness: rebuilt as a cube is (box mode: the top face and the bevels kept, the edges resampled).
        // The shader works in the loaded file's own px (the 2x file is twice the metrics, which are the 1x file's)
        const ts = t.w / M.w;
        const E0 = M.drop;
        const E2 = mk.e / s;
        const outH = M.h + (E2 - E0);
        const side = (M.left[1] + M.right[1]) / 2;
        through(mk.dot, undefined, () =>
          sprite(t, mk.x - SL.cx * s, mk.y - (mk.lift ?? 0) - (side + E2) * s, M.w * s, outH * s, mk.a ?? 1, {
            E0: E0 * ts,
            E2: E2 * ts,
            outH: outH * ts,
            m: [SL.cx * ts, ((SL.R - SL.L) / 2) * ts, side * ts, M.front[1] * ts, E0 * 0.3 * ts],
          }),
        );
        return;
      }
      case 'sphere': {
        const glass = !!mk.glass && !!GLASS;
        const t = objTex(glass ? 'glass' : 'sphere');
        if (!t) return;
        const r = mk.w / 2;
        const pc = { k: 'sphere', w: mk.w, live: true, a: [0, 0], b: [0, 0] } as Piece;
        // the scenes' own point for a sphere is the bottom of its circle, (1 - RISE) of a radius below where it touches
        const st: State = { x: mk.x, y: mk.y + (1 - RISE) * r, lift: mk.lift ?? 0, m: 1, alpha: mk.a ?? 1, lit: 0, depth: 0, seated: false, shade: 1 };
        if (mk.on && !glass) drawMirror(pc, st, mk.on);
        const Sph = glass ? GLASS! : KIT.sphere;
        const size = mk.w / (2 * Sph.r);
        const cy = st.y - st.lift - r;
        const turned = !glass && !!mk.live && !flat && (tilt[0] !== 0 || tilt[1] !== 0);
        through(mk.dot, undefined, () => sprite(t, mk.x - Sph.cx * size, cy - Sph.cy * size, size, size, st.alpha, undefined, undefined, turned ? 1 : 0));
        return;
      }
      case 'contact': {
        const r = mk.w / 2;
        const pc = { k: 'sphere', w: mk.w, live: true, a: [0, 0], b: [0, 0] } as Piece;
        drawShadow(pc, { x: mk.x, y: mk.y + (1 - RISE) * r, lift: mk.lift ?? 0, m: 1, alpha: mk.a ?? 1, lit: 0, depth: 0, seated: false, shade: 1 });
        return;
      }
      case 'shade': {
        const { cx, cy, hw, hh } = mk.d;
        const pad = mk.soft * 1.6;
        shape(0, cx - hw - pad, cy - hh - pad, (hw + pad) * 2, (hh + pad) * 2, [hw + pad, hh + pad, hw, hh], mk.soft, 0, BLACK, mk.a);
        return;
      }
      case 'band': {
        seg(4, mk.a, mk.b, mk.soft * 2.5, mk.soft, 0, mk.c ?? BLACK, mk.alpha);
        return;
      }
      case 'dots': {
        const { cx, cy, hw, hh } = mk.d;
        const pad = mk.r * 2 + 2;
        shape(7, cx - hw - pad, cy - hh - pad, (hw + pad) * 2, (hh + pad) * 2, [hw + pad, hh + pad, hw, hh], 0, 0, mk.c ?? TEAL, mk.a, [mk.pitch * k, mk.r * k, 0, 0]);
        return;
      }
      case 'dline': {
        seg(9, mk.a, mk.b, mk.r * 2 + 2, 0, 0, mk.c ?? TEAL, mk.alpha, [mk.pitch * k, mk.r * k, 0, 0]);
        return;
      }
      case 'line': {
        const p = mk.pulse ?? [0, 0.1, 0];
        const soft = mk.soft ?? 4;
        seg(10, mk.a, mk.b, soft * 3 + 4, soft, mk.core ?? 1.4, mk.c ?? TEAL, mk.alpha, [mk.upto ?? 1, p[0], p[1], p[2]], [mk.rail ?? 0, mk.glow ?? 0, mk.mitre?.[0] ?? 10, mk.mitre?.[1] ?? 10]);
        return;
      }
      case 'oval': {
        const soft = mk.soft ?? 5;
        const pad = soft * 3 + 6;
        const m = mk.mark ?? [0, 0.1, 0];
        const p = mk.pulse ?? [0, 0.1, 0];
        shape(11, mk.x - mk.rx - pad, mk.y - mk.ry - pad, (mk.rx + pad) * 2, (mk.ry + pad) * 2, [mk.rx + pad, mk.ry + pad, mk.rx, mk.ry], soft, mk.core ?? 1.6, mk.c ?? TEAL, mk.alpha, [m[0], m[1], m[2], mk.rail ?? 0], [p[0], p[1], p[2], mk.base ?? 1]);
        return;
      }
      case 'edge': {
        const { cx, cy, hw, hh } = mk.d;
        const pad = 16;
        const w = mk.wave ?? [0, 0.1, 0];
        shape(8, cx - hw - pad, cy - hh - pad, (hw + pad) * 2, (hh + pad) * 2, [hw + pad, hh + pad, hw, hh], 4.2, 1.3, mk.c ?? TEAL, mk.a, [mk.charge ?? 1, mk.head ?? 0, w[0], w[2]], [w[1], mk.loop ? 1 : 0, 0, 0]);
        return;
      }
      case 'ring': {
        // the drop's own light (ground): a glow under where it struck, one ring running out over the glass
        const u = clamp01(mk.u);
        const out = 1 - (1 - u) * (1 - u) * (1 - u);
        const R = mk.w * (0.46 + 0.62 * out);
        const ry = R * RATIO;
        const pad = 14;
        const glow = mk.w * 0.36;
        const c = mk.c ?? TEAL;
        shape(1, mk.x - glow * 2, mk.y - glow * 1.1, glow * 4, glow * 2.2, [glow * 2, glow * 1.1, glow * 0.9, glow * 0.5], glow * 0.9, 0, c, 0.26 * (1 - u) * (1 - u) * (1 - u));
        shape(6, mk.x - R - pad, mk.y - ry - pad, (R + pad) * 2, (ry + pad) * 2, [R + pad, ry + pad, R, ry], 5, 1.3, c, 0.72 * Math.pow(1 - u, 1.7));
        return;
      }
      case 'glow': {
        // the soft ellipse fades out over 0.9 rx measured along its short axis: its quad holds all of that (a quad
        // only twice its radii cut a flat glow off in a visible rectangle)
        const f = 1.2 + (0.9 * mk.rx) / Math.min(mk.rx, mk.ry);
        shape(1, mk.x - mk.rx * f, mk.y - mk.ry * f, mk.rx * 2 * f, mk.ry * 2 * f, [mk.rx * f, mk.ry * f, mk.rx, mk.ry], mk.rx * 0.9, 0, mk.c ?? TEAL, mk.a);
        return;
      }
      case 'part': {
        const P0 = PARTS[mk.name];
        const t = objTex(mk.name);
        if (!P0 || !t) return;
        const s = mk.w / P0.span;
        through(mk.dot, undefined, () => sprite(t, mk.x - P0.ax * s, mk.y - (mk.lift ?? 0) - P0.ay * s, P0.w * s, P0.h * s, mk.a ?? 1), mk.grow, mk.glass);
        return;
      }
      case 'panel': {
        // the family's upright glass sheet, as card 3 draws it (drawPiece), small
        const pc = { k: 'panel', w: mk.w, a: [0, 0], b: [0, 0], glow: mk.glow ? 'edges' : undefined } as Piece;
        drawPiece(pc, { x: mk.x, y: mk.y, lift: mk.lift ?? 0, m: 1, alpha: mk.a ?? 1, lit: mk.glow ?? 0, depth: 0, seated: false, shade: 1 });
        return;
      }
    }
  };

  /** one object's frame: the platforms and its marks in order (all of it lower by the frame's give) */
  const drawFrame = (f: ObjFrame) => {
    const stageT = emptyTex();
    if (!stageT) return;
    const oy0 = oy;
    oy += (f.dy ?? 0) * k;
    if (!f.bare) {
      if (!f.bases) sprite(stageT, 0, 0, SW, SH, 1);
      else
        f.bases.forEach((b) => {
          // a smaller copy of the one platform (S—05's two): read from its mipmapped copy
          const t = b.s < 0.8 ? objTex('base') ?? stageT : stageT;
          sprite(t, b.x - FACE.cx * b.s, b.y - FACE.cy * b.s, SW * b.s, SH * b.s, b.a ?? 1);
        });
    }
    bareNow = !!f.bare;
    f.marks.forEach(drawMark);
    bareNow = false;
    oy = oy0;
  };

  /** targets of a slot's size, kept by what they hold (a picture drawn once and read by the dot lattice) */
  const slotTargets = new Map<string, Snap>();
  const slotTex = (key: string, f: ObjFrame, w: number, h: number, top: number, sk: number, again = false, left = 0): Tex => {
    let sn = slotTargets.get(key);
    if (!sn || sn.w !== w || sn.h !== h || again) {
      if (sn && (sn.w !== w || sn.h !== h)) {
        gl.deleteFramebuffer(sn.fb);
        gl.deleteTexture(sn.tex);
        slotTargets.delete(key);
        sn = undefined;
      }
      if (!sn) {
        // (a few at most: the oldest goes)
        if (slotTargets.size >= 6) {
          const [oldKey, old] = slotTargets.entries().next().value as [string, Snap];
          gl.deleteFramebuffer(old.fb);
          gl.deleteTexture(old.tex);
          slotTargets.delete(oldKey);
        }
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fb = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        sn = { fb, tex, w, h, key: '' };
        slotTargets.set(key, sn);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, sn.fb);
      const k0 = k;
      const o = [ox, oy] as const;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      tgt = { w, h };
      k = sk;
      ox = -left * sk;
      oy = -top * sk;
      const lat0 = [latX, latY];
      latX = 0;
      latY = 0;
      drawFrame(f);
      [latX, latY] = lat0;
      k = k0;
      [ox, oy] = o;
      tgt = null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    return { tex: sn.tex, w: sn.w, h: sn.h, flip: true };
  };

  /** every slot into its rectangle of the canvas (which is bound and cleared) */
  const drawSlots = (slots: ObjSlot[]) => {
    const k0 = k;
    inObj = true;
    gl.enable(gl.SCISSOR_TEST);
    for (const sl of slots) {
      const left = sl.left ?? 0;
      const sk = sl.w / ((sl.right ?? SW) - left);
      const h = Math.round((sl.bottom - sl.top) * sk);
      const w = Math.round(sl.w);
      latX = Math.round(sl.x);
      latY = Math.round(sl.y);
      gl.scissor(Math.round(sl.x), canvas.height - Math.round(sl.y) - h, w, h);
      if (sl.show.kind === 'frame' && !sl.show.trail) {
        k = sk;
        ox = sl.x - left * sk;
        oy = sl.y - sl.top * sk;
        drawFrame(sl.show.frame);
      } else if (sl.show.kind === 'frame' && sl.show.trail) {
        // the frame into a target of its own, shown through the light's program with the line where it is (both
        // pictures the same: only the line is added)
        const tr = sl.show.trail;
        gl.disable(gl.SCISSOR_TEST);
        const t = slotTex(`trail@${Math.round(sl.x)},${Math.round(sl.y)}:${w}x${h}`, sl.show.frame, w, h, sl.top, sk, true, left);
        gl.enable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        dots(t, t, 0.5, true, 0, { x: Math.round(sl.x), y: Math.round(sl.y), w, h, r0: 0, dotA: 0, lead: [tr.lead, tr.lead], live: tr.live });
      } else if (sl.show.kind === 'dots') {
        const d = sl.show;
        // (each picture drawn once at the slot's size, then read through the lattice inside the slot's rectangle)
        gl.disable(gl.SCISSOR_TEST);
        const at = `@${w}x${h}:${left}`;
        const ta = d.a ? slotTex(d.a.key + at, d.a.frame, w, h, sl.top, sk, false, left) : null;
        const tb = d.b ? slotTex(d.b.key + at, d.b.frame, w, h, sl.top, sk, false, left) : null;
        const tbase = d.under ? slotTex(d.under.key + at, d.under.frame, w, h, sl.top, sk, false, left) : null;
        gl.enable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        // (the unresolved look: the platform through smaller dots, the object over it through its own)
        if (tbase) dots(tbase, null, 0, false, 0, { x: Math.round(sl.x), y: Math.round(sl.y), w, h, r0: 0, dotA: d.rUnder ?? 0.2, lead: [0, 1] });
        // the light's sweep: over the object only (ObjectDef.sweep), or the whole frame
        dots(ta, tb, d.p, d.line, d.rim ?? (d.line ? 1 : 0), { x: Math.round(sl.x), y: Math.round(sl.y), w, h, r0: d.r0, dotA: d.a ? d.r0 : 0, lead: d.lead ?? [0, 1 + opt.band], live: d.live });
      }
    }
    gl.disable(gl.SCISSOR_TEST);
    k = k0;
    ox = 0;
    oy = 0;
    inObj = false;
  };

  /* readiness --------------------------------------------------------------------------- */
  const sceneReady = (s: MotionScene) => compiled && !!emptyTex() && partsOf(s).every((b) => !!patchTex(b)) && s.pieces.every((pc) => texByKey.has('kit:' + pc.k));
  const viewTex = (v: View | null, slot: number): Tex | null | false => {
    if (!v) return null;
    if (v.kind === 'img') return (compiled && imgTex(v.img)) || false;
    if (v.kind === 'frozen') return holdTex(v.id) ?? false;
    return snap(slot, v.scene, v.q) ?? false;
  };

  /* frame bookkeeping ---------------------------------------------------------------------- */
  let last = '';
  let shown = false;
  const begin = (key: string) => {
    if (lost || key === last) return false;
    last = key;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return true;
  };
  const show = () => {
    if (!shown) {
      canvas.style.visibility = 'visible';
      shown = true;
    }
  };
  // a still render's identity: its lazy source (data-src) when it has not been given a src yet, so the two renders
  // of card 2 never share an identity and a direct jump between them is redrawn
  const vid = (v: View | null) =>
    !v ? '-' : v.kind === 'img' ? v.img.dataset.src || v.img.currentSrc || v.img.src : v.kind === 'frozen' ? 'held:' + v.id : v.scene.id + ':' + v.q + lk(v.scene);
  const q4 = (p: number) => Math.round(clamp01(p) * 4000) / 4000;

  const api: Stage = {
    canvas,
    get ok() {
      return !lost && !failed && !gl.isContextLost();
    },
    still(v) {
      let draw: () => void;
      if (v.kind === 'scene') {
        const { scene, q } = v;
        if (!sceneReady(scene)) return false;
        draw = () => drawScene(scene, q);
      } else {
        const t = v.kind === 'frozen' ? holdTex(v.id) : compiled ? imgTex(v.img) : null;
        if (!t) return false;
        draw = () => dots(t, t, 1, false, 0);
      }
      if (begin('still:' + vid(v))) draw();
      replay = draw;
      show();
      return true;
    },
    change(a, b, p) {
      const q = q4(p);
      const key = `chg:${vid(a)}>${vid(b)}@${q}`;
      if (key === last) return true;
      const ta = viewTex(a, 0);
      const tb = viewTex(b, 1);
      if (ta === false || tb === false) return false;
      const draw = (bare = false) => dots(ta, tb, q, !bare, 1);
      if (begin(key)) draw();
      replay = draw;
      show();
      return true;
    },
    motion(s, p, light) {
      if (!sceneReady(s)) return false;
      const q = q4(p);
      const l = light === undefined ? -1 : q4(light);
      const draw = (bare = false) => (l < 0 || bare ? drawScene(s, q) : under(() => drawScene(s, q), l));
      if (begin(`mot:${s.id}@${q}:${l}`)) draw();
      replay = draw;
      show();
      return true;
    },
    grab(s) {
      const pc = s.pieces[0];
      if (lost || !pc || pc.k !== 'sphere' || !sceneReady(s)) return null;
      const st = stateOf(s, 0, 1);
      const Sph = KIT.sphere;
      const size = pc.w / (2 * Sph.r);
      const left = st.x - Sph.cx * size;
      const upper = st.y - pc.w / 2 - Sph.cy * size;
      // (the rectangle starts and ends on px that are whole px of the page's layout too. Any px is one where the
      // canvas is drawn px for px on a real screen; under a device emulation one px of the layout is two or three
      // of the canvas's, and on a screen where the canvas is scaled by 1.5, two of them are three device px. The
      // stand-in made of these px then starts and ends exactly where the stage's own px do, scaled as they are.
      // An emulation cannot be told from a real screen, so a whole scale is always taken as one: it costs nothing)
      const whole = Math.abs(scale - Math.round(scale)) < 1e-3;
      const per = (canvas.width / boxW) * (whole ? Math.round(scale) : 1); // the canvas's px to one px of the layout
      const q = [1, 2, 3, 4, 5, 6].find((n) => Math.abs(n / per - Math.round(n / per)) < 1e-3) ?? 2;
      const down = (v: number) => v - (v % q);
      const up = (v: number) => v + ((q - (v % q)) % q);
      const x0 = down(Math.max(0, Math.floor(left * k) - 1));
      const y0 = down(Math.max(0, Math.floor(upper * k) - 1));
      const x1 = Math.min(down(canvas.width), up(Math.ceil((left + size) * k) + 1));
      const y1 = Math.min(down(canvas.height), up(Math.ceil((upper + size) * k) + 1));
      const w = x1 - x0;
      const h = y1 - y0;
      if (w < 2 || h < 2) return null;
      // drawn into a target of just that rectangle (the view is the whole canvas's, moved by whole px: the same px
      // to the px), read back, and the target thrown away: nothing of it stays in memory
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(-x0, y1 - canvas.height, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      flat = true;
      drawPiece(pc, st);
      flat = false;
      const raw = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
      // the canvas keeps colour multiplied by alpha and its rows bottom-up; an ImageData wants neither
      const out = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++) {
        const from = (h - 1 - row) * w * 4;
        const to = row * w * 4;
        for (let i = 0; i < w * 4; i += 4) {
          const al = raw[from + i + 3];
          if (!al) continue;
          const un = 255 / al;
          out[to + i] = raw[from + i] * un;
          out[to + i + 1] = raw[from + i + 1] * un;
          out[to + i + 2] = raw[from + i + 2] * un;
          out[to + i + 3] = al;
        }
      }
      return { pixels: new ImageData(out, w, h), x: x0, y: y0 };
    },
    ground(s, lift, pulse, pieces = false) {
      if (!sceneReady(s)) return false;
      const u = pulse < 0 || pulse >= 1 ? -1 : q4(pulse);
      const draw = () => {
        drawBase(s, 1);
        s.pieces.forEach((pc, i) => {
          const st = stateOf(s, i, 1);
          drawShadow(pc, { ...st, lift });
          drawMirror(pc, { ...st, lift });
          if (u < 0 || pc.k !== 'sphere') return;
          // where it struck: the point it stands on (a sphere's own point is the bottom of its circle, 0.17 of a
          // radius below that). A soft light under it and one ring running out over the glass, flattened as the
          // platform is (0.553), fading as it goes
          const cx = st.x;
          const cy = st.y - 0.17 * (pc.w / 2);
          const out = 1 - (1 - u) * (1 - u) * (1 - u);
          const R = pc.w * (0.46 + 0.62 * out);
          const ry = R * 0.553;
          const pad = 14;
          const glow = pc.w * 0.36;
          shape(1, cx - glow * 2, cy - glow * 1.1, glow * 4, glow * 2.2, [glow * 2, glow * 1.1, glow * 0.9, glow * 0.5], glow * 0.9, 0, TEAL, 0.26 * (1 - u) * (1 - u) * (1 - u));
          shape(6, cx - R - pad, cy - ry - pad, (R + pad) * 2, (ry + pad) * 2, [R + pad, ry + pad, R, ry], 5, 1.3, TEAL, 0.72 * Math.pow(1 - u, 1.7));
        });
        if (pieces) s.pieces.forEach((pc, i) => drawPiece(pc, stateOf(s, i, 1)));
      };
      if (begin(`gnd:${s.id}@${Math.round(lift * 2) / 2}:${u}:${pieces ? 1 : 0}${lk(s)}`)) draw();
      replay = draw;
      show();
      return true;
    },
    scan(s, p, light) {
      if (!sceneReady(s)) return false;
      const q = q4(p);
      const l = light === undefined ? -1 : q4(light);
      const key = `scan:${s.id}@${q}:${l}`;
      if (key === last) return true;
      const ta = snap(0, s, 0);
      const tb = snap(1, s, 1);
      if (!ta || !tb) return false;
      const draw = (bare = false) => (l < 0 || bare ? scanDraw(ta, tb, q, !bare) : under(() => scanDraw(ta, tb, q, true), l));
      if (begin(key)) draw();
      replay = draw;
      show();
      return true;
    },
    repaint() {
      if (lost || !shown || !replay) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      replay(false);
      return true;
    },
    freeze() {
      if (lost || !shown || !replay) return null;
      // drawn once more, into the target that the frame on screen does not read from
      holdSlot = 1 - holdSlot;
      const sn = target(holds, holdSlot);
      replay(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      sn.key = 'held:' + ++holdId;
      return { kind: 'frozen', id: holdId };
    },
    load(scenes, imgs = []) {
      const jobs: Promise<unknown>[] = [compiling];
      imgs.forEach((img) => jobs.push(fetchTex('img:' + (img.dataset.src || img.src), imgUrl(img))));
      const need = new Set<string>();
      jobs.push(fetchTex('stage:empty', stageUrl()));
      scenes.forEach((s) => {
        partsOf(s).forEach((b) => need.add(b));
        s.pieces.forEach((pc) => jobs.push(fetchTex('kit:' + pc.k, pc.k === 'sphere' ? KIT.sphere.src : pc.k === 'box' ? KIT.box.src : KIT.panel.src)));
      });
      need.forEach((b) => jobs.push(fetchTex('patch:' + b, patchUrl(b))));
      return Promise.all(jobs).then(() => undefined);
    },
    warm(scenes) {
      if (lost) return;
      scenes.forEach((s, i) => {
        if (!sceneReady(s)) return;
        snap(i % 2, s, 0); // into an offscreen target: programs, textures, mipmaps all touched
      });
      dots(null, null, 0.5, true, 0);
      snaps.forEach((sn) => (sn.key = ''));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      last = '';
    },
    diag() {
      const logs = [...progs, ...(O ? [O.dots, O.sprite, O.shape] : [])].flatMap((p) => [gl.getProgramInfoLog(p.pr) || '', ...p.shaders.map((sh) => gl.getShaderInfoLog(sh) || '')]).filter(Boolean).join(' | ').slice(0, 400);
      return `lost ${lost}/${gl.isContextLost()} failed ${failed} comp ${compiled} obj ${oCompiled} tex ${texByKey.size} pend ${pending.size} cv ${canvas.width}x${canvas.height} par ${!!parallel}${logs ? '\nLOG ' + logs : ''}`;
    },
    ready(v) {
      if (!v) return compiled;
      if ('pieces' in v) return sceneReady(v);
      if (v.kind === 'scene') return sceneReady(v.scene);
      if (v.kind === 'frozen') return !!holdTex(v.id);
      return compiled && !!imgTex(v.img);
    },
    hide() {
      if (shown) {
        canvas.style.visibility = 'hidden';
        shown = false;
      }
      last = '';
      replay = null;
    },
    resize() {
      resize();
    },
    light(x, y) {
      tilt = [x, y];
    },
    box() {
      return { sx: boxW / scale / canvas.width, sy: boxH / scale / canvas.height };
    },
    objects(slots, key) {
      if (lost || !compiled || !oCompiled || !emptyTex()) return false;
      const draw = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        drawSlots(slots);
      };
      if (key !== undefined && key === last) return true;
      last = key ?? '';
      draw();
      replay = draw;
      show();
      return true;
    },
    objectsLoad(needs, scale) {
      // the platform and the floor are drawn near their own size: the 2x files past 1.06 device px to a stage px;
      // below 0.75 a slot reads them at a fraction of their size, and they get mipmaps
      objPrograms();
      const twice = scale > 1.06;
      if (scale < 0.75) ['stage:empty', 'obj:slab', 'obj:slab6'].forEach((key) => mipKeys.add(key));
      const jobs: Promise<unknown>[] = [compiling, fetchTex('stage:empty', `/media/exec/base/empty-${twice ? 2108 : 1054}w.webp`)];
      if (needs.includes('post')) jobs.push(fetchTex('obj:post', OK.post.src));
      if (needs.includes('slab')) jobs.push(fetchTex('obj:slab', OK.slab.src.replace('{size}', twice ? '2x' : '1x')));
      if (needs.includes('slab6')) jobs.push(fetchTex('obj:slab6', OK.slab6.src.replace('{size}', twice ? '2x' : '1x')));
      if (needs.includes('sphere')) jobs.push(fetchTex('kit:sphere', KIT.sphere.src));
      if (needs.includes('glass') && GLASS) jobs.push(fetchTex('obj:glass', GLASS.src));
      if (needs.includes('panel')) jobs.push(fetchTex('kit:panel', KIT.panel.src));
      if (needs.includes('base')) {
        mipKeys.add('stage:empty-mip');
        jobs.push(fetchTex('stage:empty-mip', `/media/exec/base/empty-${twice ? 2108 : 1054}w.webp`));
      }
      needs.forEach((n) => {
        const P0 = PARTS[n];
        if (P0) jobs.push(fetchTex('obj:' + n, P0.src.replace('{size}', twice ? '2x' : '1x')));
      });
      return Promise.all(jobs).then(() => undefined);
    },
    objectsTrim(keep) {
      slotTargets.forEach((sn, key) => {
        if (keep(key)) return;
        gl.deleteFramebuffer(sn.fb);
        gl.deleteTexture(sn.tex);
        slotTargets.delete(key);
      });
    },
    objectsReady(needs) {
      return compiled && oCompiled && !lost && !!emptyTex() && needs.every((n) => !!objTex(n));
    },
    destroy() {
      texByKey.forEach((t) => gl.deleteTexture(t.tex));
      texByKey.clear();
      // (a list may have holes: freeze() fills its second target first)
      [...snaps, ...holds, ...slotTargets.values()].forEach((s) => {
        if (!s) return;
        gl.deleteFramebuffer(s.fb);
        gl.deleteTexture(s.tex);
      });
      slotTargets.clear();
      canvas.remove();
      // pages come and go in one document now (ClientRouter): give the context back at once, rather than when the
      // collector gets to it (browsers keep only a few alive and drop the oldest with a warning)
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  resize();
  return api;
}
