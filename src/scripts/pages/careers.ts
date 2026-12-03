/**
 * Careers (TASARIM.md §15). The board's letters turn as the page opens, each settling on its own letter in turn from
 * the left (a split-flap sign); with reduced motion they stand at once. The plate in four: the pane pointed at
 * (fine pointers), focused or tapped gets the room (styles/careers.css: the lines and the grid share --cx, --ry).
 */
import { app } from '../core/app';
import { onPage } from '../interlude/lifecycle';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

onPage('careers', {
  init(main, scope) {
    // the board
    const flaps = Array.from(main.querySelectorAll<HTMLElement>('[data-flap]')).filter((f) => f.dataset.flap !== ' ');
    if (flaps.length && !app.reduce) {
      const t0 = performance.now();
      // each letter turns for a while, then settles: one after another from the left, about a second in all
      const plan = flaps.map((f, i) => ({ f, until: 260 + i * 34 + Math.random() * 120, last: 0 }));
      plan.forEach(({ f }) => f.classList.add('is-turning'));
      const tick = (now: number) => {
        const t = now - t0;
        let left = 0;
        plan.forEach((p) => {
          if (!p.f.classList.contains('is-turning')) return;
          if (t >= p.until) {
            p.f.textContent = p.f.dataset.flap ?? '';
            p.f.classList.remove('is-turning');
            return;
          }
          left++;
          if (now - p.last > 55) {
            p.last = now;
            p.f.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
        });
        if (left) scope.frame(tick);
      };
      scope.frame(tick);
    }
    // the plate in four
    const quad = main.querySelector<HTMLElement>('[data-quad]');
    if (!quad) return;
    const panes = Array.from(quad.querySelectorAll<HTMLButtonElement>('[data-quad-pane]'));
    const open = (key: string) => {
      quad.dataset.on = key;
      panes.forEach((p) => p.setAttribute('aria-expanded', String(p.dataset.quadPane === key)));
    };
    // (without script the plate stands even, every sentence shown; with it, the first pane opens)
    open('tl');
    panes.forEach((p) => {
      const key = p.dataset.quadPane ?? 'tl';
      scope.on(p, 'pointerenter', (e: Event) => {
        if ((e as PointerEvent).pointerType === 'mouse') open(key);
      });
      scope.on(p, 'focus', () => open(key));
      scope.on(p, 'click', () => open(key));
    });
  },
});
