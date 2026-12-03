/**
 * Our Delivery Model (components/home/DeliveryModel.astro, TASARIM.md §8.5): “handover”. The sphere rides the line
 * with the visitor's own scrolling (the page never stops; when the visitor stops it stops, scrolling back takes it
 * back). Every word on the line stands faded until the sphere brings light to it: the phase it is in is lit, and
 * the phase it leaves fades back with the others. As it reaches a stop (a checkpoint), a ring of light leaves the
 * stop, the stop fills and that phase lights: its name, then its sentence, then its deliverables one by one. The
 * first stop's ring is the start: the sphere's own light comes up as it sets off. When it comes down onto the
 * team's lane, TT's rail behind it dims and the team's lane turns solid and lit and starts to beat at the site's
 * tempo: the system now works on the team's side. The sphere stops at the end, where the arrival sentence lights.
 * Every state follows the sphere both ways (a few px of hysteresis at each mark, so a hand resting on a stop does
 * not flicker it); the rings play only going forward.
 * Wide (≥ 1280 px): the journey runs from the team's lane coming into the screen (the whole route in view) to the
 * line's middle reaching the middle of the screen. Narrow: the sphere keeps to one height on the screen (44 %) and
 * the upright line passes under it.
 * Only the sphere's place is bound to the scroll; every state change plays in time. Reduced motion: it stands as it
 * ends, every word lit. The path is read from the layout (the line is drawn in CSS on the words' grid).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';

const WIDE = '(min-width: 1280px)';
/** wide: the sphere sets off when the team's lane is this far down the screen (the whole route in view) */
const SET_OFF = '98%';
/** wide: the journey's scroll in shares. Each phase along TT's rail gets one (a checkpoint's worth of scroll, the
 *  same for the three); the last phase (the descent and the team's lane) a little more. Along the rail the sphere
 *  keeps one speed; from the fourth stop it quickens down the descent and eases back along the team's lane, so it
 *  arrives at the end at the rail's speed again (no kink in its speed anywhere). */
const SHARES = [1, 1, 1, 1.4];
/** narrow: where on the screen the sphere keeps to */
const HOLD_AT = 0.44;
/** a mark passed is left again only this many px (along the path) before it */
const HYST = 10;

type Path = {
  wide: boolean;
  pts: [number, number][]; // corners, in the line's own px
  cum: number[]; // distance along the path at each corner
  total: number;
  stops: number[]; // distance of each stop
  hand: number; // where the sphere is on the team's lane
};

