/**
 * How We Work, the formats (components/hww/HwwFormats.astro, TASARIM.md §11.5). Choosing a situation (click, tap,
 * arrow keys among them, and on wide screens the scroll) brightens it, softens the others, and rewrites the plate:
 * its lines are written again one after another and the bar runs out from zero to its week. A visitor's choice never
 * waits. Reduced motion: shown at once.
 * Following the scroll (wide screens; core/follow-scroll.ts): see below. Phones and tablets, where the chosen plate
 * opens under its button and moves what follows, do not follow it.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import { followScroll, screenTop, type Follow } from '../core/follow-scroll';
import type { Scope } from '../core/scope';

const WIDE = '(min-width: 1080px)';
/** s: a change the scroll makes has landed once the plate's lines are written (a queued one starts then) */
const LAND = 0.62;

export function initHwwFormats(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-hwf]');
  if (!root) return;
  const chooser = root.querySelector<HTMLElement>('[data-hwf-chooser]');
  const cases = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-hwf-case]'));
  const plates = Array.from(root.querySelectorAll<HTMLElement>('[data-hwf-plate]'));
  const motion = !app.reduce;

  let on = 0;
  let tl: gsap.core.Timeline | null = null;
  let landed = 0;
  let follow: Follow | null = null;
  /** `by`: the visitor, the scroll, or the scroll out of sight (`put`: at once) */
  const choose = (i: number, by: 'visitor' | 'scroll' | 'put' = 'visitor') => {
    if (by === 'visitor') follow?.drop();
    if (i === on) return;
    on = i;
    cases.forEach((c, k) => {
      c.classList.toggle('is-on', k === i);
      c.setAttribute('aria-expanded', String(k === i));
    });
    plates.forEach((p, k) => p.classList.toggle('is-on', k === i));
    tl?.kill();
    tl = null;
    if (!motion || by === 'put') return;
    landed = performance.now() + LAND * 1000;
    const p = plates[i];
    const lines = Array.from(p.querySelectorAll<HTMLElement>('[data-hwf-line]'));
    const bar = p.querySelector<HTMLElement>('[data-hwf-bar]');
    scope.gsap(() => {
      tl = gsap.timeline({ onComplete: () => (tl = null) });
      tl.fromTo(lines, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42, ease: 'power2.out', stagger: 0.06, clearProps: 'clipPath' }, 0);
      if (bar) tl.fromTo(bar, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.out', clearProps: 'clipPath' }, 0.2);
    });
  };

  cases.forEach((c, i) => {
    scope.on(c, 'click', () => choose(i));
    scope.on(c, 'keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      const n = cases.length;
      const to = k === 'ArrowDown' ? (i + 1) % n : k === 'ArrowUp' ? (i + n - 1) % n : -1;
      if (to < 0) return;
      e.preventDefault();
      cases[to].focus();
      choose(to);
    });
  });
  scope.add(() => tl?.kill());

  /* --- following the scroll (wide screens) ------------------------------------------------------------------ */
  // What changes is the plate, at the top of the chooser (all three in one place, as tall as the tallest), beside the
  // situations; the third, the longest, ends the column. The stretch of scroll in which the whole plate is in sight
  // (its bottom at the screen's bottom up to its top at the header and the section index) is shared in three equal
  // parts, one per situation: each is read whole for the same scroll, the first as the plate comes fully in, the last
  // until it starts to leave, and the third situation is in sight under the plate when it is chosen. (A screen too
  // short for that keeps the changes at least 120 px apart.)
  if (!chooser) return;
  const n = cases.length;
  follow = followScroll(scope, {
    el: chooser,
    count: n,
    place: () => {
      const c = chooser.getBoundingClientRect();
      const vh = window.innerHeight;
      const top = screenTop();
      const hp = Math.max(...plates.map((p) => p.offsetHeight));
      const span = Math.max(120, (vh - top - hp) / n);
      return { u: (vh - hp - c.top) / span - 0.5, seen: c.bottom > top && c.top < vh };
    },
    current: () => on,
    landed: () => landed,
    ready: () => true,
    motion,
    play: (i) => choose(i, 'scroll'),
    put: (i) => choose(i, 'put'),
    active: () => window.matchMedia(WIDE).matches,
  });

  if (debug()) {
    (window as unknown as { __hwf: unknown }).__hwf = {
      sel: () => on,
      goal: () => follow?.goal() ?? on,
      along: () => follow?.along() ?? 0,
      queue: () => follow?.queue() ?? [],
      playing: () => !!tl,
    };
    scope.add(() => delete (window as unknown as { __hwf?: unknown }).__hwf);
  }
}
