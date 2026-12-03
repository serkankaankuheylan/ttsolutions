/**
 * The cover system (TASARIM.md §14.2): drawings made by code, in the site's line language (aqua lines on the deep
 * ground), never a stock photograph and never a word. One module for every place that draws them:
 *  - an Insights record's cover (components/insights/Cover.astro): the drawing of its kind, laid out by its title;
 *  - the share images (components/share/ShareCard.astro, data/share.ts): a record's own drawing, or a page's.
 *
 * A record's drawing lives in a 1200 × 630 frame (the share image's own shape). A page's drawing lives in a box of
 * its own size (ART below): each page draws the idea of its own first section, so no two pages share a drawing.
 * (How We Work's card shows the page's own line instead, in the page's own styles: components/share/ShareCard.astro.)
 */
import type { InsightType } from './insights';

export type ShapeKind =
  | 'path' // a line of light
  | 'tick' // a ruler's tick, a quieter line
  | 'rect' // a box, waiting
  | 'node' // a box, the one in hand
  | 'check' // a ticked box
  | 'bar-a' // before (amber: the meaning colour of a problem)
  | 'bar-b' // after
  | 'dot' // a point of the grid
  | 'ring' // a node of a line: a ring around its point
  | 'hot' // the lit node
  | 'text' // a line standing for a sentence (no words)
  | 'text-dim'
  | 'scan' // the light that runs over a waiting row
  | 'cursor'; // the caret of the first record
export interface Shape {
  kind: ShapeKind;
  d?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /** a ring's or a dot's radius */
  r?: number;
}

/** a seeded generator: FNV-1a of the text, then mulberry32 (the same title gives the same drawing) */
export function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { hash: h >>> 0, rnd, pick: (n: number) => Math.floor(rnd() * n) };
}
const r1 = (v: number) => Math.round(v * 10) / 10;

export const FRAME = { w: 1200, h: 630 };

/**
 * A record's drawing, by its kind (§14.2): execution frameworks a flow of nodes on a grid, case studies bars of
 * before and after on one ground line, practical guidance a ruler and a column of check boxes. In the 1200 × 630 frame.
 */
export function recordArt(type: InsightType, title: string): { shapes: Shape[]; hash: number } {
  const { rnd, pick, hash } = seeded(title);
  const shapes: Shape[] = [];
  if (type === 'frameworks') {
    // a flow: nodes on a 5 × 3 grid, joined by right-angled lines in reading order; one of them the one in hand
    const cols = 5;
    const rows = 3;
    const gx = (c: number) => 170 + c * 215;
    const gy = (rw: number) => 150 + rw * 165;
    const nodes: [number, number][] = [];
    let rw = pick(rows);
    for (let c = 0; c < cols; c++) {
      nodes.push([c, rw]);
      if (rnd() < 0.45 && c < cols - 1) nodes.push([c, (rw + 1 + pick(rows - 1)) % rows]);
      rw = rnd() < 0.5 ? rw : (rw + 1 + pick(rows - 1)) % rows;
    }
    for (let i = 1; i < nodes.length; i++) {
      const [c0, r0] = nodes[i - 1];
      const [c1, r1b] = nodes[i];
      const x0 = gx(c0) + 56;
      const y0 = gy(r0);
      const x1 = gx(c1) - 56;
      const y1 = gy(r1b);
      const mx = c0 === c1 ? gx(c0) : r1((x0 + x1) / 2);
      shapes.push({ kind: 'path', d: c0 === c1 ? `M${gx(c0)} ${y0 + 30} V${y1 - 30}` : `M${x0} ${y0} H${mx} V${y1} H${x1}` });
    }
    const hot = pick(nodes.length);
    nodes.forEach(([c, rw2], i) => shapes.push({ kind: i === hot ? 'node' : 'rect', x: gx(c) - 56, y: gy(rw2) - 30, w: 112, h: 60 }));
  } else if (type === 'cases') {
    // before and after: pairs of bars on one ground line
    const n = 4 + pick(3);
    const span = 860;
    const step = span / n;
    for (let i = 0; i < n; i++) {
      const x = 170 + i * step;
      const before = 80 + rnd() * 200;
      const after = Math.min(400, before + 60 + rnd() * 170);
      shapes.push({ kind: 'bar-a', x: r1(x), y: r1(500 - before), w: 34, h: r1(before) });
      shapes.push({ kind: 'bar-b', x: r1(x + 44), y: r1(500 - after), w: 34, h: r1(after) });
    }
    shapes.push({ kind: 'path', d: 'M130 500 H1070' });
  } else {
    // a ruler across the top, and a column of check boxes, some ticked
    for (let x = 140; x <= 1060; x += 20) shapes.push({ kind: 'tick', d: `M${x} 120 V${(x - 140) % 100 === 0 ? 150 : 136}` });
    shapes.push({ kind: 'path', d: 'M140 120 H1060' });
    const n = 4 + pick(2);
    for (let i = 0; i < n; i++) {
      const y = 210 + i * (330 / n);
      const ticked = rnd() < 0.6;
      shapes.push({ kind: ticked ? 'check' : 'rect', x: 170, y: r1(y), w: 40, h: 40 });
      const len = 260 + rnd() * 520;
      shapes.push({ kind: 'path', d: `M246 ${r1(y + 20)} H${r1(246 + len)}` });
    }
  }
  return { shapes, hash };
}

