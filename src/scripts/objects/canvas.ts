/**
 * One canvas for one or more service objects (scene/objects.ts), laid over a host element. Each object stands in a
 * slot: an element inside the host (`[data-obj-slot]`, with `data-object="s01"` and `data-state`) whose box is the
 * object's frame; the canvas draws every slot into the rectangle that box covers, with the shared engine
 * (scene/stage.ts `objects`). The shelf (8.4) will hold six slots in one canvas; a service page's hero holds one.
 *
 * A slot is one of the object's three states, or live:
 *   unresolved  the complete object seen through the dot lattice (the shelf's closed compartment, the menu panel)
 *   start       the signature's first frame
 *   complete    at rest
 *   live        it plays: out of the dot lattice behind the light's line (from nothing, or from its unresolved
 *               picture), then its signature once, then its calm loop on the site's tempo, its sphere's reflections
 *               following the pointer. A new play cuts the one playing (TASARIM.md 4.1 “Kesilebilir”).
 *               A canvas made with `signature: false` (the menu panel's window) resolves its live objects straight
 *               into their rest: the light's line, then the calm loop; nothing assembles in so small a frame.
 *               With `resolve: false` (a catalog sheet's small object) a live object is at rest when first seen,
 *               already in its calm loop. With `row` (the catalog's cover, TASARIM.md §9.1) its live objects are
 *               resolved together by one line of light crossing them all: each slot resolves where that line is,
 *               and only the row draws the line, over the rectangle around its slots.
 *   hidden      nothing drawn (the shelf's compartment while its drawer opens, until its object resolves)
 * Nothing is drawn unless something changes; nothing at all while the host is out of view. With reduced motion a
 * live slot is its complete state. The label (`[data-obj-label]` inside the slot) takes its step when the signature
 * reaches it (`is-stepped`).
 */
import { createStage, type ObjSlot, type SlotShow, type Stage } from '../scene/stage';
import { OBJECTS, TEMPO, type ObjectDef } from '../scene/objects';
import { BAND, FRONT_ANGLE } from '../scene/transitions';
import { createScope, type Scope } from '../core/scope';
import type { ObjFrame } from '../scene/marks';

export type SlotState = 'unresolved' | 'start' | 'complete' | 'live' | 'hidden';

/** s the light takes to cross the frame and resolve the object behind it */
export const RESOLVE = 0.8;
/** the unresolved look while it resolves (the whole picture through dots this big: share of a lattice cell) */
export const R0 = 0.3;
/** at rest, unresolved (the closed compartment, the menu panel): the object through larger dots than the platform */
export const R_OBJ = 0.38;
export const R_GROUND = 0.13;
/** s the light's line runs on over the first frames of the signature, fading, as the scenes' light does over their
 *  gathering (the parts start still, on the gathering curve: the line keeps the frame alive meanwhile) */
const TRAIL = 0.24;
/** the calm loop's first beat, after the signature's end (s) */
const FIRST_BEAT = 0.4;
/** the sphere's reflections: radians at most; share of the window that is “far”; how quickly they follow (s) */
const LIGHT = { x: 0.2, y: 0.13, reach: 0.45, ease: 0.2 };

interface Slot {
  el: HTMLElement;
  def: ObjectDef;
  state: SlotState;
  /** the stage window it shows: the object's frame, or its closer one (ObjectDef.tight) */
  win: { left: number; right: number; top: number; bottom: number };
  /** live: what plays and since when (ms, the frame clock) */
  phase: 'resolve' | 'sig' | 'rest';
  from: 'nothing' | 'dots';
  t0: number;
  label: HTMLElement | null;
  stepped: boolean;
  /** review: held at a time of its signature (and, at rest, of its calm loop) */
  held: number | null;
  heldBeat?: number;
  /** this play began with a resolve (its light runs on into the signature) */
  resolved: boolean;
  /** live, ready, and waiting to be seen before it plays */
  waiting: boolean;
  /** resolving as part of the row: the sweep (stage.ts `lead`) that keeps its edge where the row's line is, the
   *  share of the row's play at which it is wholly resolved, and at which the line crosses its middle */
  row: { l0: number; l1: number; done: number; mid: number } | null;
  /** a frame the page draws itself (`draw`: About's network, its modules moved by the visitor), and its version */
  custom: ObjFrame | null;
  customN: number;
}

