/**
 * Our Services, the shelf (components/home/OurServices.astro, TASARIM.md §8.4): “into the slot”.
 * As the rack comes into view the six compartments slide up into it from below its base, one after another; as each
 * seats a short light runs along its top edge; then the compartment the visitor's choice in Who We Help points to
 * opens (the first service that audience is sent to; the others it is sent to have their top edges lit). Opening
 * one (pointer resting on it, click or tap, arrow keys, Home/End): its neighbours draw aside and it widens like a
 * drawer (its words laid out at the open width from the start); the one that closes gives its object back to dots
 * at once; as the drawer is open the new object resolves out of its dots behind the light's line and plays its
 * signature once, then lives in its calm loop (objects/canvas.ts). A new opening never waits. It never turns by
 * itself, and stays open when the pointer leaves.
 * One canvas (the rack's) draws the open compartment's object; the closed ones' slots wait off the canvas, and their
 * dots are pictures in CSS. Until the visitor opens one, the shelf follows the choice in Who We Help (`who:choose`).
 * Reduced motion: no slide, no drawer; the objects stand complete.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';
import { createObjectCanvas, type ObjectCanvas } from '../objects/canvas';

const WIDE = '(min-width: 1100px)';
/** s: the drawer (shelf.css transition), and when the new object starts to resolve (the drawer nearly open: the
 *  canvas lies over the whole rack, so an object drawn earlier would reach over the narrowing neighbours) */
const T = { drawer: 0.62, objectAt: 0.5, slide: 0.72, slideGap: 0.08, glint: 0.42, hover: 70 };

