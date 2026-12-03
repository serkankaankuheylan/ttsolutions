/**
 * What We Do: the landing line (TASARIM.md §10.1, “İniş”; §4.4 “Kaydırmaya binen hareket”). A pulse of light comes
 * down the rail with the scroll: its place is the scroll itself (where a line at 58 % of the screen crosses the rail),
 * so it stops when the visitor stops and goes back up when they scroll back; the page is never held or moved. What
 * the pulse reaches is set off once, in time, and stays (no half states, §4.1): the module's number lights, its
 * title comes to full tone, its items are written one by one out of the dots that held their place; at the rail's
 * end the output sentence lights. Opened below the section: everything above is found done, without playing.
 * Only the rail's own transform changes from frame to frame (scaleY of the lit part, translateY of the pulse).
 */
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';

/** where the pulse is: this share of the screen's height down from its top */
const AT = 0.58;
const ITEM = 90; // ms between two items being written

export function initLanding(main: HTMLElement, scope: Scope) {
  const land = main.querySelector<HTMLElement>('[data-land]');
  if (!land) return;
  const rail = land.querySelector<HTMLElement>('[data-land-rail]');
  const fill = land.querySelector<HTMLElement>('[data-land-fill]');
  const pulse = land.querySelector<HTMLElement>('[data-land-pulse]');
  const steps = Array.from(land.querySelectorAll<HTMLElement>('[data-land-step]'));
  const end = land.querySelector<HTMLElement>('[data-land-end]');
  if (!rail || !fill || !pulse || !end) return;
  steps.forEach((s) => s.querySelectorAll<HTMLElement>('[data-land-item]').forEach((it, i) => it.style.setProperty('--d', `${120 + i * ITEM}ms`)));
  if (app.reduce) {
    steps.forEach((s) => s.classList.add('is-on'));
    end.classList.add('is-on');
    return;
  }
  land.classList.add('is-live');

  // geometry, relative to the rail's top: each node's place, the end node's, the rail's length
  let nodes: number[] = [];
  let endAt = 0;
  let len = 0;
  const measure = () => {
    const r = rail.getBoundingClientRect();
    len = r.height;
    nodes = steps.map((s) => {
      const n = s.querySelector<HTMLElement>('.land-node');
      const b = (n ?? s).getBoundingClientRect();
      return b.top + b.height / 2 - r.top;
    });
    const en = end.querySelector<HTMLElement>('.land-node');
    const eb = (en ?? end).getBoundingClientRect();
    endAt = Math.min(len, eb.top + eb.height / 2 - r.top);
  };
  measure();
  scope.on(window, 'resize', () => measure());
  document.fonts?.ready.then(scope.guard(() => measure()));

  const reached = new Set<number>();
  let endReached = false;
  const reach = (y: number, quiet: boolean) => {
    nodes.forEach((ny, k) => {
      if (reached.has(k) || y < ny - 2) return;
      reached.add(k);
      if (quiet) steps[k].classList.add('is-quiet');
      steps[k].classList.add('is-on');
    });
    if (!endReached && y >= endAt - 2) {
      endReached = true;
      end.classList.add('is-on');
    }
  };

  // the first frame: what is already above the line is found done (no playing on arrival)
  const first = AT * innerHeight - rail.getBoundingClientRect().top;
  if (first > 0) reach(first, true);
  if (first > 0) {
    scope.frame(() => steps.forEach((s) => s.classList.remove('is-quiet')));
  }

  let lastFill = -1;
  let lastPulse = -1;
  let lastOn = -1;
  let raf = 0;
  const tick = () => {
    raf = 0;
    const top = rail.getBoundingClientRect().top;
    const y = Math.max(0, Math.min(len, AT * innerHeight - top));
    const f = len > 0 ? y / len : 0;
    if (Math.abs(f - lastFill) > 0.0005) {
      fill.style.setProperty('--fill', f.toFixed(4));
      lastFill = f;
    }
    if (Math.abs(y - lastPulse) > 0.25) {
      pulse.style.setProperty('--pulse', `${y.toFixed(1)}px`);
      lastPulse = y;
    }
    // the pulse shows while it is on its way (not before the rail's top, faded into the end node at the bottom)
    const on = y > 0.5 && y < len - 0.5 ? Math.min(1, y / 40, (len - y) / 60) : 0;
    if (Math.abs(on - lastOn) > 0.01) {
      pulse.style.opacity = on.toFixed(3);
      lastOn = on;
    }
    reach(y, false);
    if (near) raf = requestAnimationFrame(tick);
  };
  let near = false;
  const io = scope.observe(
    new IntersectionObserver(
      (entries) => {
        near = entries.some((e) => e.isIntersecting);
        if (near && !raf) raf = requestAnimationFrame(tick);
      },
      { rootMargin: '60% 0px 60% 0px' },
    ),
  );
  io.observe(land);
  scope.add(() => {
    near = false;
    if (raf) cancelAnimationFrame(raf);
  });
  fill.style.setProperty('--fill', '0');

  if (debug()) {
    (window as unknown as { __land?: unknown }).__land = { nodes: () => nodes, endAt: () => endAt, len: () => len, reached: () => [...reached], end: () => endReached };
    scope.add(() => delete (window as unknown as { __land?: unknown }).__land);
  }
}
