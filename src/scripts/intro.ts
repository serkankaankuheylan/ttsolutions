/**
 * Opening sequence pieces: the signal-lock emblem (SVG slices + colour channels)
 * and the particle field that carries the residue of the signal to the structure.
 * Everything here is deterministic (seeded), so scrubbing or skipping the master
 * timeline always lands on the same frames.
 */
import { EMBLEM } from '../brand/logo-data';

const SVGNS = 'http://www.w3.org/2000/svg';

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type IntroEmblem = ReturnType<typeof createIntro>;

export function createIntro(bandCount = 12) {
  const host = document.createElement('div');
  host.className = 'intro';
  host.setAttribute('aria-hidden', 'true');

  const field = document.createElement('div');
  field.className = 'intro-field';
  host.appendChild(field);

  const canvas = document.createElement('canvas');
  canvas.className = 'intro-canvas';
  host.appendChild(canvas);

  const wrap = document.createElement('div');
  wrap.className = 'intro-emblem';
  host.appendChild(wrap);

  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${EMBLEM.w} ${EMBLEM.h}`);
  svg.setAttribute('overflow', 'visible');
  wrap.appendChild(svg);

  const defs = document.createElementNS(SVGNS, 'defs');
  svg.appendChild(defs);

  const symbol = document.createElementNS(SVGNS, 'symbol');
  symbol.id = 'ie-shape';
  symbol.setAttribute('viewBox', `0 0 ${EMBLEM.w} ${EMBLEM.h}`);
  symbol.setAttribute('overflow', 'visible');
  [EMBLEM.bar, EMBLEM.stem, EMBLEM.right].forEach((d) => {
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    symbol.appendChild(p);
  });
  defs.appendChild(symbol);

  const pattern = document.createElementNS(SVGNS, 'pattern');
  pattern.id = 'ie-scan';
  pattern.setAttribute('width', '6');
  pattern.setAttribute('height', '5');
  pattern.setAttribute('patternUnits', 'userSpaceOnUse');
  pattern.innerHTML = '<rect width="6" height="1.6" fill="#000" opacity="0.55"/>';
  defs.appendChild(pattern);

  // irregular horizontal bands
  const r = rng(20261116);
  const cuts = [-14];
  for (let i = 1; i < bandCount; i++) cuts.push(-14 + ((EMBLEM.h + 28) * (i + (r() - 0.5) * 0.7)) / bandCount);
  cuts.push(EMBLEM.h + 14);
  cuts.sort((a, b) => a - b);

  const channels = ['a', 'b', 'w'] as const;
  const groups: Record<(typeof channels)[number], SVGGElement> = {} as never;
  channels.forEach((c) => {
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', `ie-ch ie-ch-${c}`);
    svg.appendChild(g);
    groups[c] = g;
  });

  const uses: { a: SVGUseElement; b: SVGUseElement; w: SVGUseElement; band: SVGGElement[] }[] = [];
  for (let i = 0; i < bandCount; i++) {
    const cp = document.createElementNS(SVGNS, 'clipPath');
    cp.id = `ie-band-${i}`;
    const rect = document.createElementNS(SVGNS, 'rect');
    rect.setAttribute('x', '-120');
    rect.setAttribute('y', cuts[i].toFixed(2));
    rect.setAttribute('width', String(EMBLEM.w + 240));
    rect.setAttribute('height', (cuts[i + 1] - cuts[i] + 0.4).toFixed(2));
    cp.appendChild(rect);
    defs.appendChild(cp);
    const entry = { band: [] as SVGGElement[] } as unknown as (typeof uses)[number];
    channels.forEach((c) => {
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('clip-path', `url(#ie-band-${i})`);
      const u = document.createElementNS(SVGNS, 'use');
      u.setAttribute('href', '#ie-shape');
      u.setAttribute('width', String(EMBLEM.w));
      u.setAttribute('height', String(EMBLEM.h));
      g.appendChild(u);
      groups[c].appendChild(g);
      entry[c] = u;
      entry.band.push(g);
    });
    uses.push(entry);
  }

  // the locked emblem is drawn in one piece: no band seams once the signal holds
  const solid = document.createElementNS(SVGNS, 'use');
  solid.setAttribute('href', '#ie-shape');
  solid.setAttribute('width', String(EMBLEM.w));
  solid.setAttribute('height', String(EMBLEM.h));
  solid.setAttribute('class', 'ie-solid');
  solid.setAttribute('opacity', '0');
  svg.appendChild(solid);

  const scan = document.createElementNS(SVGNS, 'rect');
  scan.setAttribute('class', 'ie-scanlines');
  scan.setAttribute('x', '-120');
  scan.setAttribute('y', '-20');
  scan.setAttribute('width', String(EMBLEM.w + 240));
  scan.setAttribute('height', String(EMBLEM.h + 40));
  scan.setAttribute('fill', 'url(#ie-scan)');
  svg.appendChild(scan);

  // light running through the seam: drawn only where the emblem is not, so it hugs the cut
  const mask = document.createElementNS(SVGNS, 'mask');
  mask.id = 'ie-outside';
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  mask.setAttribute('x', '-120');
  mask.setAttribute('y', '-60');
  mask.setAttribute('width', String(EMBLEM.w + 240));
  mask.setAttribute('height', String(EMBLEM.h + 120));
  mask.innerHTML = `<rect x="-120" y="-60" width="${EMBLEM.w + 240}" height="${EMBLEM.h + 120}" fill="#fff"/><use href="#ie-shape" width="${EMBLEM.w}" height="${EMBLEM.h}" fill="#000"/>`;
  defs.appendChild(mask);
  const seam = document.createElementNS(SVGNS, 'g');
  seam.setAttribute('class', 'ie-seam');
  seam.setAttribute('mask', 'url(#ie-outside)');
  [['ie-seam-glow', '13'], ['ie-seam-core', '5']].forEach(([cls, w]) => {
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('class', cls);
    p.setAttribute('d', EMBLEM.seam);
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-width', w);
    p.setAttribute('stroke-dasharray', '0.2 1.6');
    p.setAttribute('stroke-dashoffset', '0.2');
    seam.appendChild(p);
  });
  svg.appendChild(seam);
  const seamPaths = Array.from(seam.querySelectorAll('path'));

  /** one glitch frame: `step` picks the random pattern, `amount` scales it (0 = locked) */
  const glitch = (step: number, amount: number) => {
    const rr = rng(1009 + step * 7919);
    const amp = 46 * amount;
    const split = (5 + 11 * rr()) * amount;
    uses.forEach((u) => {
      const roll = rr();
      let dx = (rr() * 2 - 1) * amp;
      if (roll < 0.3 * (1 - amount * 0.4)) dx = 0;
      const gone = rr() < 0.13 * amount;
      const spread = split * (0.6 + rr() * 0.8);
      u.w.setAttribute('transform', `translate(${dx.toFixed(2)} 0)`);
      u.a.setAttribute('transform', `translate(${(dx - spread).toFixed(2)} 0)`);
      u.b.setAttribute('transform', `translate(${(dx + spread * 0.8).toFixed(2)} 0)`);
      u.band.forEach((g) => g.setAttribute('opacity', gone ? '0' : '1'));
    });
    const locked = amount === 0;
    groups.a.setAttribute('opacity', locked ? '0' : '0.9');
    groups.b.setAttribute('opacity', locked ? '0' : '0.9');
    groups.w.setAttribute('opacity', locked ? '0' : '1');
    solid.setAttribute('opacity', locked ? '1' : '0');
    scan.setAttribute('opacity', locked ? '0' : String(Math.min(1, 0.35 + amount)));
  };

  return { host, field, canvas, wrap, svg, seam, seamPaths, glitch };
}

