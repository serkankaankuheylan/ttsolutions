/**
 * Geometry of the hero structure: three identical isometric slabs (one generated
 * render, reused), two light rails and the steel sphere. Everything is computed
 * in the slab image's own pixel space so the code-drawn layers (wireframe,
 * rails, labels) sit exactly on the rendered object.
 *
 * Slab key points were measured on the alpha channel of the slab render
 * (generated-assets/hero/platform-dark.png cropped to 140,340 → 1114,956 = 974 x 616,
 * the same crop that produced public/media/hero/platform-*.webp):
 *   B back, L left, R right, F front (top face); Lb/Rb/Fb the bottom outline.
 */

type Pt = readonly [number, number];

export const SLAB = {
  w: 974,
  h: 616,
  B: [485.8, 13.5] as Pt,
  L: [12, 280.3] as Pt,
  R: [960, 279] as Pt,
  F: [485.9, 545.9] as Pt,
  Lb: [12, 344.6] as Pt,
  Rb: [960, 344.5] as Pt,
  Fb: [485.9, 602.1] as Pt,
};

/** The glass pane's own top face (the frosted surface the ball stands on), measured on the same 974 × 616 crop:
 *  its outline at the back, the two side corners and the front (the light face, before the pane's dark edge and
 *  the cyan line). Its diagonals cross at (486.3, 276). Height / width 519 / 931 = 0.557: seen from 33.9° above
 *  the horizon, so a ball's centre is drawn cos 33.9° = 0.83 of its radius above the point it touches. */
const GLASS = { B: [486, 16.5] as Pt, L: [21, 276] as Pt, R: [952, 276] as Pt, F: [486.5, 535.5] as Pt };
const RISE = 0.83;

/** sphere crop: 745 px square, the ball fills 94.9 % of it */
const SPHERE_FILL = 0.949;

const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];

const eu = sub(SLAB.F, SLAB.L); // left → front
const ev = sub(SLAB.B, SLAB.L); // left → back
const top = (u: number, v: number): Pt => add(add(SLAB.L, mul(eu, u)), mul(ev, v));

function bottomEdgeY(xLocal: number): number {
  const { Lb, Fb, Rb } = SLAB;
  if (xLocal <= Fb[0]) return Lb[1] + ((xLocal - Lb[0]) / (Fb[0] - Lb[0])) * (Fb[1] - Lb[1]);
  return Fb[1] + ((xLocal - Fb[0]) / (Rb[0] - Fb[0])) * (Rb[1] - Fb[1]);
}

export type Structure = ReturnType<typeof buildStructure>;

export function buildStructure({
  shift = 0.42, // how far each slab moves back-right, in slab widths
  rise = 300, // vertical gap between slabs, in slab px
  railU = 0.5,
  railInset = 0.06,
  sphereD = 262, // 180 → 216 (review, round 3) → 262: larger again, on the glass's own centre (owner, 23 Nov)
  railW = 15,
  labelGap = 92,
} = {}) {
  const offsets: Pt[] = [[0, 0]];
  for (let k = 1; k < 3; k++) offsets.push(add(offsets[k - 1], add(mul(ev, shift), [0, -rise])));

  const rails = [0, 1].map((k) => {
    const p = add(top(railU, shift + railInset), offsets[k]);
    const xl = p[0] - offsets[k + 1][0];
    const yTop = bottomEdgeY(xl) + offsets[k + 1][1];
    return { x: p[0], yBase: p[1], yTop: yTop - 46 /* tucked under the next slab, deep enough for the float */ };
  });

  // The ball touches the glass top face exactly where its diagonals cross (the owner's call: the centre of the
  // glass in perspective, not of the picture), and its centre stands RISE × radius above that point.
  const glassCentre: Pt = [(GLASS.L[0] + GLASS.R[0] + GLASS.B[0] + GLASS.F[0]) / 4, (GLASS.L[1] + GLASS.R[1] + GLASS.B[1] + GLASS.F[1]) / 4];
  const contact = add(glassCentre, offsets[2]);
  const sphere = { cx: contact[0], cy: contact[1] - (sphereD / 2) * RISE, d: sphereD, box: sphereD / SPHERE_FILL, contact };

  const minX = -labelGap - 220; // room for the slogan labels on the left of the bottom slab
  const maxX = SLAB.w + offsets[2][0] + 10;
  const minY = Math.min(offsets[2][1], sphere.cy - sphere.box / 2) - 24;
  const maxY = SLAB.h + 18;
  const W = maxX - minX;
  const H = maxY - minY;

  const slabs = offsets.map((o, k) => {
    const pt = (p: Pt): Pt => add(p, o);
    return {
      k,
      x: o[0],
      y: o[1],
      // visible edges of the box, used for the wireframe stage of the build
      edges: [
        [pt(SLAB.B), pt(SLAB.L)],
        [pt(SLAB.B), pt(SLAB.R)],
        [pt(SLAB.L), pt(SLAB.F)],
        [pt(SLAB.F), pt(SLAB.R)],
        [pt(SLAB.L), pt(SLAB.Lb)],
        [pt(SLAB.F), pt(SLAB.Fb)],
        [pt(SLAB.R), pt(SLAB.Rb)],
        [pt(SLAB.Lb), pt(SLAB.Fb)],
        [pt(SLAB.Fb), pt(SLAB.Rb)],
      ] as [Pt, Pt][],
      corners: [SLAB.B, SLAB.L, SLAB.R, SLAB.F, SLAB.Lb, SLAB.Rb, SLAB.Fb].map(pt),
      anchor: pt(SLAB.L),
    };
  });

  /** percentage helpers for absolutely positioned layers */
  const px = (x: number) => ((x - minX) / W) * 100;
  const py = (y: number) => ((y - minY) / H) * 100;
  const pw = (w: number) => (w / W) * 100;
  const ph = (h: number) => (h / H) * 100;

  return { slabs, rails, sphere, view: { minX, minY, W, H }, px, py, pw, ph, railW, labelGap };
}
