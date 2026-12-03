/**
 * What Our Clients Say, the focus strip (components/home/ClientsSay.astro, TASARIM.md §8.7): “focusing”.
 * The strip is the browser's own sideways scroller (a finger, a trackpad, the keyboard move it natively, plate by
 * plate). Every plate's focus follows its distance from the middle, frame by frame: a plate away it is seen through
 * dots, in the middle its dots have grown into the plate and it stands whole and sharp. When the strip comes to rest
 * on a plate (and the section is in view) a mark is drawn under its sentence, left to right; a plate that leaves the
 * middle loses it as it goes back to dots. A mouse drags the strip; the arrows, the notches, the arrow keys move it
 * on the approved settling curve (and a new move takes over from where it is). It never turns by itself. It opens
 * on the middle one of the five. The scale's mark follows the strip.
 * Reduced motion: moves are immediate and the mark stands drawn.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';

/** the approved settling curve's relative (TASARIM.md §4.1): smootherstep of t^0.75 */
const settle = (t: number) => {
  const x = Math.pow(Math.min(1, Math.max(0, t)), 0.75);
  return x * x * x * (x * (6 * x - 15) + 10);
};
/** ms of stillness after a native scroll before the strip counts as at rest (where `scrollend` is missing) */
const REST = 140;
/** px/ms: a drag let go faster than this is a flick */
const FLICK = 0.45;

