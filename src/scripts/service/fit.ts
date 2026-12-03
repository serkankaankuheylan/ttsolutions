/**
 * Who This Is For (TASARIM.md §10.1, “Sıralı onay”): as a column comes into view its marks open in turn, each with
 * a small check drawn; the columns that come in together follow one another. The not-a-fit column comes up last.
 * On phones the columns are a strip scrolled sideways: each opens as it comes in. Reduced motion: all open at once.
 */
import { app } from '../core/app';
import type { Scope } from '../core/scope';

const STEP = 70; // ms between two marks
const COL = 110; // ms between two columns that come in together

export function initFit(main: HTMLElement, scope: Scope) {
  const sec = main.querySelector<HTMLElement>('[data-svc-who]');
  if (!sec) return;
  const cols = Array.from(sec.querySelectorAll<HTMLElement>('[data-fit-col], [data-fit-not]'));
  if (app.reduce) {
    cols.forEach((c) => c.classList.add('is-shown'));
    return;
  }
  const io = scope.observe(
    new IntersectionObserver(
      (entries) => {
        const coming = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
        coming.sort((a, b) => cols.indexOf(a) - cols.indexOf(b));
        coming.forEach((c, k) => {
          io.unobserve(c);
          const base = k * COL;
          c.querySelectorAll<HTMLElement>('[data-fit-mark]').forEach((m, i) => m.style.setProperty('--d', `${base + i * STEP}ms`));
          c.style.setProperty('--d-not', `${base}ms`);
          c.classList.add('is-shown');
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
    ),
  );
  cols.forEach((c) => io.observe(c));
}