export interface ObjectCanvas {
  readonly stage: Stage | null;
  /** (again) let a live slot play: out of the dot lattice first (from nothing, or from its unresolved picture) */
  play(el: HTMLElement, from?: 'nothing' | 'dots'): void;
  /** review: hold a slot at a time of its signature (null: let it go on); `beat`: at rest, s into its calm loop */
  hold(el: HTMLElement, t: number | null, beat?: number): void;
  /** a slot becomes another state (a closed compartment opens: unresolved → live, then play(el, 'dots')) */
  setState(el: HTMLElement, state: SlotState): void;
  /** where a slot is: its state, phase and time in it */
  status(el: HTMLElement): { state: SlotState; phase: string; t: number; stepped: boolean } | null;
  /** draw again now (after the host changed size) */
  refresh(): void;
  /** the slots move inside the host for this long (a drawer opening): measured every frame meanwhile, and once more
   *  after (out of view: when next drawn) */
  follow(ms: number): void;
  /** hold everything still and draw nothing (a sheet covered by the next one), or go on */
  pause(on: boolean): void;
  /** show this frame in the slot (the page moves its parts: scene/objects.ts `networkFrame`); null: its own again */
  draw(el: HTMLElement, frame: ObjFrame | null): void;
  destroy(): void;
}

export interface ObjectCanvasOptions {
  reduce: boolean;
  finePointer: boolean;
  /** false: a live object resolves straight into its rest, no signature */
  signature?: boolean;
  /** false: a live object is at rest when it is first seen (no resolve) */
  resolve?: boolean;
  /** the live objects resolve as one row, by one line crossing them in `dur` s; `onStart` gets, for each live slot
   *  in order, the ms after the start at which the line crosses its middle (for the labels) */
  row?: { dur: number; onStart?: (at: number[]) => void };
}

const frameAt = (def: ObjectDef, t: number, beat?: number): ObjFrame => def.at(t, beat);