export function initClients(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-vc]');
  const strip = root?.querySelector<HTMLElement>('[data-vc-strip]');
  if (!root || !strip) return;
  const plates = Array.from(strip.querySelectorAll<HTMLElement>('[data-vc-plate]'));
  const notches = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-vc-notch]'));
  const prev = root.querySelector<HTMLButtonElement>('[data-vc-prev]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-vc-next]')!;
  const scale = root.querySelector<HTMLElement>('[data-vc-scale]')!;
  const mark = root.querySelector<HTMLElement>('[data-vc-mark]')!;
  const n = plates.length;
  const motion = !app.reduce;

  let step = 1; // from one plate's middle to the next
  let scaleW = 0;
  let markW = 0;
  const measure = () => {
    step = plates[1].offsetLeft - plates[0].offsetLeft || 1;
    scaleW = scale.clientWidth;
    markW = mark.offsetWidth;
  };
  const pos = () => strip.scrollLeft / step; // 2.0: the third plate in the middle
  const current = () => Math.max(0, Math.min(n - 1, Math.round(pos())));

  /* --- focus, frame by frame ------------------------------------------------------------------------------ */

  const fs = plates.map(() => -1);
  let shown = -1;
  const paint = () => {
    const p = pos();
    plates.forEach((pl, i) => {
      const d = Math.min(1, Math.abs(p - i));
      const x = 1 - d;
      const f = Math.round(x * x * (3 - 2 * x) * 1000) / 1000; // eased: it sharpens late and leaves early
      if (f === fs[i]) return;
      fs[i] = f;
      pl.style.setProperty('--f', String(f));
      pl.classList.toggle('is-sharp', f >= 0.999);
      // a plate leaving the middle loses its mark (it goes back to dots)
      if (f < 0.97) pl.classList.remove('is-marked');
    });
    mark.style.setProperty('--x', `${(((Math.max(0, Math.min(n - 1, p)) + 0.5) / n) * scaleW - markW / 2).toFixed(2)}px`);
    const c = current();
    if (c !== shown) {
      shown = c;
      notches.forEach((b, i) => (i === c ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      prev.setAttribute('aria-disabled', String(c === 0));
      next.setAttribute('aria-disabled', String(c === n - 1));
    }
  };

  /* --- at rest: the mark under the sentence in focus ------------------------------------------------------- */

  let seen = false; // the section has come into view
  let tween: gsap.core.Tween | null = null;
  let dragging = false;
  const rest = () => {
    if (tween || dragging) return;
    // a hand took the strip from a move (no snapping then): it goes on to the nearest plate
    if (strip.classList.contains('is-moving')) return go(current());
    if (!seen) return;
    const p = pos();
    const c = current();
    if (Math.abs(p - c) > 0.02) return;
    plates.forEach((pl, i) => pl.classList.toggle('is-marked', i === c));
  };

  let restTimer = 0;
  scope.on(
    strip,
    'scroll',
    () => {
      paint();
      window.clearTimeout(restTimer);
      restTimer = scope.timeout(rest, REST);
    },
    { passive: true },
  );
  scope.on(strip, 'scrollend', () => {
    window.clearTimeout(restTimer);
    rest();
  });

  /* --- moves: to a plate, on the settling curve ------------------------------------------------------------ */

  // the move under way and its speed (px/s), so that a new one can take over from it without a jolt
  let speed = 0;
  let lastAt = 0;
  let lastX = 0;
  /** the move stops where it is; snapping stays off (taken back when a move ends on a plate) */
  const halt = () => {
    tween?.kill();
    tween = null;
  };
  const stop = () => {
    halt();
    speed = 0;
    strip.classList.remove('is-moving');
  };

  /** the settling curve; or, for a move that takes over a running one, a curve that leaves at its speed and settles
   *  (Hermite: the start's slope from the speed, none at the end) */
  const curve = (m0: number) => (m0 <= 0.02 ? settle : (t: number) => (t * t * t - 2 * t * t + t) * m0 + (3 - 2 * t) * t * t);

  /** to plate i; `carry`: the speed (px/s) it is already going at (a drag let go), else the running move's */
  const go = (i: number, carry?: number): void => {
    const k = Math.max(0, Math.min(n - 1, i));
    const to = k * step;
    const v = carry ?? (tween ? speed : 0);
    halt();
    const from = strip.scrollLeft;
    if (!motion || Math.abs(to - from) < 1) {
      strip.scrollLeft = to;
      speed = 0;
      strip.classList.remove('is-moving');
      paint();
      rest();
      return;
    }
    strip.classList.add('is-moving'); // (no snapping under the move)
    const o = { x: from };
    const far = Math.abs(to - from) / step;
    const duration = Math.min(1.15, 0.5 + far * 0.2);
    // the speed it is going at, towards the new plate, as the curve's slope at its start
    const m0 = Math.max(0, Math.min(2.4, (v * duration) / (to - from)));
    lastAt = performance.now();
    lastX = from;
    scope.gsap(() => {
      tween = gsap.to(o, {
        x: to,
        duration,
        ease: curve(m0),
        onUpdate: () => {
          strip.scrollLeft = o.x;
          const now = performance.now();
          if (now > lastAt) speed = ((o.x - lastX) / (now - lastAt)) * 1000;
          lastAt = now;
          lastX = o.x;
          paint();
        },
        onComplete: () => {
          speed = 0;
          strip.scrollLeft = to;
          tween = null;
          strip.classList.remove('is-moving');
          paint();
          rest();
        },
      });
    });
  };

  scope.on(prev, 'click', () => go(current() - 1));
  scope.on(next, 'click', () => go(current() + 1));
  notches.forEach((b, i) => scope.on(b, 'click', () => go(i)));
  // a plate beside the middle one: a click brings it
  plates.forEach((pl, i) =>
    scope.on(pl, 'click', () => {
      if (moved) return;
      if (i !== current()) go(i);
    }),
  );

  scope.on(strip, 'keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    const to = k === 'ArrowRight' ? current() + 1 : k === 'ArrowLeft' ? current() - 1 : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    go(to);
  });

  // a hand on the strip (a finger, a trackpad) takes it from a move under way (where it lets go, it goes on to the
  // nearest plate: `rest`)
  scope.on(strip, 'touchstart', halt, { passive: true });
  scope.on(
    strip,
    'wheel',
    (e) => {
      const w = e as WheelEvent;
      if (tween && Math.abs(w.deltaX) > Math.abs(w.deltaY)) halt();
    },
    { passive: true },
  );

  /* --- a mouse drags it ------------------------------------------------------------------------------------ */

  let moved = false; // the last press was a drag (its click does not choose a plate)
  let press: { id: number; x: number; s: number; samples: [number, number][] } | null = null;
  scope.on(strip, 'pointerdown', (e) => {
    const pe = e as PointerEvent;
    if (pe.pointerType !== 'mouse' || pe.button !== 0) return;
    moved = false;
    press = { id: pe.pointerId, x: pe.clientX, s: strip.scrollLeft, samples: [] };
  });
  scope.on(strip, 'pointermove', (e) => {
    const pe = e as PointerEvent;
    if (!press || pe.pointerId !== press.id) return;
    const dx = pe.clientX - press.x;
    if (!dragging) {
      if (Math.abs(dx) < 5) return;
      // the drag takes the strip from where it is (a move under way stops there)
      dragging = true;
      moved = true;
      halt();
      press.x = pe.clientX;
      press.s = strip.scrollLeft;
      strip.setPointerCapture(pe.pointerId);
      strip.classList.add('is-moving', 'is-dragging');
      plates.forEach((pl) => pl.classList.remove('is-marked'));
    }
    strip.scrollLeft = press.s - (pe.clientX - press.x);
    paint();
    press.samples.push([pe.timeStamp, strip.scrollLeft]);
    if (press.samples.length > 6) press.samples.shift();
  });
  const release = (e: Event) => {
    const pe = e as PointerEvent;
    if (!press || pe.pointerId !== press.id) return;
    const was = dragging;
    const samples = press.samples;
    press = null;
    dragging = false;
    strip.classList.remove('is-dragging');
    if (!was) return;
    // where it was going: let go while moving (a flick), it goes on to the next plate that way; let go at rest,
    // to the nearest one. Its speed carries into the glide.
    const [t0, s0] = samples[0] ?? [0, strip.scrollLeft];
    const [t1, s1] = samples[samples.length - 1] ?? [0, strip.scrollLeft];
    const v = (s1 - s0) / Math.max(16, t1 - t0); // px per ms
    const p = pos();
    const to = Math.abs(v) >= FLICK ? (v > 0 ? Math.floor(p + 0.02) + 1 : Math.ceil(p - 0.02) - 1) : Math.round(p);
    go(to, v * 1000);
  };
  scope.on(strip, 'pointerup', release);
  scope.on(strip, 'pointercancel', release);
  // (a drag's click lands on the strip: it chooses nothing)
  scope.on(strip, 'click', () => window.setTimeout(() => (moved = false), 0), { capture: true });

  /* --- layout ---------------------------------------------------------------------------------------------- */

  const place = (i: number) => {
    measure();
    stop();
    strip.scrollLeft = i * step;
    fs.fill(-1);
    shown = -1;
    paint();
  };
  // it opens on the middle one of the five
  place(Math.floor(n / 2));
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    place(current());
    rest();
  });
  document.fonts?.ready.then(scope.guard(() => place(current())));

  /* --- phones: a testimonial stands at a few lines; “See more” at the end of its text opens the rest --------- */

  const quotes = plates.map((pl) => pl.querySelector<HTMLElement>('[data-vc-quote]'));
  const setOpen = (q: HTMLElement, on: boolean) => {
    const b = q.querySelector<HTMLButtonElement>('[data-vc-more]');
    if (!b) return;
    q.classList.toggle('is-open', on);
    b.setAttribute('aria-expanded', String(on));
    b.textContent = (on ? b.dataset.less : b.dataset.more) ?? '';
  };
  /** one that fits in the lines it is given needs no button */
  const fit = () =>
    quotes.forEach((q) => {
      const p = q?.querySelector('p');
      if (!q || !p || q.classList.contains('is-open')) return;
      q.classList.remove('is-short');
      q.classList.toggle('is-short', p.scrollHeight <= p.clientHeight + 1);
    });
  quotes.forEach((q) => {
    const b = q?.querySelector<HTMLButtonElement>('[data-vc-more]');
    if (q && b) scope.on(b, 'click', () => setOpen(q, !q.classList.contains('is-open')));
  });
  // a plate that leaves the middle closes again (the strip is as tall as its tallest plate)
  let openAt = -1;
  scope.on(
    strip,
    'scroll',
    () => {
      const c = current();
      if (c === openAt) return;
      openAt = c;
      quotes.forEach((q, i) => q && i !== c && q.classList.contains('is-open') && setOpen(q, false));
    },
    { passive: true },
  );
  fit();
  scope.on(window, 'resize', fit);
  document.fonts?.ready.then(scope.guard(fit));
  scope.add(() => quotes.forEach((q) => q && (setOpen(q, false), q.classList.remove('is-short'))));

  // the mark under the sentence is drawn as the section comes into view
  whenNear(scope, strip, () => {
    seen = true;
    rest();
  });

  scope.add(() => {
    stop();
    window.clearTimeout(restTimer);
    plates.forEach((pl) => {
      pl.style.removeProperty('--f');
      pl.classList.remove('is-sharp', 'is-marked');
    });
    strip.classList.remove('is-moving', 'is-dragging');
    mark.style.removeProperty('--x');
    notches.forEach((b) => b.removeAttribute('aria-current'));
  });

  if (debug()) {
    (window as unknown as { __vc: unknown }).__vc = {
      pos,
      current,
      go: (i: number) => go(i),
      marked: () => plates.findIndex((p) => p.classList.contains('is-marked')),
      moving: () => !!tween,
    };
    scope.add(() => delete (window as unknown as { __vc?: unknown }).__vc);
  }
}