export function initDelivery(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-dm]');
  const line = root?.querySelector<HTMLElement>('[data-dm-line]');
  const ball = root?.querySelector<HTMLElement>('[data-dm-ball]');
  if (!root || !line || !ball) return;
  const phases = Array.from(line.querySelectorAll<HTMLElement>('[data-dm-phase]'));
  const stops = phases.map((p) => p.querySelector<HTMLElement>('[data-dm-stop]')!);
  const pings = stops.map((s) => s.querySelector<HTMLElement>('[data-dm-ping]'));
  const arrive = line.querySelector<HTMLElement>('[data-dm-arrive]')!;
  const floor = line.querySelector<HTMLElement>('[data-dm-floor]');
  const motion = !app.reduce;

  let path: Path | null = null;
  let d = 0; // the sphere's distance along the path

  /* --- the path, from the layout ---------------------------------------------------------------------- */

  const centre = (el: Element, r: DOMRect) => {
    const b = el.getBoundingClientRect();
    return [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top] as [number, number];
  };

  const measure = (): Path => {
    const wide = window.matchMedia(WIDE).matches;
    const r = line.getBoundingClientRect();
    let pts: [number, number][];
    if (wide) {
      const rail = line.querySelector('[data-dm-rail]')!.getBoundingClientRect();
      const down = line.querySelector('[data-dm-descent]')!.getBoundingClientRect();
      const fl = floor!.getBoundingClientRect();
      const yTop = rail.top + rail.height / 2 - r.top;
      const yBot = fl.top + fl.height / 2 - r.top;
      pts = [
        [rail.left - r.left, yTop],
        [down.left - r.left, yTop],
        [down.right - r.left, yBot],
        [fl.right - r.left, yBot],
      ];
    } else {
      // the tracks: TT's at the stops, the team's one track-gap to the right; the crossing at the last stop
      const s0 = centre(stops[0], r);
      const s3 = centre(stops[3], r);
      const cs = getComputedStyle(line);
      const gapX = (parseFloat(cs.getPropertyValue('--you')) || 40) - (parseFloat(cs.getPropertyValue('--tt')) || 8);
      const a = arrive.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(arrive).fontSize) || 18;
      const yEnd = a.top - r.top + 10 + fs * 0.75;
      pts = [
        [s0[0], s0[1]],
        [s3[0], s3[1]],
        [s3[0] + gapX, s3[1] + gapX * 1.0212],
        [s3[0] + gapX, yEnd],
      ];
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1];
    // a stop's distance: wide, along TT's rail (its x); narrow, down TT's track (its y)
    const stopD = stops.map((s, i) => {
      const c = centre(s, r);
      return i === 3 ? cum[1] : Math.max(0, wide ? c[0] - pts[0][0] : c[1] - pts[0][1]);
    });
    return { wide, pts, cum, total, stops: stopD, hand: cum[2] };
  };

  /** wide: the scroll's progress over the journey (0–1) to the sphere's distance along the path (see SHARES).
   *  The three rail phases are straight runs; the last is a Hermite curve that leaves the fourth stop at the rail's
   *  speed and arrives at the end at that speed (monotone: its end slopes are well under three times its mean) */
  const along = (p: Path, u: number) => {
    const sum = SHARES.reduce((a, b) => a + b, 0);
    let u0 = 0;
    for (let i = 0; i < 3; i++) {
      const w = SHARES[i] / sum;
      if (u <= u0 + w) return p.stops[i] + ((p.stops[i + 1] - p.stops[i]) * Math.max(0, u - u0)) / w;
      u0 += w;
    }
    const w = 1 - u0;
    const t = Math.min(1, (u - u0) / w);
    const span = p.total - p.stops[3];
    const v = Math.min((p.stops[3] - p.stops[2]) / (SHARES[2] / sum), (2.9 * span) / w); // the rail's speed
    const m = v * w; // as the curve's end slopes, over its own interval
    const t2 = t * t;
    const t3 = t2 * t;
    return p.stops[3] + (t3 - 2 * t2 + t) * m + (-2 * t3 + 3 * t2) * span + (t3 - t2) * m;
  };

  const at = (p: Path, dist: number): [number, number] => {
    const t = Math.min(p.total, Math.max(0, dist));
    for (let i = 1; i < p.pts.length; i++) {
      if (t <= p.cum[i] || i === p.pts.length - 1) {
        const seg = p.cum[i] - p.cum[i - 1] || 1;
        const k = Math.min(1, Math.max(0, (t - p.cum[i - 1]) / seg));
        return [p.pts[i - 1][0] + (p.pts[i][0] - p.pts[i - 1][0]) * k, p.pts[i - 1][1] + (p.pts[i][1] - p.pts[i - 1][1]) * k];
      }
    }
    return p.pts[p.pts.length - 1];
  };

  /* --- the states: where the sphere is, each change played in time ------------------------------------------ */

  let started = false; // the sphere has left the first stop
  let active = -1; // the phase it is in (-1: not set off)
  const reached = phases.map(() => false);
  let handed = false;
  let arrived = false;
  const rang = phases.map(() => -1e9);

  /** a mark passed (with hysteresis: once passed, it is left only HYST px before it) */
  const past = (was: boolean, mark: number) => d >= mark - 1 - (was ? HYST : 0);

  /** the checkpoint: a ring of light leaves the stop and the stop's fill settles (forward only, once a moment) */
  const ring = (i: number) => {
    const now = performance.now();
    if (now - rang[i] < 500) return;
    rang[i] = now;
    // it comes up out of the sphere's edge in a few frames (no flash), widens and fades where the stop is
    pings[i]?.animate(
      [
        { transform: 'scale(0.9)', opacity: 0 },
        { transform: 'scale(1.1)', opacity: 0.95, offset: 0.14 },
        { transform: 'scale(1.5)', opacity: 0.48, offset: 0.42 },
        { transform: 'scale(2.05)', opacity: 0 },
      ],
      { duration: 1050, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
    );
    stops[i].animate([{ transform: 'scale(0.55)' }, { transform: 'scale(1.18)', offset: 0.45 }, { transform: 'scale(1)' }], {
      duration: 520,
      easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
    });
  };

  /** states set without playing (the first placement: a page opened with the sphere already on its way) */
  const still = () => {
    line.classList.add('is-instant');
    scope.frame(() => scope.frame(() => line.classList.remove('is-instant')));
  };

  /** how the sphere came to be where it is: the visitor's scrolling ('scroll': the rings play), the page laid out
   *  again ('layout': placed anew, the states still change in time, no rings), or the first placement ('still':
   *  every state set without playing) */
  type How = 'scroll' | 'layout' | 'still';

  const update = (how: How) => {
    const p = path!;
    started = started ? d > 0.5 : d > 2;
    reached.forEach((was, i) => {
      reached[i] = started && (i === 0 || past(was, p.stops[i]));
    });
    const now = reached.lastIndexOf(true);
    handed = past(handed, p.hand);
    arrived = past(arrived, p.total);
    if (how === 'still') still();
    line.classList.toggle('is-started', started);
    line.classList.toggle('is-handed', handed);
    line.classList.toggle('is-arrived', arrived);
    phases.forEach((ph, i) => {
      ph.classList.toggle('is-reached', reached[i]);
      ph.classList.toggle('is-active', i === now);
    });
    if (now !== active) {
      // going forward (also over several stops at once): the ring at the stop it has just reached
      if (now > active && now >= 0 && how === 'scroll') ring(now);
      active = now;
    }
  };

  /** the sphere at distance `dist` */
  let placed = false;
  const go = (dist: number, how: How = 'scroll') => {
    if (!path) return;
    const next = Math.min(path.total, Math.max(0, dist));
    // nothing to write while the sphere stands (above or below the journey, the page scrolls on elsewhere)
    if (placed && how === 'scroll' && Math.abs(next - d) < 0.005) return;
    placed = true;
    d = next;
    const [x, y] = at(path, d);
    gsap.set(ball, { x, y });
    update(how);
  };

  /* --- the journey -------------------------------------------------------------------------------------- */

  ball.classList.add('is-free');
  scope.add(() => {
    ball.classList.remove('is-free');
    gsap.set(ball, { clearProps: 'transform' });
    line.classList.remove('is-armed', 'is-started', 'is-handed', 'is-arrived', 'is-instant');
    phases.forEach((p) => p.classList.remove('is-reached', 'is-active'));
    root.classList.remove('is-live');
  });

  // the beats run only while the section is seen
  const live = scope.observe(new IntersectionObserver((entries) => root.classList.toggle('is-live', entries.some((e) => e.isIntersecting))));
  live.observe(root);

  if (!motion) {
    // as it ends: the sphere at the end of the team's lane, everything resolved
    const place = () => {
      path = measure();
      go(path.total, 'still');
    };
    place();
    scope.on(window, 'resize', place);
    document.fonts?.ready.then(scope.guard(place));
    return;
  }

  // armed without playing: the words go to their faded state at once (the first placement below sets the rest)
  still();
  line.classList.add('is-armed');
  path = measure();

  // the scroll as the page is drawn: Lenis's own (fractional) position while it smooths the wheel, else the page's.
  // (The page lands on whole pixels; the sphere goes faster than the page, so whole-pixel steps would make it tick
  // at the end of every wheel movement.)
  const scrollNow = () => (app.lenis ? app.lenis.animatedScroll : window.scrollY);
  let lineTop = 0; // the line's top on the page

  /** wide: the scroll's progress over the journey; narrow: where the sphere's screen height meets the line */
  const fromScroll = (s = scrollNow()) => {
    if (!path || !st) return 0;
    if (path.wide) return along(path, Math.min(1, Math.max(0, (s - st.start) / Math.max(1, st.end - st.start))));
    const y = s + window.innerHeight * HOLD_AT - lineTop; // the sphere's height, in the line's own px
    // the path goes down monotonically: find the distance whose point is at that height
    const p = path;
    if (y <= p.pts[0][1]) return 0;
    for (let i = 1; i < p.pts.length; i++) {
      const [, y0] = p.pts[i - 1];
      const [, y1] = p.pts[i];
      if (y <= y1 || i === p.pts.length - 1) {
        const k = y1 === y0 ? 1 : Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
        return p.cum[i - 1] + (p.cum[i] - p.cum[i - 1]) * k;
      }
    }
    return p.total;
  };

  let st: ScrollTrigger | undefined;
  const remeasure = () => {
    path = measure();
    lineTop = line.getBoundingClientRect().top + window.scrollY;
  };
  const build = () => {
    st?.kill();
    remeasure();
    const wide = path!.wide;
    st = ScrollTrigger.create({
      // wide: from the team's lane coming into the screen (the whole route in view) to the line's middle at the
      // middle of the screen; narrow: as long as any of it is on the screen (the sphere keeps to its height)
      trigger: wide ? floor! : line,
      start: wide ? `center ${SET_OFF}` : 'top bottom',
      endTrigger: line,
      end: wide ? 'center 52%' : 'bottom top',
      // with Lenis the sphere follows Lenis's own scroll event (below), not the page's whole pixels
      onUpdate: app.lenis ? undefined : () => go(fromScroll()),
      onRefresh: () => {
        remeasure();
        go(fromScroll(), 'layout');
      },
    });
    // a page opened (or returned to) below the section: what the sphere has passed stands as it ends
    go(fromScroll(), 'still');
  };
  scope.gsap(build);
  if (app.lenis) {
    const lenis = app.lenis;
    const off = lenis.on('scroll', () => go(fromScroll(lenis.animatedScroll)));
    scope.add(off);
  }

  let wideNow = path.wide;
  scope.on(window, 'resize', () => {
    const w = window.matchMedia(WIDE).matches;
    if (w !== wideNow) {
      wideNow = w;
      scope.gsap(build);
    }
  });
  document.fonts?.ready.then(scope.guard(() => ScrollTrigger.refresh()));
  scope.add(() => st?.kill());

  if (debug()) {
    (window as unknown as { __dm: unknown }).__dm = {
      d: () => d,
      path: () => path,
      started: () => started,
      active: () => active,
      reached: () => reached.slice(),
      handed: () => handed,
      arrived: () => arrived,
      journey: () => (st ? { start: st.start, end: st.end } : null),
      // wide: the page position at which the sphere is `dist` along its path (for the review tools)
      scrollFor: (dist: number) => {
        if (!path || !st || !path.wide) return null;
        let lo = 0;
        let hi = 1;
        for (let k = 0; k < 40; k++) {
          const mid = (lo + hi) / 2;
          if (along(path, mid) < dist) lo = mid;
          else hi = mid;
        }
        return st.start + ((lo + hi) / 2) * (st.end - st.start);
      },
    };
    scope.add(() => delete (window as unknown as { __dm?: unknown }).__dm);
  }
}
