/**
 * The closing call (components/Closing.astro, TASARIM.md §7.3), each part once, as it itself comes into view (a slow
 * reader sees every one; nothing waits for the block's top): the horizon is drawn from the left as its line comes up
 * past 88 % of the screen, the heading resolves word by word (as the hero's) as it does, the lead rises as it does,
 * the object resolves out of the dot matrix behind a line of light once a good part of its box is seen (40 %), and the
 * light runs once round the button's edge as the button comes into view (a page whose own script sends it, when its
 * rail reaches the button, says so: `data-closing-charge="page"`). Hovering or focusing the button sends one pulse
 * along the rail of what happens next. Reduced motion: everything stands as it ends.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { app } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';
import { createResolve } from './resolve';

export function setupClosings(main: HTMLElement, scope: Scope) {
  main.querySelectorAll<HTMLElement>('[data-closing]').forEach((el) => setupClosing(el, scope));
}

/** the light once round the button's edge (exported: a page may send it itself, see `data-closing-charge`) */
export function charge(el: Element, scope: Scope) {
  el.classList.remove('is-charged');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('is-charged');
  scope.timeout(() => el.classList.remove('is-charged'), 1300);
}

function setupClosing(section: HTMLElement, scope: Scope) {
  const btn = section.querySelector<HTMLElement>('[data-closing-btn]');
  const rail = section.querySelector<HTMLElement>('[data-closing-rail]');

  // the pulse along the rail when the button is hovered or focused (once per approach)
  if (btn && rail && !app.reduce) {
    const pulse = () => {
      rail.style.setProperty('--rail-w', `${rail.offsetWidth + 36}px`);
      rail.classList.remove('is-pulsing');
      void rail.offsetWidth;
      rail.classList.add('is-pulsing');
    };
    scope.on(btn, 'pointerenter', pulse);
    scope.on(btn, 'focus', pulse);
    scope.on(rail, 'animationend', () => rail.classList.remove('is-pulsing'));
  }
  if (app.reduce) return;

  const line = section.querySelector<HTMLElement>('[data-closing-horizon] i');
  const title = section.querySelector<HTMLElement>('[data-closing-title]');
  const lead = section.querySelector<HTMLElement>('[data-closing-lead]');
  const img = section.querySelector<HTMLImageElement>('[data-closing-img]');
  const host = section.querySelector<HTMLElement>('[data-closing-scene]');

  // waiting state: drawn in as the block arrives (nothing is hidden without script)
  const words = title ? SplitText.create(title.querySelectorAll('span'), { type: 'words', wordsClass: 'cw' }) : null;
  const lines = lead ? SplitText.create(lead, { type: 'lines', mask: 'lines' }) : null;
  if (line) gsap.set(line, { scaleX: 0 });
  if (words) gsap.set(words.words, { opacity: 0, yPercent: 18, filter: 'blur(10px)' });
  if (lines) gsap.set(lines.lines, { yPercent: 110 });
  // the object waits hidden; its canvas (a WebGL context) is made only when the block comes near, or at the latest
  // when it is seen (the two observers can answer in the same frame, in either order)
  let resolve: ReturnType<typeof createResolve> = null;
  let started = false;
  const ensure = () => {
    if (!resolve && !started && img && host) resolve = createResolve(img, host);
    return resolve;
  };
  if (img) img.classList.add('is-held');
  scope.add(() => {
    resolve?.destroy();
    img?.classList.remove('is-held');
  });
  whenNear(scope, section, () => {
    // the picture is lazy (it is at the end of the page): fetched now, a screen and a half before it is seen
    if (img) {
      img.loading = 'eager';
      img.decode().catch(() => {});
    }
    ensure();
  }, '0px 0px 60% 0px');

  /** a part comes into view: its top up past 88 % of the screen */
  const ENTER = '0px 0px -12% 0px';
  if (line) whenNear(scope, line, () => gsap.to(line, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }), ENTER);
  if (title && words)
    whenNear(scope, title, () => gsap.to(words.words, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.1, stagger: 0.06, ease: 'expo.out', onComplete: () => words.revert() }), ENTER);
  if (lead && lines) whenNear(scope, lead, () => gsap.to(lines.lines, { yPercent: 0, duration: 1, stagger: 0.08, ease: 'expo.out', onComplete: () => lines.revert() }), ENTER);
  // the object: once a good part of its box is seen
  if (host) {
    const seen = scope.observe(
      new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          seen.disconnect();
          scope.gsap(() => {
            const r = ensure();
            started = true;
            if (r) r.play(1.3);
            else if (img) {
              img.classList.remove('is-held');
              gsap.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power2.out' });
            }
          });
        },
        { threshold: 0.4 },
      ),
    );
    seen.observe(host);
  }
  // the light round the button's edge, as the button comes into view (unless the page sends it itself)
  if (btn && section.dataset.closingCharge !== 'page') whenNear(scope, btn, () => charge(btn, scope), ENTER);
}
