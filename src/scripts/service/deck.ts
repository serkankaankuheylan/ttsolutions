/**
 * What You Get: the deck of glass documents (TASARIM.md §10.1, “Dağıtma”). Wide screens: the pages stand as a deck
 * fanned a little, the front one whole. As the section comes into view the deck is dealt out like on a table: from
 * one stack the pages slide to their places, back to front, on the approved gathering curve (smootherstep of time to
 * the 0.75), and the front page's lines are written. Turning: arrow keys on the deck, a click (on the front page: the
 * next; on a page behind: that one), a drag sideways, or the buttons; every page moves to its new place on the same
 * curve, the new front page's lines are written. A new turn cuts the one playing: the pages go on from where they
 * are. Phones: the pages are a strip scrolled sideways (CSS); the add-ons a list that opens (closed at first).
 * Reduced motion: the deck as it ends, turns without motion.
 */
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';

const WIDE = '(min-width: 760px)';
const DEAL = 0.95; // s: the deal, the whole wave
const TURN = 0.52; // s: a turn
const WAVE = 0.07; // s between two pages setting off
const ROW = 85; // ms between two lines being written
const smoother = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** the approved gathering curve */
const gather = (x: number) => smoother(Math.pow(Math.min(1, Math.max(0, x)), 0.75));

interface Pose {
  x: number;
  y: number;
  r: number;
  s: number;
  o: number;
}
/** where a page stands, k places behind the front one: a little to the right and up, turned a little, smaller */
const FAN = 4; // pages seen behind the front one
const TILT = 3; // degrees each page behind is turned
const poseOf = (k: number): Pose => {
  const kk = Math.min(k, FAN);
  // held at their lower left corners: each one behind turned a little to the left, so its upper right corner shows
  return { x: kk * 26, y: -kk * 4, r: -kk * TILT, s: 1 - kk * 0.026, o: k > FAN ? 0 : 1 - kk * 0.1 };
};
const mix = (a: Pose, b: Pose, u: number): Pose => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, r: a.r + (b.r - a.r) * u, s: a.s + (b.s - a.s) * u, o: a.o + (b.o - a.o) * u });
const css = (p: Pose) => `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.r.toFixed(3)}deg) scale(${p.s.toFixed(4)})`;

