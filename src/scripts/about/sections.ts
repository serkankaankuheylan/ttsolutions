/**
 * About's quieter sections (TASARIM.md §12.2, 12.3, 12.6, 12.7): each plays once as it comes into view, or answers
 * the visitor; the movements themselves are CSS (styles/about.css), started here by a class.
 *   Why: the plate's light runs along the cut, then its right half resolves (`is-resolved`).
 *   The three words: one open at a time; pointing (fine pointers), focusing or tapping opens one.
 *   Values: the rows written from the top down (`is-written`).
 *   Representative engagements: each file's context written, then its outcome (`is-shown`).
 */
import { app } from '../core/app';
import type { Scope } from '../core/scope';

/** once, when the element is far enough into view */
function onceSeen(scope: Scope, el: Element, fn: () => void, margin = '0px 0px -18% 0px') {
  const io = scope.observe(
    new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        fn();
      },
      { rootMargin: margin },
    ),
  );
  io.observe(el);
}

export function initWhy(main: HTMLElement, scope: Scope) {
  const plate = main.querySelector<HTMLElement>('[data-why-plate]');
  if (!plate) return;
  if (app.reduce) plate.classList.add('is-resolved');
  else onceSeen(scope, plate, () => plate.classList.add('is-resolved'), '0px 0px -22% 0px');
}

export function initWords(main: HTMLElement, scope: Scope) {
  const list = main.querySelector<HTMLElement>('[data-words]');
  if (!list) return;
  const items = Array.from(list.querySelectorAll<HTMLElement>('[data-word]'));
  const btns = items.map((it) => it.querySelector<HTMLButtonElement>('[data-word-btn]')!);
  const open = (k: number) => {
    items.forEach((it, i) => {
      it.classList.toggle('is-on', i === k);
      btns[i].setAttribute('aria-expanded', i === k ? 'true' : 'false');
    });
  };
  open(0);
  // (the opening state is taken at once; only then do the words move)
  scope.frame(() => list.classList.add('is-ready'));
  btns.forEach((b, i) => {
    scope.on(b, 'pointerenter', (e: Event) => {
      if ((e as PointerEvent).pointerType === 'mouse') open(i);
    });
    scope.on(b, 'focus', () => open(i));
    scope.on(b, 'click', () => open(i));
  });
}

export function initValues(main: HTMLElement, scope: Scope) {
  const plate = main.querySelector<HTMLElement>('[data-values]');
  if (!plate) return;
  if (app.reduce) plate.classList.add('is-written');
  else onceSeen(scope, plate, () => plate.classList.add('is-written'));
}

export function initCases(main: HTMLElement, scope: Scope) {
  main.querySelectorAll<HTMLElement>('[data-case]').forEach((c) => {
    if (app.reduce) c.classList.add('is-shown');
    else onceSeen(scope, c, () => c.classList.add('is-shown'), '0px 0px -24% 0px');
  });
}
