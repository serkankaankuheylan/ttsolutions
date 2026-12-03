/**
 * A choice that follows the scroll (TASARIM.md §0, “… kaydırmayla da seçer”; Who We Help, How We Work's formats,
 * About's network). As the page scrolls, the choice steps through the section's options one at a time and in order
 * (and back up), each change played exactly as the visitor's own choice plays. Nothing holds or moves the page.
 *
 * The section says where the scroll stands (`place`: `u` in options, a change half-way between two whole numbers, laid
 * out for what that section's visitor has to see at each change; and whether any of it is in sight). This turns it
 * into changes:
 *  - a scroll that wavers on a change does not turn it back and forth (`WAVER`, of the spacing);
 *  - a scroll faster than the changes never skips one: they follow each other, each as soon as the one before has
 *    landed (`landed`: the section says when);
 *  - the visitor's own choice holds until the scroll passes the next change (`drop` when they choose), and the choice
 *    never moves against the scroll: one ahead of it waits there for the scroll;
 *  - out of sight, before the section is ready, right after a jump (an anchor, End) and with reduced motion, the choice
 *    simply stands where the scroll says (`put`).
 * The place is read once a frame while the page scrolls, and only while the section is within a screen of sight.
 * `pointerMoved` answers the other half: a pointer at rest is no choice when the page scrolls something under it.
 */
import { pageQuery } from './dom';
import type { Scope } from './scope';

/** of the spacing between two changes: how far past a change the scroll must go before it is made */
export const WAVER = 0.08;

export interface FollowOptions {
  /** the section: the scroll is read while it is within a screen of sight */
  el: Element;
  count: number;
  place(): { u: number; seen: boolean };
  /** the option chosen now */
  current(): number;
  /** performance.now() when the change playing now has landed */
  landed(): number;
  /** the section can play a change (before it, changes are made at once, unseen) */
  ready(): boolean;
  motion: boolean;
  /** a change as the visitor's own plays (the section marks it as the scroll's) */
  play(to: number): void;
  /** stand at `to` at once */
  put(to: number): void;
  /** false where the section does not follow the scroll (a layout where a change would move the page's content) */
  active?(): boolean;
}

export interface Follow {
  /** the option the scroll stands at */
  goal(): number;
  /** the changes the scroll has passed and the choice has still to make, in order */
  queue(): number[];
  /** the visitor chose: what the scroll had queued is dropped */
  drop(): void;
  /** read again now, a change it finds made at once (after a resize or a change of layout) */
  reread(): void;
  /** where the scroll stands, in options */
  along(): number;
}

/** how far the header (and a page's section index under it) reaches down the screen, px */
export function screenTop() {
  const vh = window.innerHeight;
  let top = 0;
  for (const sel of ['[data-header]', '[data-section-index]']) {
    const el = pageQuery<HTMLElement>(sel);
    if (!el || el.hidden) continue;
    const b = el.getBoundingClientRect();
    if (b.height > 0 && b.bottom > 0) top = Math.max(top, b.bottom);
  }
  return Math.min(vh * 0.25, top);
}

export function followScroll(scope: Scope, o: FollowOptions): Follow {
  const n = o.count;
  let goal = o.current();
  let queue: { to: number; dir: number }[] = [];
  let seen = false; // some of the section was in sight at the last reading
  let watched = false; // …and at this one too (a change made as it comes into sight, or after a jump, is not seen)
  let wake = 0;

  const put = (to: number) => {
    if (to !== o.current()) scope.gsap(() => o.put(to));
  };

  /** the next change the scroll has passed, as soon as the one playing has landed */
  const follow = () => {
    window.clearTimeout(wake);
    wake = 0;
    const sel = o.current();
    // what the choice has reached already (or passed: the visitor went ahead of the scroll) is dropped
    while (queue.length && (queue[0].to - sel) * queue[0].dir <= 0) queue.shift();
    if (!queue.length) return;
    if (!watched || !o.ready() || !o.motion) {
      const to = queue[queue.length - 1].to;
      queue = [];
      put(to);
      return;
    }
    const left = o.landed() - performance.now();
    if (left > 4) {
      wake = scope.timeout(follow, left);
      return;
    }
    const { to } = queue.shift()!;
    scope.gsap(() => o.play(to));
    if (queue.length) wake = scope.timeout(follow, Math.max(0, o.landed() - performance.now()));
  };

  const read = () => {
    if (o.active && !o.active()) {
      queue = [];
      seen = false;
      return;
    }
    const p = o.place();
    watched = p.seen && seen;
    seen = p.seen;
    let g = goal;
    while (g < n - 1 && p.u >= g + 0.5 + WAVER) g++;
    while (g > 0 && p.u <= g - 0.5 - WAVER) g--;
    if (g !== goal) {
      const dir = Math.sign(g - goal);
      if (queue.length && queue[0].dir !== dir) queue = [];
      for (let k = goal + dir; k !== g + dir; k += dir) queue.push({ to: k, dir });
      goal = g;
    }
    if (queue.length) follow();
  };

  // once a frame while the page scrolls, while the section is within a screen of sight; once more as it comes within
  // reach or leaves it (a long jump can carry it from one side to the other between two readings)
  let near = false;
  let ticking = false;
  scope.on(window, 'scroll', () => {
    if (!near || ticking) return;
    ticking = true;
    scope.frame(() => {
      ticking = false;
      read();
    });
  }, { passive: true });
  const reach = scope.observe(new IntersectionObserver(scope.guard((entries: IntersectionObserverEntry[]) => {
    near = entries.some((e) => e.isIntersecting);
    read();
  }), { rootMargin: '100% 0px 100% 0px' }));
  reach.observe(o.el);

  return {
    goal: () => goal,
    queue: () => queue.map((q) => q.to),
    drop: () => {
      queue = [];
    },
    reread: () => {
      seen = false;
      scope.gsap(read);
    },
    along: () => o.place().u,
  };
}

/**
 * A pointer at rest is no choice when the page scrolls something under it: the browser re-targets a still pointer
 * after a scroll (enter and leave events at the same place), and that would turn a choice against the one the scroll
 * is making. `moved(e)` says whether the pointer itself has moved: its place is compared with its last move (before
 * any move, a scroll in the last 0.3 s means it was the page that moved). Listeners on the element run before the
 * window's, so the last move is still the one before this event.
 */
export function pointerMoved(scope: Scope) {
  let px = NaN;
  let py = NaN;
  let scrolledAt = -Infinity;
  scope.on(window, 'pointermove', (e) => {
    px = e.clientX;
    py = e.clientY;
  }, { passive: true });
  scope.on(window, 'scroll', () => {
    scrolledAt = performance.now();
  }, { passive: true });
  return (e: PointerEvent) => (Number.isNaN(px) ? performance.now() - scrolledAt > 300 : e.clientX !== px || e.clientY !== py);
}
