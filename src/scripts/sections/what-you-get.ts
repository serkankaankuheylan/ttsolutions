/**
 * What You Get with TT (components/home/WhatYouGet.astro, TASARIM.md §8.6): “printing”. As the report comes into
 * view it fills itself: its name and week, the owner and the next milestone, the three states (the milestones
 * counting from 0/5 to 3/5, the states' dots set as they are printed), then the five headings and their lines one
 * after another (a check on each line that is done, the risk with its amber dot), “Next week focus” last. Then,
 * without a pause, the hairlines are drawn out from the report and the notes open.
 * Wide (≥ 1280 px): each note stands at the height of its place on the report (notes that would meet share the
 * room, centred on their places), its hairline running out level and, where it must change height, along the
 * logo's cut. A note under the pointer (or focused) lights its place; the rest of the report steps back. The
 * glass answers the pointer: its sheen slides and it turns a degree or two, and stops when it has arrived.
 * Narrow: six numbered marks on the report; as a mark crosses the middle of the screen it lights and its note shows
 * in the plate under the report (which keeps to the screen's foot while the report goes by); a tap on a mark shows
 * its note too. Reduced motion: printed, drawn and open from the start; the glass does not turn.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';

const WIDE = '(min-width: 1280px)';
/** the logo's cut: rise over run (45.6°), the hairlines' change of height */
const CUT = 1.0212;
/** s: one line after the next, a line's own printing, the hairlines and the notes */
const T = { line: 0.064, wipe: 0.34, count: 0.11, dot: 0.2, leader: 0.34, leaderGap: 0.05, note: 0.5 };
/** wide: the room between two notes on one side; a hairline's distance from its note's words */
const NOTE_GAP = 24;
const STUB = 14;
/** narrow: the height on the screen (from its top) at which a mark lights as it crosses */
const LIGHT_AT = 0.5;

type Side = 'left' | 'right';
const NS = 'http://www.w3.org/2000/svg';

