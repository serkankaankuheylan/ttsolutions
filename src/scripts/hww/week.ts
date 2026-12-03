/**
 * How We Work, a week (components/hww/HwwWeek.astro + HwwRing.astro, TASARIM.md §11.3): the cycle. At each beat of
 * the site's tempo the sphere goes on round the ring to the next stop (clockwise on the screen) and that stop's item
 * lights; four beats are a week. An item under the pointer, focused or tapped brings the sphere to its stop (the
 * shorter way round) and it waits there while it is held. It runs only while the section is seen; between beats
 * nothing moves. Reduced motion: no cycle (the sphere still goes to an item that is chosen, at once).
 */
import { gsap } from 'gsap';
import { app } from '../core/app';
import type { Scope } from '../core/scope';

/** the stage the ring is placed in (HwwRing.astro): 1054 × 750, the ring's centre and radii */
const ST = { w: 1054, cx: 527, cy: 356, rx: 272, ry: 272 * 0.55317 };
const TEMPO = 5600; // ms (tokens.css --tempo)
const MOVE = 1.15; // s, from one stop to the next
const stopAngle = (i: number) => Math.PI + (i * Math.PI) / 2;

const settle = (t: number) => {
  const x = Math.pow(Math.min(1, Math.max(0, t)), 0.75);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export function initHwwWeek(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-hwk]');
  const ring = root?.querySelector<HTMLElement>('[data-hwr][data-live]');
  if (!root || !ring) return;
  const ball = ring.querySelector<HTMLElement>('[data-hwr-ball]')!;
  const shadow = ring.querySelector<HTMLElement>('[data-hwr-shadow]')!;
  const stops = Array.from(ring.querySelectorAll<SVGGElement>('[data-hwr-stop]'));
  const nums = Array.from(ring.querySelectorAll<HTMLElement>('.hwr-num'));
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-hwk-item]'));
  const motion = !app.reduce;

  // the sphere and its shadow move by transform from the stage's origin (their % places are the static ones)
  let theta = stopAngle(0);
  const place = () => {
    const k = ring.clientWidth / ST.w;
    const x = (ST.cx + ST.rx * Math.cos(theta)) * k;
    const y = (ST.cy + ST.ry * Math.sin(theta)) * k;
    ball.style.left = '0';
    ball.style.top = '0';
    shadow.style.left = '0';
    shadow.style.top = '0';
    ball.style.transform = `translate(${(x - ball.offsetWidth / 2).toFixed(2)}px, ${(y - 4 * k - ball.offsetHeight).toFixed(2)}px)`;
    shadow.style.transform = `translate(${(x - shadow.offsetWidth / 2).toFixed(2)}px, ${(y - shadow.offsetHeight / 2).toFixed(2)}px)`;
  };

  let at = 0;
  const light = (i: number) => {
    at = i;
    stops.forEach((s, k) => s.classList.toggle('is-on', k === i));
    nums.forEach((n, k) => n.classList.toggle('is-on', k === i));
    items.forEach((it, k) => it.classList.toggle('is-on', k === i));
  };

  let move: gsap.core.Tween | null = null;
  /** round to stop i: `forward` the next one clockwise (the cycle), else the shorter way */
  const goTo = (i: number, forward = false) => {
    move?.kill();
    move = null;
    const target = stopAngle(i);
    const full = 2 * Math.PI;
    let d = (((target - theta) % full) + full) % full; // clockwise distance
    if (!forward && d > Math.PI) d -= full;
    light(i);
    if (!motion || Math.abs(d) < 1e-3) {
      theta = target;
      place();
      return;
    }
    const o = { a: theta };
    scope.gsap(() => {
      move = gsap.to(o, {
        a: theta + d,
        duration: MOVE * Math.min(1.6, Math.max(0.6, Math.abs(d) / (Math.PI / 2))),
        ease: settle,
        onUpdate: () => {
          theta = o.a;
          place();
        },
        onComplete: () => {
          theta = ((target % full) + full) % full;
          move = null;
        },
      });
    });
  };

  /* --- the cycle: one stop each beat, while seen and not held ------------------------------------------------ */

  let held = -1;
  let seen = false;
  let timer = 0;
  const beat = () => {
    if (held < 0) goTo((at + 1) % stops.length, true);
  };
  const run = (on: boolean, now = false) => {
    window.clearInterval(timer);
    timer = 0;
    if (!on || !motion) return;
    // (coming into view, the week moves at once: the first step is not a beat away)
    if (now) beat();
    timer = scope.interval(beat, TEMPO);
  };
  const io = scope.observe(new IntersectionObserver((entries) => {
    const was = seen;
    seen = entries.some((e) => e.isIntersecting);
    if (seen !== was) run(seen, seen);
  }, { rootMargin: '0px 0px -12% 0px' }));
  io.observe(ring);

  items.forEach((it, i) => {
    const hold = () => {
      held = i;
      run(false);
      goTo(i);
    };
    const free = () => {
      if (held !== i) return;
      held = -1;
      run(seen);
    };
    scope.on(it, 'pointerenter', (e) => (e as PointerEvent).pointerType === 'mouse' && hold());
    scope.on(it, 'pointerleave', free);
    scope.on(it, 'focus', hold);
    scope.on(it, 'blur', free);
    scope.on(it, 'click', hold);
  });

  place();
  light(0);
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    place();
  });
  scope.add(() => {
    move?.kill();
    window.clearInterval(timer);
    [ball, shadow].forEach((el) => {
      el.style.removeProperty('transform');
      el.style.removeProperty('left');
      el.style.removeProperty('top');
    });
  });
}