/** the approved settling curve's relative (TASARIM.md §4.1): smootherstep of t^0.75 */
const settle = (t: number) => {
  const x = Math.pow(Math.min(1, Math.max(0, t)), 0.75);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export function initShelf(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-shelf]');
  const rack = root?.querySelector<HTMLElement>('[data-shelf-rack]');
  if (!root || !rack) return;
  const bays = Array.from(rack.querySelectorAll<HTMLElement>('[data-shelf-bay]'));
  const tabs = bays.map((b) => b.querySelector<HTMLButtonElement>('[data-shelf-tab]')!);
  const slots = bays.map((b) => b.querySelector<HTMLElement>('[data-obj-slot]')!);
  const glints = bays.map((b) => b.querySelector<HTMLElement>('.shelf-glint')!);
  const panels = bays.map((b) => b.querySelector<HTMLElement>('[data-shelf-panel]')!);
  const motion = !app.reduce;
  const wideNow = () => window.matchMedia(WIDE).matches;

  let open = -1;
  let touched = false; // the visitor has opened one: the shelf no longer follows Who We Help
  let seated = false; // the compartments are in the rack (the entrance has played)
  let canvas: ObjectCanvas | null = null;
  let resolveCall: gsap.core.Tween | null = null;

  /** where Who We Help points: the services (by index) of the audience the visitor chose there (the first one until
   *  they choose; the audiences it steps through as the page scrolls are not a choice), the first of them to open */
  const routesNow = (): number[] => {
    const chosen = Number(main.querySelector<HTMLElement>('[data-who]')?.dataset.chosen ?? 0);
    const t = main.querySelectorAll<HTMLElement>('[data-who-tab]')[chosen];
    return (t?.dataset.routes ?? '0').split(' ').filter(Boolean).map(Number);
  };
  let routes = routesNow();

  const light = () => bays.forEach((b, i) => b.classList.toggle('is-on', routes.includes(i)));

  /** narrow: every open plate takes the room of the tallest one (opening one never moves what comes after) */
  const reserve = () => {
    panels.forEach((p) => (p.style.minHeight = ''));
    if (wideNow()) return;
    const was = bays.map((b) => b.classList.contains('is-open'));
    // each panel's own height, laid out as it is when open (synchronously: nothing of it is painted)
    let h = 0;
    bays.forEach((b, i) => {
      bays.forEach((x) => x.classList.toggle('is-open', x === b));
      h = Math.max(h, panels[i].getBoundingClientRect().height);
    });
    bays.forEach((b, i) => b.classList.toggle('is-open', was[i]));
    panels.forEach((p) => (p.style.minHeight = `${h}px`));
  };

  /** the open compartment's object: live (resolving out of its dots), the others standing complete off the canvas */
  const showObject = (i: number, play: boolean) => {
    if (!canvas) return;
    canvas.refresh();
    // (the drawer, or a plate, may still be on its last px: the object is drawn where its compartment is, every frame)
    canvas.follow(T.drawer * 1000 + 100);
    slots.forEach((s, k) => {
      if (k !== i) canvas!.setState(s, 'complete');
    });
    if (i < 0) return;
    canvas.setState(slots[i], 'live');
    if (play) canvas.play(slots[i], 'dots');
  };

  /** open compartment i (its object resolves once the drawer is open); `instant`: as it ends, without playing */
  let plates: gsap.core.Tween | null = null;
  const openAt = (i: number, instant = false) => {
    if (i === open) return;
    const prev = open;
    open = i;
    resolveCall?.kill();
    resolveCall = null;
    // narrow: the plate that opens and the one that closes change height together, on one curve (their sum stays:
    // nothing after the shelf moves); read where they stand before the classes change
    const narrowMove = motion && !instant && !wideNow() && seated;
    // (from where they stand: a plate still moving for the last opening goes on from there, no jump)
    const before = narrowMove ? bays.map((b) => b.getBoundingClientRect().height) : [];
    plates?.kill();
    plates = null;
    if (narrowMove) bays.forEach((b) => (b.style.height = ''));
    bays.forEach((b, k) => b.classList.toggle('is-open', k === i));
    tabs.forEach((t, k) => t.setAttribute('aria-expanded', String(k === i)));
    if (narrowMove) {
      const after = bays.map((b) => b.getBoundingClientRect().height);
      const moving = bays.filter((_, k) => Math.abs(after[k] - before[k]) > 0.5);
      const idx = (el: Element) => bays.indexOf(el as HTMLElement);
      if (moving.length) {
        plates = gsap.fromTo(moving, { height: (_: number, el: Element) => before[idx(el)] }, {
          height: (_: number, el: Element) => after[idx(el)], duration: 0.5, ease: settle, clearProps: 'height', onComplete: () => (plates = null),
        });
      }
    }
    // the one that closes gives its object back at once (its dots come back as the drawer narrows); the one that opens
    // shows nothing until its object resolves (its slot is laid out at the open width from the start: drawn while
    // the drawer opens, the object would stand over the neighbours it pushes aside)
    if (canvas) {
      if (prev >= 0) canvas.setState(slots[prev], 'complete');
      canvas.setState(slots[i], 'hidden');
      canvas.refresh();
    }
    // where the canvas does not draw (no WebGL, its pictures late or its context lost: the stills stand in the slots),
    // the still of the one that opens also waits for the drawer: shown at once it hung below the plate still opening,
    // over the plates under it, and rode up with it (owner, on a phone, 23 Nov 2026)
    slots.forEach((sl) => (sl.style.visibility = ''));
    const still = !rack.classList.contains('objects-ready') || rack.classList.contains('objects-fallback');
    if (!motion || instant) {
      showObject(i, false);
      return;
    }
    if (still) slots[i].style.visibility = 'hidden';
    resolveCall = gsap.delayedCall(T.objectAt, () => {
      resolveCall = null;
      if (still) {
        slots[i].style.visibility = '';
        gsap.fromTo(slots[i], { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out', clearProps: 'opacity' });
      }
      if (open === i) showObject(i, true);
    });
  };

  const choose = (i: number) => {
    touched = true;
    scope.gsap(() => openAt(i));
  };

  /* --- input -------------------------------------------------------------------------------------------- */

  let hoverTimer = 0;
  tabs.forEach((tab, i) => {
    scope.on(tab, 'click', () => choose(i));
    if (app.finePointer) {
      scope.on(bays[i], 'pointerenter', (e) => {
        if ((e as PointerEvent).pointerType !== 'mouse' || !wideNow() || !seated) return;
        window.clearTimeout(hoverTimer);
        hoverTimer = scope.timeout(() => choose(i), T.hover);
      });
      scope.on(bays[i], 'pointerleave', () => window.clearTimeout(hoverTimer));
    }
    scope.on(tab, 'keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      const n = tabs.length;
      const to = k === 'ArrowRight' || k === 'ArrowDown' ? (i + 1) % n : k === 'ArrowLeft' || k === 'ArrowUp' ? (i + n - 1) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      tabs[to].focus();
      choose(to);
    });
  });

  // Who We Help's choice: the matching compartments light; until the visitor has opened one, the first of them opens
  // (only the visitor's own choice: not the audiences Who We Help steps through as the page scrolls)
  scope.on(main, 'who:choose', (e) => {
    const d = (e as CustomEvent).detail as { routes?: number[]; auto?: boolean } | undefined;
    if (d?.auto) return;
    routes = d?.routes ?? routes;
    light();
    if (touched || !routes.length) return;
    if (seated) scope.gsap(() => openAt(routes[0], !inView()));
    else if (open >= 0 && open !== routes[0]) {
      // narrow, before the entrance: the plate that will come open stands open already (unseen, every plate as tall);
      // it changes with the choice (wide: nothing is open yet, the entrance opens the choice's first as it ends)
      open = routes[0];
      bays.forEach((b, k) => b.classList.toggle('is-open', k === open));
      tabs.forEach((t, k) => t.setAttribute('aria-expanded', String(k === open)));
      if (canvas) showObject(open, false);
    }
  });

  const inView = () => {
    const r = rack.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  };

  /* --- the canvas: made when the rack comes within a screen and a half --------------------------------------- */

  const makeCanvas = () => {
    if (canvas) return;
    canvas = createObjectCanvas(rack, scope, { reduce: app.reduce, finePointer: app.finePointer });
    if (/[?&]hud\b/.test(location.search)) (window as unknown as { __shelfStage?: unknown }).__shelfStage = canvas?.stage; /* TEMP-HUD */
    if (open >= 0) showObject(open, false);
  };
  whenNear(scope, rack, makeCanvas, '0px 0px 150% 0px');

  /* --- layout --------------------------------------------------------------------------------------------- */

  reserve();
  light();
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    reserve();
    canvas?.refresh();
  });
  document.fonts?.ready.then(scope.guard(() => {
    reserve();
    canvas?.refresh();
  }));
  scope.add(() => {
    resolveCall?.kill();
    plates?.kill();
    bays.forEach((b) => (b.style.height = ''));
    panels.forEach((p) => (p.style.minHeight = ''));
    bays.forEach((b, i) => {
      b.classList.toggle('is-open', i === 0);
      b.classList.remove('is-on');
    });
    tabs.forEach((t, i) => t.setAttribute('aria-expanded', String(i === 0)));
  });

  /* --- the entrance -------------------------------------------------------------------------------------- */

  const first = () => routes[0] ?? 0;
  if (!motion) {
    seated = true;
    openAt(first(), true);
  } else {
    // waiting. Wide: all closed, below the rack's base (out of sight: the rack clips them). Narrow: the plate that
    // will be open is open already (the shelf keeps its height from the first frame), the plates come up into place
    const wide = wideNow();
    const target = first();
    if (wide) {
      bays.forEach((b) => b.classList.remove('is-open'));
      tabs.forEach((t) => t.setAttribute('aria-expanded', 'false'));
      gsap.set(bays, { yPercent: 104 });
    } else {
      open = target;
      bays.forEach((b, k) => b.classList.toggle('is-open', k === target));
      tabs.forEach((t, k) => t.setAttribute('aria-expanded', String(k === target)));
      gsap.set(bays, { opacity: 0, y: 24 });
    }
    whenNear(scope, rack, () => {
      const tl = gsap.timeline();
      bays.forEach((b, i) => {
        const at = i * T.slideGap;
        if (wide) tl.to(b, { yPercent: 0, duration: T.slide, ease: settle, clearProps: 'transform' }, at);
        else tl.to(b, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'opacity,transform' }, at);
        // as it seats, a light runs along its top edge
        tl.fromTo(glints[i], { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: T.glint, ease: 'power2.out' }, at + T.slide * (wide ? 0.62 : 0.4));
        tl.to(glints[i], { opacity: 0, duration: 0.5, ease: 'power1.in' }, at + T.slide * (wide ? 0.62 : 0.4) + T.glint);
      });
      // the chosen one opens as the last seats (narrow: it is open; its object resolves); chosen as it opens, so a
      // choice made in Who We Help before the shelf came into view counts
      tl.add(() => {
        seated = true;
        if (wide) openAt(first());
        else showObject(open, true);
      }, (bays.length - 1) * T.slideGap + T.slide * 0.7);
    });
  }

  if (debug()) {
    (window as unknown as { __shelf: unknown }).__shelf = {
      open: () => open,
      choose: (i: number) => choose(i),
      seated: () => seated,
      canvas: () => !!canvas,
      status: () => (canvas && open >= 0 ? canvas.status(slots[open]) : null),
    };
    scope.add(() => delete (window as unknown as { __shelf?: unknown }).__shelf);
  }
}