export function initWhatYouGet(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-wyg]');
  const stage = root?.querySelector<HTMLElement>('[data-wyg-stage]');
  const doc = root?.querySelector<HTMLElement>('[data-wyg-doc]');
  const svg = root?.querySelector<SVGSVGElement>('[data-wyg-lines]');
  const list = root?.querySelector<HTMLElement>('[data-wyg-notes]');
  if (!root || !stage || !doc || !svg || !list) return;
  const wrap = root.querySelector<HTMLElement>('[data-wyg-wrap]')!;
  const edge = doc.querySelector<HTMLElement>('[data-wyg-edge]')!;
  const notes = Array.from(list.querySelectorAll<HTMLElement>('[data-wyg-note]'));
  const titles = notes.map((n) => n.querySelector<HTMLElement>('.wyg-note-title')!);
  const sides = notes.map((n) => n.dataset.side as Side);
  const ats = notes.map((n) => n.dataset.at!);
  const anchors = ats.map((a) => (a === 'doc' ? doc : doc.querySelector<HTMLElement>(`[data-anchor="${a}"]`)!));
  const marks = ats.map((a, i) => (a === 'doc' ? doc.querySelector<HTMLElement>('.wyg-mark-doc')! : anchors[i].querySelector<HTMLElement>('.wyg-mark')!));
  // the words a hairline ends beside: a row's key, the week, an item (the three states: their block)
  const pins = ats.map((a, i) => (a === 'owner' ? anchors[i].querySelector<HTMLElement>('dt')! : a === 'week' ? anchors[i].querySelector<HTMLElement>('span')! : anchors[i]));
  const lines = Array.from(doc.querySelectorAll<HTMLElement>('[data-print]'));
  const count = doc.querySelector<HTMLElement>('[data-count]');
  const countText = count?.textContent ?? '';
  const motion = !app.reduce;
  const wideNow = () => window.matchMedia(WIDE).matches;

  /* --- the hairlines (drawn in the stage's own px) --------------------------------------------------------- */

  const groups = notes.map(() => {
    const g = document.createElementNS(NS, 'g');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('pathLength', '1');
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '2.5');
    g.append(p, c);
    svg.append(g);
    return g;
  });
  const paths = groups.map((g) => g.querySelector('path')!);
  const dots = groups.map((g) => g.querySelector('circle')!);

  /** where a hairline starts on the report (stage px): beside its words, in the glass's margin; or on the glass's edge */
  const dotAt = (i: number, s: DOMRect): [number, number] => {
    if (ats[i] === 'doc') {
      const e = edge.getBoundingClientRect();
      return [e.left - s.left, e.top - s.top];
    }
    const a = anchors[i].getBoundingClientRect();
    const p = pins[i].getBoundingClientRect();
    // an item's first line (it may wrap)
    const lh = ats[i] === 'scope' || ats[i] === 'vendors' ? parseFloat(getComputedStyle(pins[i]).lineHeight) || p.height : p.height;
    const y = p.top + Math.min(p.height, lh) / 2;
    return [(sides[i] === 'left' ? a.left - 10 : a.right + 10) - s.left, y - s.top];
  };

  const half = (v: number) => Math.round(v * 2) / 2;
  const fx = (v: number) => Math.round(v * 100) / 100;

  /** from the report (x0, y0) out to a note (x1, y1): level, and where the height changes, along the logo's cut,
   *  centred between the glass's edge and the note */
  const route = (x0: number, y0r: number, x1: number, y1r: number, side: Side, edgeX: number) => {
    const y0 = half(y0r);
    const y1 = half(y1r);
    const dy = y1 - y0;
    // (a note at its place's height: one straight line; it tips by a pixel or two as the glass turns)
    if (Math.abs(dy) < 6) return `M${fx(x0)} ${y0}L${fx(x1)} ${y1}`;
    const dir = side === 'left' ? -1 : 1; // outward
    const run = Math.abs(dy) / CUT;
    const lo = dir < 0 ? x1 + 6 + run : x0 + 6;
    const hi = dir < 0 ? x0 - 6 : x1 - 6 - run;
    if (lo > hi) return `M${fx(x0)} ${y0}H${fx(x0 + dir * 6)}L${fx(x1 - dir * 6)} ${y1}H${fx(x1)}`;
    const a = Math.min(hi, Math.max(lo, (edgeX + x1) / 2 - (dir * run) / 2));
    return `M${fx(x0)} ${y0}H${fx(a)}L${fx(a + dir * run)} ${y1}H${fx(x1)}`;
  };

  /* --- wide: each note at its place's height ------------------------------------------------------------- */

  type Placed = { left: number; top: number; width: number; lh: number };
  let placed: Placed[] | null = null;

  /** one side's notes, in their places' order: notes that would meet stand together, centred on their places */
  const solve = (items: { i: number; want: number; h: number }[], lo: number, hi: number) => {
    type Cluster = { items: typeof items; top: number; h: number };
    const cs: Cluster[] = [];
    for (const it of items) {
      cs.push({ items: [it], top: it.want, h: it.h });
      while (cs.length > 1) {
        const a = cs[cs.length - 2];
        const b = cs[cs.length - 1];
        if (a.top + a.h + NOTE_GAP <= b.top) break;
        const all = [...a.items, ...b.items];
        let off = 0;
        let sum = 0;
        all.forEach((x) => {
          sum += x.want - off;
          off += x.h + NOTE_GAP;
        });
        cs.splice(cs.length - 2, 2, { items: all, top: sum / all.length, h: off - NOTE_GAP });
      }
    }
    // inside the stage, still apart
    let end = -Infinity;
    for (const c of cs) {
      c.top = Math.max(c.top, lo, end + NOTE_GAP);
      end = c.top + c.h;
    }
    let next = Infinity;
    for (let k = cs.length - 1; k >= 0; k--) {
      cs[k].top = Math.min(cs[k].top, hi - cs[k].h, next - NOTE_GAP - cs[k].h);
      next = cs[k].top;
    }
    const tops = new Map<number, number>();
    cs.forEach((c) => {
      let y = c.top;
      c.items.forEach((x) => {
        tops.set(x.i, y);
        y += x.h + NOTE_GAP;
      });
    });
    return tops;
  };

  const unplace = () => {
    placed = null;
    notes.forEach((n) => {
      n.style.left = '';
      n.style.top = '';
      n.style.width = '';
    });
    edge.style.top = '';
  };

  const place = () => {
    if (!wideNow()) return unplace();
    const s = stage.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(stage).columnGap) || 80;
    const em = parseFloat(getComputedStyle(notes[0]).fontSize) || 16;
    const colL = w.left - gap - s.left; // the left column's inner edge
    const colR = w.right + gap - s.left; // the right column's
    const P: Placed[] = notes.map((n, i) => {
      const width = Math.min(19 * em, sides[i] === 'left' ? colL : s.width - colR);
      n.style.width = `${width}px`;
      const left = sides[i] === 'left' ? colL - width : colR;
      n.style.left = `${left}px`;
      return { left, top: 0, width, lh: parseFloat(getComputedStyle(titles[i]).lineHeight) || 24 };
    });
    // where each would stand: its title's first line at its place's height (the document's own note: two thirds down)
    const docTop = w.top - s.top;
    const want = notes.map((_, i) => (ats[i] === 'doc' ? docTop + w.height * 0.66 : dotAt(i, s)[1]) - P[i].lh / 2);
    (['left', 'right'] as Side[]).forEach((side) => {
      const items = notes
        .map((n, i) => ({ i, want: want[i], h: n.offsetHeight }))
        .filter((it) => sides[it.i] === side)
        .sort((a, b) => a.want - b.want);
      const tops = solve(items, 0, s.height);
      tops.forEach((top, i) => {
        P[i].top = top;
        notes[i].style.top = `${top}px`;
      });
    });
    // the glass's edge at the height of its note's title
    const k = ats.indexOf('doc');
    if (k >= 0) edge.style.top = `${P[k].top + P[k].lh / 2 - docTop}px`;
    placed = P;
  };

  const draw = () => {
    if (!placed) return;
    const s = stage.getBoundingClientRect();
    const d = doc.getBoundingClientRect();
    placed.forEach((p, i) => {
      const [x0, y0] = dotAt(i, s);
      const x1 = sides[i] === 'left' ? p.left + p.width + STUB : p.left - STUB;
      const y1 = p.top + p.lh / 2;
      paths[i].setAttribute('d', route(x0, y0, x1, y1, sides[i], sides[i] === 'left' ? d.left - s.left : d.right - s.left));
      dots[i].setAttribute('cx', String(fx(x0)));
      dots[i].setAttribute('cy', String(half(y0)));
    });
  };

  /* --- lighting a note's place ---------------------------------------------------------------------------- */

  let lit = -1;
  const light = (i: number) => {
    if (i === lit) return;
    lit = i;
    anchors.forEach((a, k) => a !== doc && a.classList.toggle('is-lit', k === i));
    doc.classList.toggle('is-lit-doc', i >= 0 && ats[i] === 'doc');
    // wide: the rest of the report steps back (on a phone it is being read as it goes by: only the place lights)
    doc.classList.toggle('is-focus', i >= 0 && ats[i] !== 'doc' && wideNow());
    groups.forEach((g, k) => g.classList.toggle('is-on', k === i));
  };

  let ready = false; // the notes are open (hovering lights a place)

  notes.forEach((n, i) => {
    scope.on(n, 'pointerenter', (e) => {
      if ((e as PointerEvent).pointerType === 'mouse' && wideNow() && ready) light(i);
    });
    scope.on(n, 'pointerleave', () => {
      if (wideNow() && lit === i && !n.contains(document.activeElement)) light(-1);
    });
    // (the note's button takes the focus: focusin / focusout bubble up to the note)
    scope.on(n, 'focusin', () => (wideNow() ? light(i) : show(i)));
    scope.on(n, 'focusout', () => {
      if (wideNow() && lit === i) light(-1);
    });
  });

  /* --- narrow: the lit mark and its note ------------------------------------------------------------------ */

  let active = -1;
  const show = (i: number) => {
    if (i === active) return;
    active = i;
    notes.forEach((n, k) => n.classList.toggle('is-on', k === i));
    marks.forEach((m, k) => m.classList.toggle('is-on', k === i));
    list.classList.toggle('has-note', i >= 0);
    light(i);
  };

  /** the plate under the report keeps the height of its longest note (it never grows under the reader) */
  const reserve = () => {
    list.style.removeProperty('--wyg-note-h');
    if (wideNow()) return;
    list.classList.add('is-measuring');
    const h = Math.max(...notes.map((n) => n.getBoundingClientRect().height));
    list.classList.remove('is-measuring');
    const cs = getComputedStyle(list);
    list.style.setProperty('--wyg-note-h', `${Math.ceil(h + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom))}px`);
  };

  // the last mark above the screen's middle lights (a mark's crossing in either direction is all that is watched)
  let crossed = -1;
  const cross = () => {
    if (wideNow()) return;
    const line = window.innerHeight * LIGHT_AT;
    let k = -1;
    marks.forEach((m, i) => {
      const r = m.getBoundingClientRect();
      if (r.height && r.top + r.height / 2 < line) k = i;
    });
    if (k === crossed) return;
    crossed = k;
    show(k);
  };
  const watch = scope.observe(new IntersectionObserver(cross, { rootMargin: `0px 0px -${(1 - LIGHT_AT) * 100}% 0px` }));
  marks.forEach((m) => watch.observe(m));
  marks.forEach((m, i) =>
    scope.on(m, 'click', () => {
      if (!wideNow()) show(i);
    }),
  );

  /* --- the glass answers the pointer (wide, a mouse, motion) ---------------------------------------------- */

  const tilt = { rx: 0, ry: 0, sx: 30, sy: 16 };
  const applyTilt = () => {
    doc.style.setProperty('--rx', `${tilt.rx.toFixed(3)}deg`);
    doc.style.setProperty('--ry', `${tilt.ry.toFixed(3)}deg`);
    doc.style.setProperty('--sx', `${tilt.sx.toFixed(2)}%`);
    doc.style.setProperty('--sy', `${tilt.sy.toFixed(2)}%`);
    draw();
  };
  if (motion && app.finePointer) {
    // (one tween per value, all restarted together; the last made, updated last in a frame, redraws)
    const to = scope.gsap(() => {
      const o = { duration: 0.9, ease: 'power3.out' };
      return [gsap.quickTo(tilt, 'rx', o), gsap.quickTo(tilt, 'ry', o), gsap.quickTo(tilt, 'sx', o), gsap.quickTo(tilt, 'sy', { ...o, onUpdate: applyTilt })];
    })!;
    const aim = (rx: number, ry: number, sx: number, sy: number) => {
      to[0](rx);
      to[1](ry);
      to[2](sx);
      to[3](sy);
    };
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    scope.on(root, 'pointermove', (e) => {
      const pe = e as PointerEvent;
      if (pe.pointerType !== 'mouse' || !wideNow()) return;
      const r = wrap.getBoundingClientRect();
      const px = clamp(((pe.clientX - r.left) / r.width) * 2 - 1);
      const py = clamp(((pe.clientY - r.top) / r.height) * 2 - 1);
      aim(-py * 1.2, px * 1.5, 50 + px * 38, 46 + py * 36);
    });
    scope.on(root, 'pointerleave', () => aim(0, 0, 30, 16));
  }

  /* --- layout --------------------------------------------------------------------------------------------- */

  const relayout = () => {
    light(-1);
    show(-1);
    crossed = -1;
    place();
    draw();
    reserve();
    cross();
  };
  relayout();
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    relayout();
  });
  document.fonts?.ready.then(scope.guard(relayout));

  scope.add(() => {
    light(-1);
    show(-1);
    unplace();
    groups.forEach((g) => g.remove());
    list.style.removeProperty('--wyg-note-h');
    ['--rx', '--ry', '--sx', '--sy'].forEach((p) => doc.style.removeProperty(p));
    if (count) count.textContent = countText;
    doc.querySelectorAll<HTMLElement>('[data-print], .status').forEach((el) => el.style.removeProperty('--chk'));
    doc.querySelectorAll<HTMLElement>('.doc-stats, .doc-section').forEach((el) => el.style.removeProperty('--rule'));
  });

  /* --- the printing ---------------------------------------------------------------------------------------- */

  if (!motion) {
    ready = true;
    return debugHandle();
  }

  // waiting: nothing printed, no hairline, no note (the glass alone)
  const [made, of] = countText.split('/');
  const counted = parseInt(made, 10) || 0;
  const chkOf = (el: HTMLElement) => (el.matches('.status, .doc-items[data-mark="done"] li, .doc-items[data-mark="risk"] li') ? el : el.querySelector<HTMLElement>('.status'));
  const chks = lines.map(chkOf).filter(Boolean) as HTMLElement[];
  // the rules under the states and between the sections, each printed as the last line above it is
  const rules = Array.from(doc.querySelectorAll<HTMLElement>('.doc-stats, .doc-section:not(:last-child)'));
  const ruleAfter = new Map(rules.map((b) => [Array.from(b.querySelectorAll('[data-print]')).pop(), b] as const));
  gsap.set(lines, { clipPath: 'inset(0% 100% 0% 0%)' });
  chks.forEach((c) => c.style.setProperty('--chk', '0'));
  rules.forEach((b) => b.style.setProperty('--rule', '0'));
  if (count) count.textContent = `0/${of}`;
  paths.forEach((p) => {
    p.setAttribute('stroke-dasharray', '1 1');
    p.setAttribute('stroke-dashoffset', '1');
  });
  dots.forEach((c) => c.setAttribute('r', '0'));
  if (wideNow()) gsap.set(notes, { opacity: 0 });

  whenNear(scope, doc, () => {
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(lines, { clearProps: 'clipPath' });
        chks.forEach((c) => c.style.removeProperty('--chk'));
        rules.forEach((b) => b.style.removeProperty('--rule'));
        paths.forEach((p) => {
          p.removeAttribute('stroke-dasharray');
          p.removeAttribute('stroke-dashoffset');
        });
        ready = true;
      },
    });
    let t = 0;
    lines.forEach((el) => {
      tl.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: T.wipe, ease: 'power2.out' }, t);
      const c = chkOf(el);
      if (c) tl.to(c, { '--chk': 1, duration: 0.32, ease: 'back.out(2.6)' }, t + T.wipe * 0.55);
      const rule = ruleAfter.get(el);
      if (rule) tl.to(rule, { '--rule': 1, duration: 0.44, ease: 'power2.out' }, t + T.wipe * 0.4);
      if (count && el.contains(count)) {
        // the milestones count into place as their line is printed
        for (let k = 1; k <= counted; k++) tl.call(() => void (count.textContent = `${k}/${of}`), [], t + 0.06 + k * T.count);
      }
      t += T.line;
    });
    // without a pause, the hairlines out from the report, and the notes open as theirs reach them
    const from = t - T.line + T.wipe * 0.5;
    const wide = wideNow();
    notes.forEach((n, i) => {
      const at = from + i * T.leaderGap;
      tl.to(dots[i], { attr: { r: 2.5 }, duration: T.dot, ease: 'back.out(3)' }, at);
      tl.to(paths[i], { attr: { 'stroke-dashoffset': 0 }, duration: T.leader, ease: 'power2.inOut' }, at + 0.04);
      if (wide) tl.fromTo(n, { opacity: 0, x: sides[i] === 'left' ? 12 : -12 }, { opacity: 1, x: 0, duration: T.note, ease: 'power3.out', clearProps: 'opacity,transform' }, at + 0.04 + T.leader * 0.72);
    });
    // (narrow: the notes show in their plate as the marks cross; the plate is never empty while seen)
    if (!wide) gsap.set(notes, { clearProps: 'opacity' });
  });

  return debugHandle();

  function debugHandle() {
    if (!debug()) return;
    (window as unknown as { __wyg: unknown }).__wyg = {
      ready: () => ready,
      lit: () => lit,
      active: () => active,
      light: (i: number) => light(i),
      show: (i: number) => show(i),
      placed: () => placed,
      relayout,
    };
    scope.add(() => delete (window as unknown as { __wyg?: unknown }).__wyg);
  }
}
