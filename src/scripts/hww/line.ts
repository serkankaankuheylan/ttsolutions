/**
 * How We Work, the line (components/hww/HwwLine.astro, TASARIM.md §11.1–11.2).
 * Opening (once, as the page opens): the horizon is drawn from the left, the light rises where the rail meets it, the
 * two lanes run down from it, the sphere sets on the head of TT's rail and the name of the beat comes in; then the
 * beat runs down the rail at the site's tempo while the hero is seen.
 * The handover (bound to the visitor's scrolling; the page never stops): the sphere keeps to the height on the screen
 * it starts at (the head of the rail, beside the title; kept between 30 and 50 % of the screen) and rides the line
 * down: TT's rail, across onto the client's lane at the logo's angle in the last phase, on to where the line arrives.
 * Each phase it reaches resolves once (its name brightens, its stop fills, its deliverables are printed one after
 * another) and stays; during Execute the weekly reports cross the lanes. As it lands on the client's lane the landing
 * fills, TT's rail dims, the client's lane turns lit and beats at the tempo; at the end, the end. Scrolling back takes
 * the sphere back; nothing that has resolved goes back. Read from the layout (the head, the stops, the landing, the
 * end). Reduced motion: as it ends, the sphere at the end.
 * The client's lane is dots on one grid down the whole line: each piece of it is given its offset on that grid.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';

type Path = { pts: [number, number][]; stops: number[]; hand: number; end: number };

export function initHwwLine(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-hwl]');
  const ball = root?.querySelector<HTMLElement>('[data-hwl-ball]');
  if (!root || !ball) return;
  const phases = Array.from(root.querySelectorAll<HTMLElement>('[data-hwl-phase]'));
  const stops = Array.from(root.querySelectorAll<HTMLElement>('[data-hwl-stop]'));
  const land = root.querySelector<HTMLElement>('[data-hwl-land]')!;
  const end = root.querySelector<HTMLElement>('[data-hwl-end]')!;
  const head = root.querySelector<HTMLElement>('.hwl-head .hwl-seg-tt')!;
  const horizon = root.querySelector<HTMLElement>('[data-hwl-horizon] i');
  const bloom = root.querySelector<HTMLElement>('[data-hwl-bloom]');
  const heads = Array.from(root.querySelectorAll<HTMLElement>('[data-hwl-head-lane]'));
  const cadence = root.querySelector<HTMLElement>('[data-hwl-cadence]');
  const names = Array.from(root.querySelectorAll<HTMLElement>('.hwl-name'));
  const title = root.querySelector<HTMLElement>('[data-hwl-title]');
  const lead = root.querySelector<HTMLElement>('[data-hwl-lead]');
  const hero = root.querySelector<HTMLElement>('.hwl-hero')!;
  const dotted = Array.from(root.querySelectorAll<HTMLElement>('.hwl-seg-you'));
  const intro = root.querySelector<HTMLElement>('.hwl-intro');
  const motion = !app.reduce;

  /* --- the path, from the layout (the wrapper's own px) ------------------------------------------------------ */

  let path: Path | null = null;
  const centre = (el: Element, r: DOMRect): [number, number] => {
    const b = el.getBoundingClientRect();
    return [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top];
  };
  const measure = (): Path => {
    const r = root.getBoundingClientRect();
    const h = head.getBoundingClientRect();
    const x0 = h.left + h.width / 2 - r.left;
    // the sphere waits on the head of the rail: its top on the horizon
    const y0 = h.top - r.top + ball.offsetHeight / 2;
    const s = stops.map((st) => centre(st, r));
    const last = s[s.length - 1];
    const l = centre(land, r);
    const e = centre(end, r);
    const pts: [number, number][] = [
      [x0, y0],
      [x0, last[1]],
      [l[0], l[1]],
      [e[0], e[1]],
    ];
    return { pts, stops: s.map((p) => p[1]), hand: l[1], end: e[1] };
  };

  /** the client's dots on one grid from the horizon down (a piece's own pattern starts at its top) */
  const dots = () => {
    const top = head.getBoundingClientRect().top;
    const pitch = (el: Element, pseudo?: string) => parseFloat(getComputedStyle(el, pseudo).backgroundSize.split(' ')[1] ?? '') || 0;
    const set = (host: HTMLElement, y: number, p: number) => {
      if (p > 0) host.style.setProperty('--dot-off', `${(((y - top) % p) + p) % p}px`);
    };
    dotted.forEach((d) => set(d, d.getBoundingClientRect().top, pitch(d)));
    if (intro) set(intro, intro.getBoundingClientRect().top, pitch(intro, '::after'));
  };

  /** the sphere's place for a height on the line (the path goes down monotonically) */
  const at = (p: Path, y: number): [number, number] => {
    const yy = Math.min(p.end, Math.max(p.pts[0][1], y));
    for (let i = 1; i < p.pts.length; i++) {
      const [x0, y0] = p.pts[i - 1];
      const [x1, y1] = p.pts[i];
      if (yy <= y1 || i === p.pts.length - 1) {
        const k = y1 === y0 ? 1 : Math.min(1, Math.max(0, (yy - y0) / (y1 - y0)));
        return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
      }
    }
    return p.pts[p.pts.length - 1];
  };

  /* --- the states (each once) ---------------------------------------------------------------------------- */

  const reached = phases.map(() => false);
  let handed = false;
  let arrived = false;

  const reveal = (i: number, instant: boolean) => {
    if (reached[i]) return;
    reached[i] = true;
    const ph = phases[i];
    ph.classList.add('is-reached');
    if (instant || !motion) return;
    const docs = Array.from(ph.querySelectorAll<HTMLElement>('[data-hwl-doc]'));
    scope.gsap(() => {
      // printed one after another: each comes in from its left edge (nothing of it stood there before)
      gsap.fromTo(docs, { opacity: 0, clipPath: 'inset(0% 100% 0% 0%)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'power2.out', stagger: 0.12, delay: 0.1, clearProps: 'clipPath,opacity' });
    });
  };

  let y = -1; // the sphere's height on the line
  const go = (target: number, instant = false) => {
    if (!path) return;
    const next = Math.min(path.end, Math.max(path.pts[0][1], target));
    // (Lenis's smoothing creeps on by fractions of a pixel for seconds after the page has stopped: under 0.2 px the
    // sphere stays where it is, so it settles when the page does)
    if (!instant && Math.abs(next - y) < 0.2) return;
    y = next;
    const [x, yy] = at(path, y);
    gsap.set(ball, { x, y: yy });
    path.stops.forEach((s, i) => y >= s - 1 && reveal(i, instant));
    if (!handed && y >= path.hand - 1) {
      handed = true;
      root.classList.add('is-handed');
    }
    if (!arrived && y >= path.end - 1) {
      arrived = true;
      root.classList.add('is-arrived');
    }
  };

  // the beats only while their part is seen
  const live = scope.observe(new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.target === hero) root.classList.toggle('is-live-hero', e.isIntersecting);
      else root.classList.toggle('is-live', e.isIntersecting);
    });
  }));
  live.observe(hero);
  live.observe(root.querySelector('.hwl-phases')!);

  scope.add(() => {
    ball.classList.remove('is-placed');
    gsap.set(ball, { clearProps: 'transform' });
    root.classList.remove('is-armed', 'is-handed', 'is-arrived', 'is-live', 'is-live-hero');
    phases.forEach((p) => p.classList.remove('is-reached'));
  });

  const scrollNow = () => (app.lenis ? app.lenis.animatedScroll : window.scrollY);
  let top = 0; // the wrapper's top on the page
  let hold = 0.44; // the height on the screen the sphere keeps to (a fraction of it)
  const follow = (s = scrollNow(), instant = false) => {
    if (!path) return;
    go(s + window.innerHeight * hold - top, instant);
  };
  const layout = () => {
    path = measure();
    top = root.getBoundingClientRect().top + window.scrollY;
    // where the sphere waits at the head, as the page opens: it keeps to that height (within reason) from there on
    hold = Math.min(0.5, Math.max(0.3, (top + path.pts[0][1]) / window.innerHeight));
    dots();
    if (!motion) {
      go(path.end, true);
      return;
    }
    // (a page opened below a phase: what the sphere has passed stands as it ends)
    follow(scrollNow(), y < 0);
  };

  if (motion) root.classList.add('is-armed');
  layout();
  ball.classList.add('is-placed');

  if (motion) {
    if (app.lenis) {
      const lenis = app.lenis;
      scope.add(lenis.on('scroll', () => follow(lenis.animatedScroll)));
    } else scope.on(window, 'scroll', () => follow(), { passive: true });
  }
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    layout();
  });
  document.fonts?.ready.then(scope.guard(layout));

  /* --- the opening -------------------------------------------------------------------------------------------- */

  if (motion) {
    scope.gsap(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      if (horizon) tl.fromTo(horizon, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut', clearProps: 'transform' }, 0);
      if (title) tl.fromTo(title, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1, clearProps: 'opacity,transform' }, 0.08);
      if (lead) tl.fromTo(lead, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, clearProps: 'opacity,transform' }, 0.22);
      if (bloom) tl.fromTo(bloom, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'power2.out', clearProps: 'opacity' }, 0.35);
      tl.fromTo(heads, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 1.1, ease: 'power2.inOut', stagger: 0.08, clearProps: 'transform' }, 0.45);
      tl.fromTo(names, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, clearProps: 'opacity,transform' }, 0.6);
      // the sphere sets on the head of the rail as the lanes run down
      // (its scale is left at 1, not cleared: clearing a transform part would clear its place on the line too)
      tl.fromTo(ball, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', clearProps: 'opacity' }, 0.7);
      if (cadence) tl.fromTo(cadence, { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.7, clearProps: 'opacity,transform' }, 1.15);
    });
  }

  if (debug()) {
    (window as unknown as { __hwl: unknown }).__hwl = { y: () => y, path: () => path, hold: () => hold, reached: () => reached.slice(), handed: () => handed, arrived: () => arrived };
    scope.add(() => delete (window as unknown as { __hwl?: unknown }).__hwl);
  }
}
