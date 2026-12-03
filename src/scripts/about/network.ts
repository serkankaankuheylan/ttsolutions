/**
 * About's network (TASARIM.md §12.5, “kenetlenme”): the platform's canvas (objects/canvas.ts) shows the frame this
 * script builds (scene/objects.ts `networkFrame`): each module's way from its place on the edge (0) to the core (1).
 * Choosing a specialism (pointing at it with a fine pointer, focusing it, tapping it) sends its module to the core
 * and opens its description; the module chosen before goes back at the same moment (a new choice never waits for the
 * one playing). Leaving the list, or losing focus, lets the module go back (to where the scroll stands). The way
 * takes 0.72 s, on the family's gathering curve (applied in `networkFrame`); with reduced motion it is taken at once.
 * Following the scroll (wide screens and tablets; core/follow-scroll.ts): see below. Phones, where the chosen
 * description opens under its name and moves the list, do not follow it.
 */
import { app, debug } from '../core/app';
import { followScroll, pointerMoved, screenTop, WAVER, type Follow } from '../core/follow-scroll';
import type { Scope } from '../core/scope';
import { createObjectCanvas } from '../objects/canvas';
import { networkFrame } from '../scene/objects';

const WAY = 0.72;
/** s: the way when the scroll makes the step (the steps lie close together; the next starts as this one locks) */
const WAY_SCROLL = 0.52;
/** where the scroll is followed: wide screens and tablets (phones open the description under its name) */
const STEPPED = '(min-width: 760px)';
/** side by side (wider): the list beside the platform; narrower, the platform above the list */
const SIDE = '(min-width: 1080px)';
/** what every step needs in sight, as parts of the stage's height (measured on the drawn platform): from the core's
 *  top (every module docks to it) to the front module */
const REGION = [0.19, 0.78] as const;