export function initDeck(main: HTMLElement, scope: Scope) {
  const sec = main.querySelector<HTMLElement>('[data-svc-deck]');
  if (!sec) return;
  const box = sec.querySelector<HTMLElement>('[data-deck-pages]');
  const pages = Array.from(sec.querySelectorAll<HTMLElement>('[data-deck-page]'));
  const ctl = sec.querySelector<HTMLElement>('[data-deck-ctl]');
  const count = sec.querySelector<HTMLElement>('[data-deck-count]');
  const addons = sec.querySelector<HTMLDetailsElement>('[data-addons]');
  if (!box || !pages.length) return;
  const n = pages.length;
  const pad = (i: number) => String(i + 1).padStart(2, '0');

  const mq = window.matchMedia(WIDE);
  // phones: the add-ons a list that opens, closed at first
  if (addons && !mq.matches) addons.open = false;
  // wide: an open list under a plain heading (as the footer's columns): the heading does not close it (site/DEVIR.md §15.4)
  const addonsHead = addons?.querySelector('summary');
  if (addonsHead)
    scope.on(addonsHead, 'click', (e) => {
      if (mq.matches) e.preventDefault();
    });
  if (!mq.matches) return;

  let front = 0;
  let poses: Pose[] = pages.map(() => poseOf(0));
  let from: Pose[] = poses.slice();
  let to: Pose[] = poses.slice();
  let t0 = 0;
  let dur = 0;
  let wave = 0;
  let raf = 0;
  let dealt = false;

  const order = (k: number) => (k - front + n) % n; // how many places behind the front a page stands
  const apply = () => {
    pages.forEach((p, i) => {
      p.style.transform = css(poses[i]);
      p.style.opacity = poses[i].o.toFixed(3);
    });
  };
  const layers = () => {
    pages.forEach((p, i) => {
      const k = order(i);
      p.style.zIndex = String(n - k);
      p.classList.toggle('is-front', k === 0);
      p.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
    });
    if (count) count.textContent = `${pad(front)} / ${pad(n - 1)}`;
  };
  const write = () => {
    const p = pages[front];
    const rows = p.querySelectorAll<HTMLElement>('[data-deck-row]');
    // its head, its name, then its lines one by one, then the foot that ends it
    p.querySelector<HTMLElement>('.deck-head')?.style.setProperty('--d', '0ms');
    p.querySelector<HTMLElement>('.deck-title')?.style.setProperty('--d', '70ms');
    rows.forEach((r, i) => r.style.setProperty('--d', `${150 + i * ROW}ms`));
    p.querySelector<HTMLElement>('.deck-foot')?.style.setProperty('--d', `${150 + rows.length * ROW}ms`);
    p.classList.add('is-writing');
    // the next frame: the lines go from hidden to written (a transition, so it needs a frame in between)
    scope.frame(() => scope.frame(() => p.classList.remove('is-writing')));
  };
  const fit = () => {
    // the deck's height: the tallest page, and room for the fan above it
    // the deck's height: the tallest page, and room above it for the corners that rise behind
    // every page as tall as the tallest (a deck of one size: none sticks out under the front one)
    pages.forEach((p) => (p.style.height = ''));
    const h = Math.ceil(Math.max(...pages.map((p) => p.offsetHeight)));
    const w = pages[0].offsetWidth;
    const rise = Math.ceil(w * Math.sin((FAN * TILT * Math.PI) / 180) + FAN * 4 + 6);
    box.style.setProperty('--deck-h', `${h + rise}px`);
    pages.forEach((p) => {
      p.style.height = `${h}px`;
      p.style.top = `${rise}px`;
    });
  };
  const tick = (now: number) => {
    raf = 0;
    const t = (now - t0) / 1000;
    let busy = false;
    pages.forEach((_, i) => {
      const k = order(i);
      // a deal sets the pages off back to front; a turn moves them all at once
      const delay = wave ? (n - 1 - k) * wave : 0;
      const u = gather((t - delay) / dur);
      if (u < 1) busy = true;
      poses[i] = mix(from[i], to[i], u);
    });
    apply();
    if (busy) raf = requestAnimationFrame(tick);
  };
  const go = (seconds: number, w: number) => {
    from = poses.slice();
    to = pages.map((_, i) => poseOf(order(i)));
    if (app.reduce || seconds === 0) {
      poses = to.slice();
      apply();
      return;
    }
    t0 = performance.now();
    dur = seconds;
    wave = w;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const turn = (to_: number) => {
    const next = ((to_ % n) + n) % n;
    if (next === front) return;
    front = next;
    layers();
    write();
    go(TURN, 0);
  };

  sec.classList.add('is-deck');
  box.tabIndex = 0;
  fit();
  layers();
  apply();
  if (ctl) ctl.hidden = false;
  scope.on(window, 'resize', () => fit());
  document.fonts?.ready.then(scope.guard(() => fit()));
  pages.forEach((p) => p.classList.add('is-writing'));

  // the deal, as it comes into view
  const io = scope.observe(
    new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || dealt) return;
        dealt = true;
        io.disconnect();
        pages.forEach((p, i) => i !== front && p.classList.remove('is-writing'));
        write();
        go(DEAL - (n - 1) * WAVE, WAVE);
      },
      { rootMargin: '0px 0px -12% 0px' },
    ),
  );
  io.observe(box);

  // input: keys, buttons, clicks, a drag
  scope.on(box, 'keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'ArrowRight' || k === 'ArrowDown') turn(front + 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp') turn(front - 1);
    else if (k === 'Home') turn(0);
    else if (k === 'End') turn(n - 1);
    else return;
    e.preventDefault();
  });
  sec.querySelector('[data-deck-prev]')?.addEventListener('click', () => turn(front - 1));
  sec.querySelector('[data-deck-next]')?.addEventListener('click', () => turn(front + 1));
  let down: { x: number; y: number; id: number; moved: boolean } | null = null;
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !mq.matches) return; // (narrow: the pages are a native sideways scroller)
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    if (!down.moved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - down.y)) {
      down.moved = true;
      box.setPointerCapture(e.pointerId);
    }
  });
  box.addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    const was = down;
    down = null;
    if (was.moved) {
      if (Math.abs(dx) > 40) turn(front + (dx < 0 ? 1 : -1));
      return;
    }
    // a click: on the front page the next one; on a page behind, that page
    const hit = (e.target as Element).closest<HTMLElement>('[data-deck-page]');
    const i = hit ? pages.indexOf(hit) : -1;
    if (i < 0) return;
    turn(i === front ? front + 1 : i);
  });
  box.addEventListener('pointercancel', () => (down = null));
  scope.add(() => {
    if (raf) cancelAnimationFrame(raf);
  });

  if (debug()) {
    (window as unknown as { __deck?: unknown }).__deck = { turn, front: () => front, poses: () => poses, dealt: () => dealt };
    scope.add(() => delete (window as unknown as { __deck?: unknown }).__deck);
  }
}