/** the box a page's drawing lives in (the right part of a share image: data/share.ts places it) */
export const ART = { w: 520, h: 440 };

export type PageArt = 'log' | 'quad' | 'link' | 'tree' | 'document' | 'missing';

/**
 * A page's drawing, in the ART box. Each is the idea of the page's own first section, reduced to lines:
 *  - log (Insights, §14.3): the log waiting for its first record: three groups of empty rows, the light running over
 *    them, the caret on the first;
 *  - quad (Careers, §15): one plate cut in four by two lines of light, one quarter opened;
 *  - link (Contact, §13.1): two nodes and the line between them, one beat of light on it;
 *  - tree (Site map, §16): the root, its three branches and every page at their tips (counted from data/sitemap.ts);
 *  - document (Privacy, Cookie Policy, §16): the reader: its contents with the one being read lit, and the page;
 *  - missing (404, §16): the dot grid with one point missing.
 */
export function pageArt(kind: PageArt, seed: string, opt: { leaves?: number[] } = {}): Shape[] {
  const { rnd, pick } = seeded(seed);
  const { w: W, h: H } = ART;
  const s: Shape[] = [];
  if (kind === 'log') {
    // three groups (the three kinds of record), three empty rows each; the scan light over one row; the caret
    const left = 0;
    const right = W;
    let y = 22;
    let first = true;
    const scanRow = 1 + pick(6);
    let row = 0;
    for (let g = 0; g < 3; g++) {
      s.push({ kind: 'tick', d: `M${left} ${y} H${r1(left + 120 + rnd() * 60)}` }); // the group's name
      y += 30;
      for (let i = 0; i < 3; i++) {
        s.push({ kind: 'tick', d: `M${left} ${r1(y + 17)} H${right}` }); // the row's rule
        s.push({ kind: 'text-dim', d: `M${left} ${y} H${left + 56}` }); // its date
        const len = 150 + rnd() * 170;
        s.push({ kind: 'text-dim', d: `M${left + 84} ${y} H${r1(left + 84 + len)}` }); // its title, not written yet
        s.push({ kind: 'rect', x: right - 92, y: y - 9, w: 92, h: 18 }); // its state (“Coming Soon”)
        if (row === scanRow) s.push({ kind: 'scan', x: r1(left + 84 + len * 0.35), y: y - 3, w: 120, h: 6 });
        if (first) {
          s.push({ kind: 'cursor', x: left + 84, y: y - 11, w: 3, h: 22 });
          first = false;
        }
        y += 34;
        row++;
      }
      y += 12;
    }
  } else if (kind === 'quad') {
    // the plate, and the two lines that cut it; the top-left quarter opened (the lines moved to make room)
    const px = 30;
    const py = 40;
    const pw = W - 60;
    const ph = H - 80;
    const cx = r1(px + pw * (0.6 + rnd() * 0.06));
    const cy = r1(py + ph * (0.58 + rnd() * 0.06));
    s.push({ kind: 'rect', x: px, y: py, w: pw, h: ph });
    s.push({ kind: 'path', d: `M${cx} ${py} V${py + ph}` });
    s.push({ kind: 'path', d: `M${px} ${cy} H${px + pw}` });
    s.push({ kind: 'hot', x: cx, y: cy, r: 7 });
    // the opened quarter's sentence; the closed ones keep a single short line
    for (let i = 0; i < 3; i++) s.push({ kind: i === 0 ? 'text' : 'text-dim', d: `M${px + 34} ${py + 48 + i * 30} H${r1(px + 34 + (cx - px - 70) * (i === 2 ? 0.55 : 0.92 - i * 0.12))}` });
    s.push({ kind: 'text-dim', d: `M${cx + 28} ${py + 48} H${r1(cx + 28 + (px + pw - cx - 56) * 0.7)}` });
    s.push({ kind: 'text-dim', d: `M${px + 34} ${cy + 40} H${r1(px + 34 + (cx - px - 68) * 0.5)}` });
    s.push({ kind: 'text-dim', d: `M${cx + 28} ${cy + 40} H${r1(cx + 28 + (px + pw - cx - 56) * 0.6)}` });
  } else if (kind === 'link') {
    // two nodes and the line between them (Contact's opening): you, open, and TT, lit; one beat of light on its way
    const y = r1(H / 2);
    const x0 = 40;
    const x1 = W - 40;
    s.push({ kind: 'tick', d: `M${x0 + 18} ${y} H${x1 - 18}` });
    s.push({ kind: 'path', d: `M${x0 + 18} ${y} H${r1(x0 + (x1 - x0) * 0.62)}` });
    s.push({ kind: 'scan', x: r1(x0 + (x1 - x0) * 0.62 - 110), y: y - 3, w: 110, h: 6 });
    s.push({ kind: 'ring', x: x0, y, r: 17 });
    s.push({ kind: 'hot', x: x1, y, r: 17 });
  } else if (kind === 'tree') {
    // the root on the left, its three branches, and the pages at their tips, in right-angled lines
    const leaves = opt.leaves ?? [6, 6, 2];
    const n = leaves.reduce((a, b) => a + b, 0) + leaves.length - 1; // a gap between the branches
    const top = 14;
    const pitch = (H - 2 * top) / (n - 1);
    const rx = 10;
    const bx = 170;
    const lx = 300;
    let k = 0;
    const ys: number[] = [];
    leaves.forEach((count, b) => {
      const y0 = top + k * pitch;
      const y1 = top + (k + count - 1) * pitch;
      const by = r1((y0 + y1) / 2);
      ys.push(by);
      for (let i = 0; i < count; i++) {
        const y = r1(top + (k + i) * pitch);
        s.push({ kind: 'path', d: `M${bx + 12} ${by} H${(bx + lx) / 2} V${y} H${lx - 6}` });
        s.push({ kind: 'dot', x: lx, y, r: 4 });
        s.push({ kind: 'text-dim', d: `M${lx + 22} ${y} H${r1(lx + 22 + 70 + rnd() * 120)}` });
      }
      k += count + 1;
      s.push({ kind: b === 1 ? 'hot' : 'ring', x: bx, y: by, r: 11 });
    });
    const ry = r1((ys[0] + ys[ys.length - 1]) / 2);
    ys.forEach((by) => s.push({ kind: 'path', d: `M${rx + 14} ${ry} H${(rx + bx) / 2} V${by} H${bx - 12}` }));
    s.push({ kind: 'hot', x: rx, y: ry, r: 14 });
  } else if (kind === 'document') {
    // the contents (one lit: the heading being read) and the page: a title, then paragraphs of lines
    const cx = 0;
    const items = 6 + pick(3);
    const lit = 1 + pick(items - 2);
    for (let i = 0; i < items; i++) {
      const y = 40 + i * 30;
      s.push({ kind: i === lit ? 'path' : 'tick', d: `M${cx + (i === lit ? 0 : 0)} ${y} H${r1(cx + 60 + rnd() * 50)}` });
    }
    s.push({ kind: 'path', d: `M${cx - 14} ${40 + lit * 30 - 11} V${40 + lit * 30 + 11}` });
    const px = 176;
    const pw = W - px;
    s.push({ kind: 'rect', x: px, y: 0, w: pw, h: H });
    let y = 46;
    s.push({ kind: 'text', d: `M${px + 34} ${y} H${r1(px + 34 + pw * 0.46)}` });
    y += 46;
    while (y < H - 40) {
      const lines = 2 + pick(3);
      for (let i = 0; i < lines && y < H - 30; i++) {
        const full = pw - 68;
        s.push({ kind: 'text-dim', d: `M${px + 34} ${y} H${r1(px + 34 + (i === lines - 1 ? full * (0.35 + rnd() * 0.4) : full))}` });
        y += 22;
      }
      y += 20;
    }
  } else {
    // the 404's grid: points every 44 px, one of them missing, an empty ring where it should be
    const gap = 44;
    const cols = Math.floor(W / gap);
    const rows = Math.floor(H / gap);
    const mc = 2 + pick(cols - 4);
    const mr = 1 + pick(rows - 2);
    for (let c = 0; c <= cols; c++)
      for (let r = 0; r <= rows; r++) {
        if (c === mc && r === mr) s.push({ kind: 'ring', x: c * gap, y: r * gap, r: 7 });
        else s.push({ kind: 'dot', x: c * gap, y: r * gap, r: 2.2 });
      }
  }
  return s;
}
