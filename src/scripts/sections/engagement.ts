/**
 * Engagement Options, the week ruler (components/home/EngagementRuler.astro, TASARIM.md §8.8): “measuring”.
 * As the ruler comes into view (its top at 88 % of the screen) the zero node sets, the ruler is drawn left to right
 * (its weeks after it), the rail goes down from the zero, and the three bars run out one after another, overlapping,
 * each stopping at its week with a mark (the advisory line's monthly beats set as it passes them). Under a second
 * and a half. The beats then beat at the site's tempo, only while the section is seen.
 * Phones: the node, its words and the rail as the section comes into view; each format's short ruler and bar as that
 * format does. Reduced motion, or without script: as it ends.
 */
import { gsap } from 'gsap';
import { app } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';

const WIDE = '(min-width: 1080px)'; // as the closing's two columns (closing.css)
/** s: when each bar sets out (wide; a row's own on phones: its ruler first) and how long it runs */
const BARS = [
  { at: 0.2, d: 0.32 },
  { at: 0.36, d: 0.64 },
  { at: 0.52, d: 0.72 },
];

export function initEngagement(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-eng]');
  const body = root?.querySelector<HTMLElement>('[data-eng-body]');
  if (!root || !body) return;
  const line = body.querySelector<HTMLElement>('[data-eng-line]')!;
  const ticks = Array.from(body.querySelectorAll<HTMLElement>('[data-eng-ruler] [data-eng-tick]'));
  const label = body.querySelector<HTMLElement>('[data-eng-zero-label]')!;
  const node = body.querySelector<HTMLElement>('[data-eng-node]')!;
  const rail = body.querySelector<HTMLElement>('[data-eng-rail]')!;
  const rows = Array.from(body.querySelectorAll<HTMLElement>('[data-eng-row]'));
  const bars = rows.map((r) => r.querySelector<HTMLElement>('[data-eng-bar]')!);
  const ends = rows.map((r) => Array.from(r.querySelectorAll<HTMLElement>('[data-eng-end]')));
  const minis = rows.map((r) => r.querySelector<HTMLElement>('[data-eng-mini]')!);

  // the beats only while the section is seen
  const live = scope.observe(new IntersectionObserver((entries) => root.classList.toggle('is-live', entries.some((e) => e.isIntersecting))));
  live.observe(root);
  scope.add(() => root.classList.remove('is-live'));

  if (app.reduce) return;

  const wide = window.matchMedia(WIDE).matches;
  // waiting: the zero, the ruler and the bars not drawn yet
  const marks = ends.flat();
  gsap.set(node, { scale: 0 });
  gsap.set(label, { opacity: 0, x: wide ? 10 : -10 });
  gsap.set(rail, { scaleY: 0 });
  gsap.set(bars, { clipPath: 'inset(0% 100% 0% 0%)' });
  gsap.set(marks, { scale: 0, opacity: 0 });
  if (wide) {
    gsap.set(line, { scaleX: 0 });
    gsap.set(ticks, { opacity: 0 });
  } else gsap.set(minis, { clipPath: 'inset(0% 100% 0% 0%)' });

  /** a bar running out from zero (on `power2.out`), and its marks as it reaches them */
  const run = (tl: gsap.core.Timeline, i: number, at: number, d: number) => {
    tl.to(bars[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'power2.out', clearProps: 'clipPath' }, at);
    const to = parseFloat(bars[i].style.width) || 100; // % of the lane
    ends[i].forEach((m) => {
      const p = Math.min(1, (parseFloat(m.style.left) || 0) / to);
      tl.to(m, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2.6)', clearProps: 'transform,opacity' }, at + d * (1 - Math.sqrt(1 - p)));
    });
  };

  /**
   * Once the part's top has come up past 88 % of the screen: played if any of it is seen, else (passed by a jump: an
   * anchor, a page opened lower down) finished at once, as it ends, without playing. Watched by an observer and by
   * the scroll (a jump past it crosses nothing the observer sees), so the rail is always whole by the time the
   * closing's part of it is drawn.
   */
  const once = (el: Element, play: () => void, finish: () => void) => {
    let done = false;
    const check = () => {
      if (done) return;
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.88) return;
      done = true;
      scope.gsap(r.bottom < 0 ? finish : play);
    };
    whenNear(scope, el, check);
    scope.on(window, 'scroll', check, { passive: true });
    check();
  };

  const settle = (els: Element[]) => gsap.set(els, { clearProps: 'transform,opacity,clipPath' });

  once(
    wide ? line : body,
    () => {
      const tl = gsap.timeline();
      tl.to(node, { scale: 1, duration: 0.36, ease: 'back.out(2.4)', clearProps: 'transform' }, 0);
      tl.to(label, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.05);
      tl.to(rail, { scaleY: 1, duration: 1.05, ease: 'power2.inOut', clearProps: 'transform' }, 0.06);
      if (wide) {
        tl.to(line, { scaleX: 1, duration: 0.72, ease: 'power2.inOut', clearProps: 'transform' }, 0.05);
        tl.to(ticks, { opacity: 1, duration: 0.24, ease: 'power1.out', stagger: 0.045, clearProps: 'opacity' }, 0.12);
        BARS.forEach((b, i) => run(tl, i, b.at, b.d));
      }
    },
    () => settle([node, label, rail, ...(wide ? [line, ...ticks, ...bars, ...marks] : [])]),
  );

  // phones: each format's own ruler, then its bar, as it comes into view
  if (!wide) {
    rows.forEach((_, i) =>
      once(
        minis[i],
        () => {
          const tl = gsap.timeline();
          tl.to(minis[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.inOut', clearProps: 'clipPath' }, 0);
          run(tl, i, 0.16, BARS[i].d);
        },
        () => settle([minis[i], bars[i], ...ends[i]]),
      ),
    );
  }
}