export function initNetwork(main: HTMLElement, scope: Scope) {
  const sec = main.querySelector<HTMLElement>('[data-ab-net]');
  const host = sec?.querySelector<HTMLElement>('[data-net-stage]');
  const list = sec?.querySelector<HTMLElement>('[data-net-list]');
  if (!sec || !host || !list) return;
  const items = Array.from(list.querySelectorAll<HTMLElement>('[data-net-item]'));
  const btns = items.map((it) => it.querySelector<HTMLButtonElement>('[data-net-btn]')!);
  const slot = host.querySelector<HTMLElement>('[data-obj-slot]');
  const canvas = createObjectCanvas(host, scope, { reduce: app.reduce, finePointer: app.finePointer });
  const p = items.map(() => 0);
  // (where the pointer can point, pointing chooses and a click adds nothing)
  const hover = matchMedia('(hover: hover)');
  let on = -1;
  let raf = 0;
  let landed = 0;
  let way = WAY;
  let follow: Follow | null = null;
  let last = 0;
  const step = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    let moving = false;
    p.forEach((v, i) => {
      const goal = i === on ? 1 : 0;
      if (v === goal) return;
      const next = app.reduce ? goal : v + Math.sign(goal - v) * (dt / way);
      p[i] = goal > v ? Math.min(goal, next) : Math.max(goal, next);
      if (p[i] !== goal) moving = true;
    });
    if (canvas && slot) canvas.draw(slot, networkFrame(p));
    if (moving) raf = scope.frame(step);
    else last = 0;
  };
  const go = () => {
    if (!raf) raf = scope.frame(step);
  };
  /** `by`: the visitor, the scroll, or the scroll out of sight (`put`: every module where it ends, at once) */
  const choose = (k: number, by: 'visitor' | 'scroll' | 'put' = 'visitor') => {
    if (by === 'visitor') follow?.drop();
    if (on === k) return;
    on = k;
    items.forEach((it, i) => {
      it.classList.toggle('is-on', i === k);
      btns[i].setAttribute('aria-expanded', i === k ? 'true' : 'false');
    });
    if (by === 'put') {
      p.forEach((_, i) => (p[i] = i === k ? 1 : 0));
      if (canvas && slot) canvas.draw(slot, networkFrame(p));
      return;
    }
    way = by === 'scroll' ? WAY_SCROLL : WAY;
    // (landed: the module locks, its edges lit, at nine tenths of its way)
    landed = performance.now() + (app.reduce ? 0 : way * 900);
    go();
  };
  /** let go: back to where the scroll stands (none docked where it is not followed) */
  const rest = () => (follow && window.matchMedia(STEPPED).matches ? follow.goal() - 1 : -1);
  // a pointer at rest is no choice when the page scrolls a specialism under it (core/follow-scroll.ts)
  const moved = pointerMoved(scope);
  scope.frame(() => list.classList.add('is-ready'));
  btns.forEach((b, i) => {
    scope.on(b, 'pointerenter', (e: Event) => {
      const pe = e as PointerEvent;
      if (pe.pointerType === 'mouse' && moved(pe)) choose(i);
    });
    // (one the page brought under a still pointer is chosen once the pointer moves on it)
    scope.on(b, 'pointermove', (e: Event) => {
      const pe = e as PointerEvent;
      if (pe.pointerType === 'mouse' && on !== i && moved(pe)) choose(i);
    });
    // (keyboard focus chooses; the focus a tap or a click gives is the click's to answer)
    scope.on(b, 'focus', () => {
      if (b.matches(':focus-visible')) choose(i);
    });
    // a tap: this one, or (tapped again) let it go
    scope.on(b, 'click', (e: Event) => {
      if (hover.matches) return;
      choose(on === i && (e as MouseEvent).detail > 0 ? rest() : i);
    });
  });
  scope.on(list, 'pointerleave', (e: Event) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === 'mouse' && moved(pe)) choose(rest());
  });
  scope.on(list, 'focusout', (e: Event) => {
    if (!list.contains((e as FocusEvent).relatedTarget as Node)) choose(rest());
  });

  /* --- following the scroll (wide screens and tablets) ------------------------------------------------------- */
  // What every step needs in sight is the platform from the core's top (every module docks to it) to the front module
  // (`REGION`, parts of the stage's height). The owner's mark: the first specialism docks as the third has come fully
  // into sight (its bottom at the screen's bottom), the platform being whole in sight by then (side by side; with the
  // platform above the list, the mark is the platform coming whole into sight). The others follow one spacing apart,
  // in order, the spacing chosen so the fifth still docks, and stays as long as the others, before the core's top
  // reaches the header. The upper modules (the first two) come first, the lower ones and the front one last, as the
  // platform rises. A step the scroll makes takes a shorter way (`WAY_SCROLL`) and lands as its module locks. States:
  // 0 none docked (above the mark), k the k-th specialism. (A screen too short keeps the steps at least 110 px apart.)
  const third = items[2];
  if (!third) return;
  follow = followScroll(scope, {
    el: host,
    count: items.length + 1,
    place: () => {
      const t3 = third.getBoundingClientRect();
      const st = host.getBoundingClientRect();
      const vh = window.innerHeight;
      const top = screenTop();
      const coreTop = st.top + st.height * REGION[0];
      // scroll still to go to the mark (negative: past it) and to the core's top 28 px under the header (a frame's
      // scroll and the waver to spare)
      const toRegion = st.top + st.height * REGION[1] - vh;
      const toMark = window.matchMedia(SIDE).matches ? Math.max(t3.bottom - vh, toRegion) : toRegion;
      const room = coreTop - top - 28 - toMark;
      // (four spacings to the fifth and half of one after it: the fifth stays whole in sight as long as the others)
      const gap = Math.max(110, room / (items.length - 0.5));
      return { u: 0.5 + WAVER - toMark / gap, seen: st.bottom > top && st.top < vh };
    },
    current: () => on + 1,
    landed: () => landed,
    ready: () => true,
    motion: !app.reduce,
    play: (s) => choose(s - 1, 'scroll'),
    put: (s) => choose(s - 1, 'put'),
    active: () => window.matchMedia(STEPPED).matches,
  });

  if (debug()) {
    (window as unknown as { __net: unknown }).__net = {
      sel: () => on + 1,
      goal: () => follow?.goal() ?? on + 1,
      along: () => follow?.along() ?? 0,
      queue: () => follow?.queue() ?? [],
      dock: () => p.slice(),
    };
    scope.add(() => delete (window as unknown as { __net?: unknown }).__net);
  }
}
