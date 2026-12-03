/**
 * A service page's hero (TASARIM.md §10.1): the object canvas (scripts/objects/canvas.ts: the live slot resolves out
 * of the dot lattice as it is first seen, plays its signature once, then lives in its calm loop, its light following
 * the pointer), and the horizon's hairline drawn once from the left. The copy does not move.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';
import { createObjectCanvas } from '../objects/canvas';

export function initServiceHero(main: HTMLElement, scope: Scope) {
  const hero = main.querySelector<HTMLElement>('[data-svc-hero]');
  if (!hero) return;
  const host = hero.querySelector<HTMLElement>('[data-svc-obj]');
  const canvas = host ? createObjectCanvas(host, scope, { reduce: app.reduce, finePointer: app.finePointer }) : null;
  const line = hero.querySelector<HTMLElement>('[data-svc-horizon] > i');
  if (line && !app.reduce) {
    scope.gsap(() => gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.3, ease: 'expo.out' }));
  }
  if (debug()) {
    (window as unknown as { __svc?: unknown }).__svc = { canvas: () => canvas, slot: () => host?.querySelector('[data-obj-slot]') };
    scope.add(() => delete (window as unknown as { __svc?: unknown }).__svc);
  }
}
