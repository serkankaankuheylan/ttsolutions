/**
 * Surface transitions (components/SurfaceBand.astro, TASARIM.md §3.5): the dots of a dot band drift with the
 * scroll as the dawn band's do; a seam's light runs once through the cut, and a horizon is drawn once, as they come
 * into view. Reduced motion: they stand as they end (nothing is armed).
 * (The dawn band under the home hero is not one of these: home.ts moves it, as it always has.)
 */
import { gsap } from 'gsap';
import { app } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';

export function setupBands(main: HTMLElement, scope: Scope) {
  if (app.reduce) return;
  const scrub = app.lenis ? true : 0.6;
  main.querySelectorAll<HTMLElement>('[data-band]').forEach((band) => {
    const kind = band.dataset.band;
    if (kind === 'dots') {
      const dots = band.querySelector('[data-band-dots]');
      const light = band.querySelector('[data-band-light]');
      gsap
        .timeline({ scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub }, defaults: { ease: 'none' } })
        .fromTo(dots, { yPercent: -9 }, { yPercent: 7 }, 0)
        .fromTo(light, { opacity: 0.35, scaleY: 0.6 }, { opacity: 1, scaleY: 1.35 }, 0);
    } else if (kind === 'seam' || kind === 'horizon') {
      band.setAttribute('data-armed', '');
      scope.add(() => band.removeAttribute('data-armed'));
      whenNear(scope, band, () => band.classList.add(kind === 'seam' ? 'is-lit' : 'is-drawn'), '0px 0px -10% 0px');
    }
  });
}
