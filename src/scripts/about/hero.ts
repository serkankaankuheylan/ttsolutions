/**
 * About's hero (TASARIM.md §12.1): the emblem's canvas (objects/canvas.ts: it resolves out of the dot matrix with its
 * legs in place, then plays its own signature: the deck slides in and settles, the light passes through the joint and
 * stays), the horizon drawn once from the left, and the three labels drawn when the signature reaches its step (the
 * canvas's own clock: `status().stepped`). With reduced motion, without WebGL, or if the pictures are late, the labels
 * stand at once.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';
import { createObjectCanvas } from '../objects/canvas';

export function initAboutHero(main: HTMLElement, scope: Scope) {
  const sec = main.querySelector<HTMLElement>('[data-ab-hero]');
  const host = sec?.querySelector<HTMLElement>('[data-ab-obj]');
  if (!sec || !host) return;
  const tags = sec.querySelector<HTMLElement>('[data-ab-tags]');
  const slot = host.querySelector<HTMLElement>('[data-obj-slot]');
  const canvas = createObjectCanvas(host, scope, { reduce: app.reduce, finePointer: app.finePointer });
  const line = sec.querySelector<HTMLElement>('[data-ab-horizon] > i');
  if (line && !app.reduce) scope.gsap(() => gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.3, ease: 'expo.out' }));
  const drawn = () => tags?.classList.add('is-drawn');
  if (!canvas || !slot || app.reduce) {
    drawn();
    return;
  }
  // the labels wait for the deck: the frame its signature takes its step (at most ten seconds)
  let n = 0;
  const watch = () => {
    const st = canvas.status(slot);
    if ((st && st.stepped && st.phase !== 'resolve') || ++n > 600) drawn();
    else scope.frame(watch);
  };
  scope.frame(watch);
  if (debug()) {
    (window as unknown as { __abHero?: unknown }).__abHero = { canvas: () => canvas, slot: () => slot };
    scope.add(() => delete (window as unknown as { __abHero?: unknown }).__abHero);
  }
}
