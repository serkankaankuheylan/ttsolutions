/**
 * The catalog's cover (TASARIM.md §9.1, “sıra”): one object canvas for the six objects, resolved as one row by one
 * line of light (objects/canvas.ts `row`). Each label is drawn when the line crosses its object (its delay comes
 * from the canvas: where the line is when), and the horizon is drawn with the line, left to right, in the same
 * time: one movement. Then the objects live in their calm loops. With reduced motion, without WebGL, or if the
 * pictures are late, everything stands at once.
 */
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';
import { createObjectCanvas } from '../objects/canvas';

/** s the line takes to cross the row (a little over a second, §9.1); the column of three on a phone a little longer */
const DUR = 1.25;
const DUR_PHONE = 1.45;

export function initCover(main: HTMLElement, scope: Scope) {
  const sec = main.querySelector<HTMLElement>('[data-cat-cover]');
  const host = sec?.querySelector<HTMLElement>('[data-cat-row]');
  const wrap = host?.parentElement;
  if (!sec || !host || !wrap) return;
  const tags = Array.from(host.querySelectorAll<HTMLElement>('[data-cat-tag]'));
  const lit = () => {
    host.classList.add('is-lit');
    wrap.classList.add('is-lit');
  };
  const dur = matchMedia('(max-width: 759.98px)').matches ? DUR_PHONE : DUR;
  wrap.style.setProperty('--row-dur', `${dur}s`);
  // (with reduced motion the canvas draws every object complete at once: no row, no line)
  const canvas = createObjectCanvas(host, scope, {
    reduce: app.reduce,
    finePointer: app.finePointer,
    signature: false,
    row: {
      dur,
      onStart: (at) => {
        tags.forEach((t, i) => t.style.setProperty('--d', `${Math.round(at[i] ?? 0)}ms`));
        lit();
      },
    },
  });
  // nothing to wait for: the stills (no canvas), reduced motion; or the pictures are late (the stills show)
  if (!canvas || app.reduce) lit();
  else scope.timeout(() => lit(), 4200);
  if (debug()) {
    (window as unknown as { __cover?: unknown }).__cover = { canvas: () => canvas };
    scope.add(() => delete (window as unknown as { __cover?: unknown }).__cover);
  }
}