/* -------------------------------------------------------------------------------------- */

type Particle = {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  delay: number;
  dur: number;
  carrier: boolean;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Light residue streaming from the locked emblem to the structure's corner points. */
export function createParticles(canvas: HTMLCanvasElement, from: DOMRect, targets: { x: number; y: number }[], seed = 7) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const g = canvas.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = rng(seed);

  const ps: Particle[] = [];
  const spawn = () => ({ x: from.left + from.width * (0.2 + r() * 0.6), y: from.top + from.height * (0.15 + r() * 0.7) });
  targets.forEach((t, i) => {
    const s = spawn();
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const len = Math.hypot(dx, dy) || 1;
    // one family of gentle arcs, all bowing the same way: a stream, not a burst
    const bow = len * (0.16 + r() * 0.08);
    const nx = dy / len;
    const ny = -dx / len;
    const side = ny < 0 ? 1 : -1;
    const slab = Math.floor(i / 7);
    ps.push({
      sx: s.x,
      sy: s.y,
      cx: s.x + dx * 0.5 + nx * bow * side,
      cy: s.y + dy * 0.5 + ny * bow * side,
      tx: t.x,
      ty: t.y,
      delay: slab * 0.14 + (i % 7) * 0.03 + r() * 0.05,
      dur: 1.05 + r() * 0.25,
      carrier: true,
    });
  });
  const span = Math.max(...ps.map((p) => p.delay + p.dur)) + 0.35;

  const at = (p: Particle, k: number) => {
    const u = 1 - k;
    return { x: u * u * p.sx + 2 * u * k * p.cx + k * k * p.tx, y: u * u * p.sy + 2 * u * k * p.cy + k * k * p.ty };
  };

  /** draw the field at time `time` (seconds since the particles were released) */
  const draw = (time: number) => {
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for (const p of ps) {
      const lt = (time - p.delay) / p.dur;
      if (lt <= 0) continue;
      if (lt >= 1) {
        if (!p.carrier) continue;
        const f = (time - p.delay - p.dur) / 0.35; // arrival flash
        if (f > 1) continue;
        g.strokeStyle = `rgba(183,246,239,${(0.7 * (1 - f)).toFixed(3)})`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(p.tx, p.ty, 2 + f * 9, 0, Math.PI * 2);
        g.stroke();
        continue;
      }
      const k = p.carrier ? ease(lt) : 1 - Math.pow(1 - lt, 2);
      const k0 = Math.max(0, k - 0.055);
      const a = at(p, k);
      const b = at(p, k0);
      const alpha = p.carrier ? Math.min(1, lt * 4) * 0.95 : (1 - lt) * 0.55;
      const grad = g.createLinearGradient(b.x, b.y, a.x, a.y);
      grad.addColorStop(0, 'rgba(44,229,213,0)');
      grad.addColorStop(1, `rgba(183,246,239,${alpha.toFixed(3)})`);
      g.strokeStyle = grad;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(a.x, a.y);
      g.stroke();
      g.fillStyle = `rgba(230,255,252,${alpha.toFixed(3)})`;
      g.beginPath();
      g.arc(a.x, a.y, 1.25, 0, Math.PI * 2);
      g.fill();
    }
  };

  /** arrival time of each carrier, in target order */
  const arrivals = ps.filter((p) => p.carrier).map((p) => p.delay + p.dur);
  return { draw, span, arrivals };
}