export function createObjectCanvas(host: HTMLElement, pageScope: Scope, opt: ObjectCanvasOptions): ObjectCanvas | null {
  const signature = opt.signature !== false;
  // everything this canvas starts lives in a scope of its own, torn down with the page or when the canvas goes
  const scope = createScope();
  pageScope.add(() => scope.dispose());
  const els = Array.from(host.querySelectorAll<HTMLElement>('[data-obj-slot]'));
  const slots: Slot[] = els
    .map((el) => {
      const def = OBJECTS[el.dataset.object ?? ''];
      if (!def) return null;
      const state = (el.dataset.state as SlotState) || 'complete';
      const label = el.querySelector<HTMLElement>('[data-obj-label]');
      // (the page renders every label as it stands at rest, stepped, except on a start state: what shows without script)
      const f = el.dataset.frame;
      const box = f === 'whole' ? (def.whole ?? def.tight) : f === 'tight' ? def.tight : null;
      const win = box ? { left: box[0], right: box[1], top: box[2], bottom: box[3] } : { left: 0, right: 1054, top: def.frame.top, bottom: def.frame.bottom };
      return { el, def, state: opt.reduce && state === 'live' ? 'complete' : state, win, phase: 'rest', from: 'nothing', t0: 0, label, stepped: label ? label.classList.contains('is-stepped') : true, held: null, resolved: false, waiting: false, row: null, custom: null, customN: 0 } as Slot;
    })
    .filter((s): s is Slot => !!s);
  if (!slots.length) {
    scope.dispose();
    return null;
  }
  const stage = createStage(host, { line: true, band: BAND['line-dots'], angle: FRONT_ANGLE, lattice: () => ({ pitch: 5.5, stagger: 0.5, ox: 0, oy: 0 }) });
  if (!stage) {
    // no WebGL2: the stills show, each label as it stands at rest
    host.classList.add('objects-fallback');
    scope.dispose();
    return null;
  }
  host.classList.add('has-objects');
  scope.add(() => {
    stage.destroy();
    host.classList.remove('has-objects', 'objects-ready', 'objects-fallback');
  });

  const needs = [...new Set(slots.flatMap((s) => s.def.needs))];
  let loaded = false;
  let inView = false;
  let raf = 0;
  let last = '';
  let trimmed = '';
  const light = { x: 0, y: 0, tx: 0, ty: 0, last: 0 };

  /** a slot's rectangle in the canvas's own px (the canvas lies over the host, a whole number of device px) */
  const rects = () => {
    const cr = stage.canvas.getBoundingClientRect();
    const sx = stage.canvas.width / Math.max(1, cr.width);
    return slots.map((s) => {
      const r = s.el.getBoundingClientRect();
      return { x: Math.round((r.left - cr.left) * sx), y: Math.round((r.top - cr.top) * sx), w: Math.round(r.width * sx) };
    });
  };
  let boxes = rects();
  /** follow(): until when the slots are measured every frame, and whether a last measure is still owed */
  let followUntil = 0;
  let following = false;

  /* the row: one line for all its slots ------------------------------------------------------------------------- */
  let row: { t0: number; dur: number; L0: number; L1: number; rect: { x: number; y: number; w: number; h: number }; slots: Slot[] } | null = null;
  let paused = false;
  const N: [number, number] = [Math.cos(FRONT_ANGLE), Math.sin(FRONT_ANGLE)];
  const band = BAND['line-dots'];
  /** where each of the row's slots must have its edge for all of them to resolve along the one line */
  const rowGeom = () => {
    if (!row) return;
    const rs = row.slots
      .map((s) => {
        const b = boxes[slots.indexOf(s)];
        return { s, x: b.x, y: b.y, w: b.w, h: (s.win.bottom - s.win.top) * (b.w / (s.win.right - s.win.left)) };
      })
      .filter((r) => r.w >= 2);
    if (!rs.length) return;
    const x0 = Math.min(...rs.map((r) => r.x));
    const y0 = Math.min(...rs.map((r) => r.y));
    const x1 = Math.max(...rs.map((r) => r.x + r.w));
    const y1 = Math.max(...rs.map((r) => r.y + r.h));
    // a little room round the slots, so the line is whole over every object and dies away past the row
    const px = (x1 - x0) * 0.05;
    const py = (y1 - y0) * 0.1;
    const R = { x: Math.round(x0 - px), y: Math.round(y0 - py), w: Math.round(x1 - x0 + 2 * px), h: Math.round(y1 - y0 + 2 * py) };
    const extOf = (w: number, h: number) => Math.abs(N[0]) * w + Math.abs(N[1]) * h;
    const extR = extOf(R.w, R.h);
    const cx = R.x + R.w / 2;
    const cy = R.y + R.h / 2;
    row.rect = R;
    row.L0 = -0.01;
    row.L1 = 1 + (band * Math.max(...rs.map((r) => extOf(r.w, r.h)))) / extR + 0.01;
    rs.forEach((r) => {
      const ext = extOf(r.w, r.h);
      const o = (r.x + r.w / 2 - cx) * N[0] + (r.y + r.h / 2 - cy) * N[1];
      const at = (L: number) => ((L - 0.5) * extR - o) / ext + 0.5;
      const l0 = at(row!.L0);
      const l1 = at(row!.L1);
      r.s.row = { l0, l1, done: Math.min(1, (1 + band - l0) / (l1 - l0)), mid: Math.max(0, (0.5 - l0) / (l1 - l0)) };
    });
  };
  /** begin a row play of these (live) slots now; for each, the ms at which the line crosses its middle */
  const playRow = (list: Slot[], dur: number, now: number) => {
    list.forEach((s) => (s.row = { l0: 0, l1: 1, done: 1, mid: 0.5 }));
    row = { t0: now, dur, L0: 0, L1: 1, rect: { x: 0, y: 0, w: 0, h: 0 }, slots: list };
    rowGeom();
    return list.map((s) => (s.row ? s.row.mid * dur * 1000 : 0));
  };

  const setStep = (s: Slot, on: boolean, instant = false) => {
    if (s.stepped === on) return;
    s.stepped = on;
    const l = s.label;
    if (!l) return;
    // (a new play puts the label back at once: it never steps backwards on screen)
    if (instant) l.classList.add('is-instant');
    l.classList.toggle('is-stepped', on);
    if (instant) {
      void l.offsetWidth;
      l.classList.remove('is-instant');
    }
  };
  /** a live slot plays from the start: out of the dot lattice (from nothing, or from its unresolved picture) */
  const begin = (s: Slot, from: 'nothing' | 'dots', now: number) => {
    s.held = null;
    s.phase = 'resolve';
    s.resolved = false;
    s.waiting = false;
    s.from = from;
    s.t0 = now;
    setStep(s, false, true);
  };
  // a live object will resolve out of nothing: its label stands at its start from the first frame (the page renders
  // it at rest, for a visitor without script)
  slots.forEach((s) => {
    if (s.state === 'live') setStep(s, false, true);
  });
  // its pictures have not come (a slow network): the stills show meanwhile, labels at rest; the canvas takes over
  // if they come later
  const late = scope.timeout(() => {
    if (loaded) return;
    host.classList.add('objects-fallback');
    slots.forEach((s) => setStep(s, s.state !== 'start', true));
  }, 4000);
  /** live slots that are ready begin when they are first seen (a shelf far down the page plays when it arrives) */
  const startSeen = () => {
    if (!inView) return;
    const now = performance.now();
    const seen = slots.filter((s) => s.waiting);
    if (!seen.length) return;
    if (opt.row) {
      seen.forEach((s) => begin(s, 'nothing', now));
      const at = playRow(seen, opt.row.dur, now);
      opt.row.onStart?.(at);
      return;
    }
    seen.forEach((s) => {
      if (opt.resolve === false) {
        // at rest from the first frame: its calm loop's first beat a moment later
        s.waiting = false;
        s.phase = 'rest';
        s.t0 = now;
      } else begin(s, 'nothing', now);
    });
  };

  /** what a slot shows now, whether it is still moving, and (at rest between beats) in how many ms it moves again */
  const showOf = (s: Slot, now: number): { show: SlotShow; key: string; moving: boolean; wait?: number } => {
    const d = s.def;
    const id = d.id;
    if (s.custom) return { show: { kind: 'frame', frame: s.custom }, key: `${id}:x${s.customN}`, moving: false };
    if (s.held !== null) {
      setStep(s, s.held >= d.step);
      return { show: { kind: 'frame', frame: frameAt(d, s.held, s.heldBeat) }, key: `${id}@${s.held.toFixed(4)}~${s.heldBeat ?? ''}`, moving: false };
    }
    if (s.state === 'unresolved') {
      // the object through its dots over the platform through smaller ones: its own silhouette leads
      const f = frameAt(d, d.sig);
      return {
        show: { kind: 'dots', a: { key: id + ':alone', frame: { marks: f.marks, bases: f.bases, bare: true } }, b: null, p: 0, r0: R_OBJ, line: false, under: { key: id + ':ground', frame: { marks: [], bases: f.bases } }, rUnder: R_GROUND },
        key: id + ':u',
        moving: false,
      };
    }
    if (s.state === 'start') return { show: { kind: 'frame', frame: frameAt(d, 0) }, key: id + ':s', moving: false };
    if (s.state === 'complete') return { show: { kind: 'frame', frame: frameAt(d, d.sig) }, key: id + ':c', moving: false };
    // live
    const t = (now - s.t0) / 1000;
    if (s.phase === 'resolve' && s.row && row) {
      const P = Math.max(0, Math.min(1, (now - row.t0) / (row.dur * 1000)));
      if (P < s.row.done) {
        const a = s.from === 'dots' ? { key: id + ':complete', frame: frameAt(d, d.sig) } : null;
        const b = signature ? { key: id + ':start', frame: frameAt(d, 0) } : { key: id + ':complete', frame: frameAt(d, d.sig) };
        return { show: { kind: 'dots', a, b, p: P, r0: s.from === 'dots' ? R0 : 0, line: false, rim: 1, lead: [s.row.l0, s.row.l1] }, key: `${id}:R${P.toFixed(4)}`, moving: true };
      }
      // its part of the light is over (the row's line goes on): on to the signature, or to rest
      s.phase = signature ? 'sig' : 'rest';
      s.resolved = false;
      s.t0 = row.t0 + s.row.done * row.dur * 1000;
      s.row = null;
    }
    if (s.phase === 'resolve') {
      if (t < RESOLVE) {
        const a = s.from === 'dots' ? { key: id + ':complete', frame: frameAt(d, d.sig) } : null;
        const p = t / RESOLVE;
        // (the line fades in at the start; at the end it runs on, into the signature: TRAIL)
        const live = p < 0.06 ? p / 0.06 : 1;
        const b = signature ? { key: id + ':start', frame: frameAt(d, 0) } : { key: id + ':complete', frame: frameAt(d, d.sig) };
        return { show: { kind: 'dots', a, b, p, r0: s.from === 'dots' ? R0 : 0, line: true, lead: d.sweep, live: live * live * (3 - 2 * live) }, key: `${id}:r${t.toFixed(4)}`, moving: true };
      }
      s.phase = signature ? 'sig' : 'rest';
      s.resolved = true;
      s.t0 += RESOLVE * 1000;
    }
    const ts = (now - s.t0) / 1000;
    if (s.phase === 'sig') {
      setStep(s, ts >= d.step);
      if (ts < d.sig) {
        // the light's line on its way out, at the speed it crossed the object, fading (only after a resolve)
        let trail: { lead: number; live: number } | undefined;
        if (s.resolved && ts < TRAIL) {
          const u = ts / TRAIL;
          trail = { lead: d.sweep[1] + ((d.sweep[1] - d.sweep[0]) / RESOLVE) * ts, live: 1 - u * u * (3 - 2 * u) };
        }
        return { show: { kind: 'frame', frame: frameAt(d, ts), trail }, key: `${id}:g${ts.toFixed(4)}`, moving: true };
      }
      s.phase = 'rest';
      s.resolved = false;
      s.t0 += d.sig * 1000;
    }
    // (no signature: the light's line runs on over the first frames of the rest, as it does over a signature's)
    if (s.resolved) {
      const tr = (now - s.t0) / 1000;
      if (tr < TRAIL) {
        const u = tr / TRAIL;
        const trail = { lead: d.sweep[1] + ((d.sweep[1] - d.sweep[0]) / RESOLVE) * tr, live: 1 - u * u * (3 - 2 * u) };
        return { show: { kind: 'frame', frame: frameAt(d, d.sig), trail }, key: `${id}:t${tr.toFixed(4)}`, moving: true };
      }
      s.resolved = false;
    }
    // (a live object not seen yet keeps its label at the start it will play from)
    if (!s.waiting) setStep(s, true);
    const beat = (now - s.t0) / 1000 - FIRST_BEAT;
    const beating = beat >= 0 && d.beating(beat);
    if (beating) return { show: { kind: 'frame', frame: frameAt(d, d.sig, beat) }, key: `${id}:b${beat.toFixed(4)}`, moving: true };
    // between beats nothing changes: one key for the whole rest, no frame drawn, and none asked for until the next.
    // (A loop whose beats leave its parts elsewhere stands where its last beat left them: S—04's notches)
    const pose = beat >= 0 && d.rest ? d.rest(beat) : 0;
    const wait = beat < 0 ? -beat * 1000 : (TEMPO - (beat % TEMPO)) * 1000;
    return { show: { kind: 'frame', frame: pose ? frameAt(d, d.sig, beat) : frameAt(d, d.sig) }, key: `${id}:rest${pose}`, moving: false, wait: Math.max(16, wait - 8) };
  };

  /** the next frame, if anything moves (a slot that rests between beats still asks for frames: cheap, nothing drawn) */
  const tick = (now: number) => {
    raf = 0;
    if (!inView || !loaded || paused) return;
    // the pointer's light, eased (the frame's own clock, never a long step)
    const dt = light.last ? Math.max(0, Math.min(0.1, (now - light.last) / 1000)) : 1 / 60;
    light.last = now;
    const kk = 1 - Math.exp(-dt / LIGHT.ease);
    light.x += (light.tx - light.x) * kk;
    light.y += (light.ty - light.y) * kk;
    const settled = Math.abs(light.tx - light.x) < 2e-4 && Math.abs(light.ty - light.y) < 2e-4;
    if (settled) {
      light.x = light.tx;
      light.y = light.ty;
    }
    stage.light(light.x, light.y);
    let moving = !settled;
    // the slots move with the host's layout (a drawer opening): where they are in this very frame
    if (following) {
      boxes = rects();
      rowGeom();
      if (now < followUntil) moving = true;
      else following = false;
    }
    let wait = Infinity;
    const list: ObjSlot[] = [];
    const keys: string[] = [`l${light.x.toFixed(4)},${light.y.toFixed(4)}`];
    slots.forEach((s, i) => {
      const b = boxes[i];
      // (a slot that is not laid out, display: none, is not drawn: the menu's window shows one of its six; nor is a
      // hidden one)
      if (b.w < 2 || s.state === 'hidden') return;
      const o = showOf(s, now);
      moving ||= o.moving;
      if (o.wait !== undefined) wait = Math.min(wait, o.wait);
      keys.push(o.key, `${b.x},${b.y},${b.w}`);
      list.push({ x: b.x, y: b.y, w: b.w, top: s.win.top, bottom: s.win.bottom, left: s.win.left, right: s.win.right, show: o.show });
    });
    // the row's one line, over the rectangle around its slots (it fades in, and dies away past the last one)
    if (row) {
      const P = (now - row.t0) / (row.dur * 1000);
      if (P >= 1) {
        // over (a slot that was not laid out meanwhile goes straight to where the others are)
        const r = row;
        slots.forEach((s) => {
          if (!s.row) return;
          s.phase = signature ? 'sig' : 'rest';
          s.t0 = r.t0 + s.row.done * r.dur * 1000;
          s.row = null;
        });
        row = null;
      } else {
        const q = Math.max(0, Math.min(1, P));
        const f = q < 0.06 ? q / 0.06 : q > 0.94 ? (1 - q) / 0.06 : 1;
        const R = row.rect;
        list.push({ x: R.x, y: R.y, w: R.w, top: 0, bottom: R.h, left: 0, right: R.w, show: { kind: 'dots', a: null, b: null, p: q, r0: 0, line: true, rim: 0, lead: [row.L0, row.L1], live: f * f * (3 - 2 * f) } });
        keys.push(`row${q.toFixed(4)}`);
        moving = true;
      }
    }
    const key = keys.join('|');
    if (key !== last && stage.objects(list, key)) last = key;
    // once no slot resolves or trails, the targets those needed go (an unresolved slot keeps its picture's)
    const busy = slots.some((s) => s.state === 'live' && (s.phase === 'resolve' || s.resolved));
    if (!busy && trimmed !== key) {
      trimmed = key;
      const keepIds = slots.filter((s) => s.state === 'unresolved').map((s) => s.def.id + ':complete@');
      stage.objectsTrim((k) => keepIds.some((p) => k.startsWith(p)));
    }
    if (moving) raf = scope.frame(tick);
    else if (wait < Infinity) {
      window.clearTimeout(sleep);
      sleep = scope.timeout(wake, wait);
    }
  };
  let sleep = 0;
  const wake = () => {
    if (!raf && inView && loaded && !paused) {
      window.clearTimeout(sleep);
      raf = scope.frame(tick);
    }
  };

  // load what the slots need, at the size the largest one draws it
  const scale = () => Math.max(...boxes.map((b, i) => b.w / (slots[i].win.right - slots[i].win.left)));
  stage
    .objectsLoad(needs, scale())
    .then(() => {
      // (the objects' own programs may still be linking: wait for them a frame at a time)
      const ready = () => {
        if (!scope.alive) return;
        if (!stage.objectsReady(needs)) {
          scope.frame(ready);
          return;
        }
        loaded = true;
        window.clearTimeout(late);
        host.classList.remove('objects-fallback');
        host.classList.add('objects-ready');
        slots.forEach((s) => {
          if (s.state === 'live') {
            // until it is seen it stands complete (what the still showed); then it plays from the start
            s.waiting = true;
            s.phase = 'rest';
            s.t0 = performance.now() - 1e6;
          }
        });
        startSeen();
        last = '';
        wake();
      };
      ready();
    })
    .catch(() => {});

  const io = scope.observe(
    new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      if (inView) {
        if (loaded) startSeen();
        last = '';
        wake();
      }
    }),
  );
  io.observe(host);
  const ro = scope.observe(
    new ResizeObserver(() => {
      stage.resize();
      boxes = rects();
      rowGeom();
      last = '';
      wake();
    }),
  );
  ro.observe(host);

  if (opt.finePointer && !opt.reduce) {
    scope.on(
      window,
      'pointermove',
      (e: PointerEvent) => {
        // aimed from the first live slot's middle (the sphere stands near it); the reflections go the pointer's way
        const s = slots.find((x) => x.state === 'live') ?? slots[0];
        const r = s.el.getBoundingClientRect();
        if (r.width < 2) return;
        const far = (v: number, span: number) => Math.max(-1, Math.min(1, v / (span * LIGHT.reach)));
        light.tx = -far(e.clientX - (r.left + r.width / 2), window.innerWidth) * LIGHT.x;
        light.ty = -far(e.clientY - (r.top + r.height * 0.35), window.innerHeight) * LIGHT.y;
        wake();
      },
      { passive: true },
    );
  }

  const find = (el: HTMLElement) => slots.find((s) => s.el === el || s.el.contains(el));
  return {
    stage,
    play(el, from = 'nothing') {
      const s = find(el);
      if (!s || s.state !== 'live') return;
      begin(s, from, performance.now());
      last = '';
      wake();
    },
    hold(el, t, beat) {
      const s = find(el);
      if (!s) return;
      s.held = t;
      s.heldBeat = beat;
      if (t === null) {
        s.phase = 'rest';
        s.resolved = false;
        s.t0 = performance.now() - FIRST_BEAT * 1000;
      }
      last = '';
      wake();
    },
    setState(el, state) {
      const s = find(el);
      if (!s) return;
      s.state = opt.reduce && state === 'live' ? 'complete' : state;
      s.el.dataset.state = s.state;
      s.held = null;
      setStep(s, s.state !== 'start');
      last = '';
      wake();
    },
    status(el) {
      const s = find(el);
      if (!s) return null;
      return { state: s.state, phase: s.held !== null ? 'held' : s.phase, t: (performance.now() - s.t0) / 1000, stepped: s.stepped };
    },
    refresh() {
      stage.resize();
      boxes = rects();
      rowGeom();
      last = '';
      wake();
    },
    follow(ms) {
      followUntil = Math.max(followUntil, performance.now() + ms);
      following = true;
      wake();
    },
    draw(el, frame) {
      const s = find(el);
      if (!s) return;
      s.custom = frame;
      s.customN++;
      last = '';
      wake();
    },
    pause(on) {
      if (paused === on) return;
      paused = on;
      if (!on) {
        last = '';
        wake();
      }
    },
    destroy() {
      // (a canvas that goes before its page does: everything it started, and its WebGL context)
      scope.dispose();
    },
  };
}

export { TEMPO };
