/**
 * Home page choreography.
 *  1. Signal lock: the emblem acquires its signal in three attempts and locks on the fourth.
 *  2. The locked emblem glides into the header and builds it (wordmark, items, call to action).
 *  3. Its residue streams to the corner points of the structure; the hero assembles:
 *     guides → headline → copy → wireframe → surfaces → rails → sphere → labels.
 *  4. Afterwards everything idles on one shared tempo; scrolling opens the dawn.
 * Content never waits for the animation: it is in the DOM from the first byte and any
 * scroll, key or tap finishes the sequence instantly.
 *
 * Set up per page (scripts/pages/home.ts, onPage): everything here runs inside the page's Scope, so leaving the
 * page for another one (Astro's ClientRouter) tears it all down: tweens, ScrollTriggers, listeners, the opening's
 * layers, the second section's stage. Coming back from another page plays the short build (Base.astro).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type Lenis from 'lenis';
import type { Scope } from './core/scope';
import { createIntro, createParticles } from './intro';
import { initExecution } from './execution';
import { initDawnGrid } from './dawn-grid';
import '../styles/intro.css';

type Ctx = { lenis: Lenis | null; reduce: boolean; finePointer: boolean };

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

function gather(hero: HTMLElement) {
  const header = $('[data-header]')!;
  return {
    hero,
    header,
    hdrEmblem: $('.hdr-brand .logo-emblem', header) as unknown as SVGSVGElement,
    hdrGlyphs: $$<SVGPathElement>('.hdr-brand .logo-wordmark path', header),
    hdrLinks: $$('.hdr-nav-list > li', header),
    hdrCta: $('[data-hdr-cta]', header)!,
    hdrMenuBtn: $('[data-menu-btn]', header)!,
    copy: $('[data-hero-copy]', hero)!,
    title: $('[data-hero-title]', hero)!,
    lines: $$('.hero-line', hero),
    lead: $('[data-hero-lead]', hero)!,
    actions: $$('[data-hero-actions] > *', hero),
    structure: $('[data-structure]', hero)!,
    float: $('[data-float]', hero)!,
    slabs: $$<HTMLImageElement>('[data-slab]', hero),
    rails: $$('[data-rail]', hero),
    sockets: $$('[data-socket]', hero),
    sphere: $('[data-sphere]', hero)!,
    glint: $('.st-sphere-glint', hero)!,
    contact: $('[data-contact]', hero)!,
    wires: $$<SVGGElement>('[data-wire-slab]', hero),
    leaders: $$<SVGGElement>('[data-leader]', hero),
    labels: $$('[data-label]', hero),
    horizon: $('[data-horizon]', hero)!,
    horizonInner: $('[data-horizon-inner]', hero)!,
    guideV: $('[data-guide="v"]', hero)!,
    guideH: $('[data-guide="h"]', hero)!,
  };
}
type Els = ReturnType<typeof gather>;

/** run the edge light once around a primary button */
function charge(el?: Element) {
  if (!el) return;
  el.classList.remove('is-charged');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('is-charged');
  window.setTimeout(() => el.classList.remove('is-charged'), 1300);
}

function waitForFonts(max: number) {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts) return Promise.resolve();
  return Promise.race([fonts.ready.then(() => undefined), new Promise<void>((r) => setTimeout(r, max))]);
}

/** runs inside the page's Scope (its gsap.context): what it creates synchronously is reverted on teardown */
export function initHome(ctx: Ctx, main: HTMLElement, scope: Scope) {
  const root = document.documentElement;
  const hero = $('[data-hero]', main);
  if (!hero) return;
  const els = gather(hero);
  const pending = root.classList.contains('intro-pending');
  const quick = root.classList.contains('hero-quick');

  if (ctx.reduce) {
    root.classList.remove('intro-pending', 'hero-quick');
    settle(els, ctx, scope);
  } else {
    waitForFonts(1400).then(
      scope.guard(() => {
        // if the page was very slow to become interactive, do not replay content the visitor already sees
        const atTop = window.scrollY < 40; // a restored scroll position means the visitor is past the opening
        // a slow load: the failsafe (styles/hero.css, 1.5 s) has begun to show the hero; it is not hidden again to be
        // rebuilt, it stays as the visitor sees it (site/DEVIR.md §15)
        const shown = (pending || quick) && parseFloat(getComputedStyle(els.title).opacity) > 0.02;
        if (shown) settle(els, ctx, scope);
        else if (pending && atTop && performance.now() < 3400) playIntro(els, ctx, scope);
        else if (pending || quick) playQuick(els, ctx, scope);
        else settle(els, ctx, scope);
      }),
    );
  }
  initScrollScenes(els, ctx, main);
  initExecution(ctx, main, scope);
  scope.add(initDawnGrid(ctx, main));
  initTitleScan(ctx, main, scope);
  scope.add(() => {
    root.classList.remove('intro-pending', 'hero-quick');
    delete (window as unknown as { __tt?: unknown }).__tt;
  });
}

/* ------------------------------------------------------------------------------------- */
/*  shared pieces                                                                        */
/* ------------------------------------------------------------------------------------- */

/**
 * The headline resolves word by word. A word keeps its own kerning and has no break opportunity
 * inside it, so the lines during the build are exactly the lines after it: reverting the split
 * at the end moves nothing. The “tightening” is done with transforms, never with letter-spacing,
 * so nothing reflows while it plays.
 */
function splitHeadline(els: Els) {
  return SplitText.create(els.lines, { type: 'words', wordsClass: 'hw', aria: 'auto' });
}

const lineWords = (split: SplitText, line: Element) => split.words.filter((w) => line.contains(w));

function hideHeroForBuild(els: Els, split: SplitText, leadSplit: SplitText) {
  const fs = parseFloat(getComputedStyle(els.title).fontSize) || 64;
  els.lines.forEach((line) => {
    gsap.set(lineWords(split, line), { opacity: 0, yPercent: 18, filter: 'blur(12px)', x: (i: number) => i * fs * 0.09 });
  });
  gsap.set(leadSplit.lines, { yPercent: 110 });
  gsap.set(els.actions, { opacity: 0, y: 16 });
  gsap.set(els.slabs, { '--rv': '-18%' });
  els.slabs.forEach((s) => s.classList.add('is-revealing'));
  gsap.set(els.wires, { opacity: 1 });
  els.wires.forEach((w) => {
    gsap.set($$('line', w), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set($$('circle', w), { scale: 0, transformOrigin: '50% 50%' });
  });
  gsap.set(els.rails, { scaleY: 0 });
  gsap.set(els.sockets, { opacity: 0, scale: 0.4 });
  gsap.set(els.sphere, { opacity: 0, yPercent: -55 });
  gsap.set(els.contact, { opacity: 0, scale: 0.5 });
  els.leaders.forEach((l) => {
    gsap.set($('line', l), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set($('circle', l), { scale: 0, transformOrigin: '50% 50%' });
  });
  gsap.set(els.labels, { opacity: 0, x: -10 });
  gsap.set(els.horizon, { opacity: 0, scaleY: 0.35 });
  gsap.set([els.guideV, els.guideH], { opacity: 0 });
  gsap.set(els.guideV, { scaleY: 0, transformOrigin: '50% 50%' });
  gsap.set(els.guideH, { scaleX: 0, transformOrigin: '0% 50%' });
}

/** the build of the hero, as a timeline that starts at 0 */
function buildTimeline(els: Els, split: SplitText, leadSplit: SplitText, cornerArrivals: number[] | null, pace = 1, textDelay = 0) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  const P = (t: number) => t * pace;

  // dawn light rises behind the structure
  tl.to(els.horizon, { opacity: 1, scaleY: 1, duration: 2.6 * pace, ease: 'power2.out' }, 0);

  // construction guides: drawn, then left as a whisper
  tl.to([els.guideV, els.guideH], { opacity: 0.4, duration: 0.3 }, P(0.0))
    .to(els.guideV, { scaleY: 1, duration: 1.1 * pace, ease: 'expo.inOut' }, P(0.0))
    .to(els.guideH, { scaleX: 1, duration: 1.1 * pace, ease: 'expo.inOut' }, P(0.12))
    .to([els.guideV, els.guideH], { opacity: 0.05, duration: 1.2, ease: 'power2.out' }, P(1.9));

  // headline: each word comes into focus while the line closes up into place
  els.lines.forEach((line, i) => {
    tl.to(lineWords(split, line), { opacity: 1, yPercent: 0, x: 0, filter: 'blur(0px)', duration: 1.3, stagger: 0.085 * pace }, textDelay + P(0.3 + i * 0.22));
  });

  tl.to(leadSplit.lines, { yPercent: 0, duration: 1.05, stagger: 0.09 }, textDelay + P(0.85))
    .to(els.actions, { opacity: 1, y: 0, duration: 1, stagger: 0.09 }, textDelay + P(1.1))
    .add(() => charge(els.actions[0]), textDelay + P(1.9));

  // structure: wireframe → surfaces, slab by slab, bottom to top
  const slabStart = (k: number) => {
    if (cornerArrivals) {
      const own = cornerArrivals.slice(k * 7, k * 7 + 7);
      return Math.max(...own) - 0.15;
    }
    return P(0.45 + k * 0.22);
  };
  els.wires.forEach((w, k) => {
    const t0 = slabStart(k);
    const lines = $$('line', w);
    const dots = $$('circle', w);
    if (!cornerArrivals) tl.to(dots, { scale: 1, duration: 0.4, stagger: 0.02, ease: 'back.out(3)' }, t0 - 0.2);
    tl.to(lines, { strokeDashoffset: 0, duration: 0.5 * pace, stagger: 0.025 * pace, ease: 'power2.inOut', autoRound: false }, t0)
      .to(els.slabs[k], { '--rv': '100%', duration: 1.05 * pace, ease: 'power2.inOut' }, t0 + 0.28 * pace)
      .to(w, { opacity: 0, duration: 0.7, ease: 'power2.out' }, t0 + 0.75 * pace)
      .to($('line', els.leaders[k]), { strokeDashoffset: 0, duration: 0.7, ease: 'expo.inOut', autoRound: false }, t0 + 0.6 * pace)
      .to($('circle', els.leaders[k]), { scale: 1, duration: 0.5, ease: 'back.out(3)' }, t0 + 1.1 * pace)
      .to(els.labels[k], { opacity: 1, x: 0, duration: 0.9 }, t0 + 0.95 * pace);
    if (k > 0) {
      tl.to(els.sockets[k - 1], { opacity: 1, scale: 1, duration: 0.8 }, t0 + 0.5 * pace)
        .to(els.rails[k - 1], { scaleY: 1, duration: 0.85, ease: 'expo.inOut' }, t0 + 0.55 * pace);
    }
  });
  const top = slabStart(2) + 0.9 * pace;
  tl.to(els.sphere, { opacity: 1, duration: 0.5, ease: 'power1.out' }, top)
    .to(els.sphere, { yPercent: 0, duration: 1.15, ease: 'expo.out' }, top)
    .to(els.contact, { opacity: 1, scale: 1, duration: 0.9, ease: 'power2.out' }, top + 0.25)
    .fromTo(els.glint, { opacity: 0, backgroundPosition: '160% 0' }, { opacity: 1, backgroundPosition: '-60% 0', duration: 1.1, ease: 'power2.inOut' }, top + 0.55)
    .to(els.glint, { opacity: 0, duration: 0.4 }, top + 1.35);

  // hand the text back to the browser (kerning, selection, reflow) once nothing moves any more
  tl.add(() => {
    els.slabs.forEach((s) => s.classList.remove('is-revealing'));
    split.revert();
    leadSplit.revert();
  });
  return tl;
}

/* ------------------------------------------------------------------------------------- */
/*  1. full opening                                                                      */
/* ------------------------------------------------------------------------------------- */

function playIntro(els: Els, ctx: Ctx, scope: Scope) {
  const root = document.documentElement;
  // once seen (even partly), the opening does not play again in this session
  try {
    sessionStorage.setItem('tt-intro', '1');
  } catch {}
  const intro = createIntro(window.innerWidth < 640 ? 7 : 12);
  document.body.appendChild(intro.host);
  const trace = document.createElement('div');
  trace.className = 'intro-trace';
  document.body.appendChild(trace);
  // the opening's layers live on <body>, outside the page: they go with it if the visitor leaves mid-opening
  scope.add(() => {
    intro.host.remove();
    trace.remove();
  });

  const split = splitHeadline(els);
  const leadSplit = SplitText.create(els.lead, { type: 'lines', mask: 'lines', aria: 'auto' });

  // header pieces start hidden: the emblem will build them
  gsap.set(els.hdrEmblem, { opacity: 0 });
  gsap.set(els.hdrGlyphs, { opacity: 0, x: -10 });
  gsap.set(els.hdrLinks, { opacity: 0, y: -8 });
  gsap.set(els.hdrCta, { opacity: 0, clipPath: 'inset(0% 100% 0% 0%)' });
  gsap.set(els.hdrMenuBtn, { opacity: 0 });
  hideHeroForBuild(els, split, leadSplit);
  gsap.set(intro.wrap, { xPercent: 0, yPercent: -50, opacity: 0 });
  gsap.set(intro.field, { opacity: 0 });
  gsap.set(trace, { scaleX: 0, opacity: 0 });
  root.classList.remove('intro-pending');

  const mobile = window.innerWidth < 640;
  const master = gsap.timeline({ paused: true });

  /* 1 · signal lock ---------------------------------------------------------------- */
  const attempts = mobile
    ? [ { s: 0.06, e: 0.36, a: 0.9 }, { s: 0.46, e: 0.62, a: 0.4 } ]
    : [ { s: 0.06, e: 0.34, a: 1 }, { s: 0.42, e: 0.6, a: 0.55 }, { s: 0.67, e: 0.79, a: 0.24 } ];
  const lockAt = mobile ? 0.7 : 0.86;
  const holdAmount = [0.34, 0.18, 0.08];
  const signal = { t: 0 };
  const amountAt = (t: number) => {
    if (t >= lockAt) return 0;
    for (let i = 0; i < attempts.length; i++) {
      const a = attempts[i];
      if (t >= a.s && t < a.e) return a.a * (1 - 0.6 * ((t - a.s) / (a.e - a.s)));
      if (t < a.s) return i === 0 ? 1 : holdAmount[i - 1];
    }
    return holdAmount[attempts.length - 1];
  };
  let lastStep = -1;
  master.to(intro.wrap, { opacity: 1, duration: 0.12, ease: 'none' }, 0.04)
    .to(intro.field, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0)
    .to(signal, {
      t: lockAt + 0.02,
      duration: lockAt + 0.02,
      ease: 'none',
      onUpdate: () => {
        const t = signal.t;
        const inAttempt = attempts.some((a) => t >= a.s && t < a.e);
        // digital cadence: new pattern every ~42 ms inside an attempt, frozen while holding
        const step = inAttempt ? Math.floor(t * 24) : 1000 + attempts.findIndex((a) => t < a.s);
        const amount = amountAt(t);
        if (step !== lastStep || amount === 0) {
          intro.glitch(step, amount);
          lastStep = step;
        }
      },
    }, 0)
    // the lock: one frame, then a light runs through the seam
    .fromTo(intro.wrap, { scale: 1.035 }, { scale: 1, duration: 0.7, ease: 'expo.out' }, lockAt)
    .set(intro.seam, { opacity: 1 }, lockAt + 0.02)
    .fromTo(intro.seamPaths, { strokeDashoffset: 0.2 }, { strokeDashoffset: -1.15, duration: 0.62, ease: 'sine.inOut', autoRound: false }, lockAt + 0.02)
    .to(intro.seam, { opacity: 0, duration: 0.25 }, lockAt + 0.62)
    .to(intro.field, { opacity: 0, duration: 0.8, ease: 'power2.out' }, lockAt + 0.1);

  /* 2 · the emblem glides into the header and builds it ---------------------------------- */
  const flyAt = lockAt + 0.36;
  const fly = { dx: 0, dy: 0, s: 1 };
  const measureFly = () => {
    const from = intro.wrap.getBoundingClientRect();
    const to = els.hdrEmblem.getBoundingClientRect();
    fly.dx = to.left + to.width / 2 - (from.left + from.width / 2);
    fly.dy = to.top + to.height / 2 - (from.top + from.height / 2);
    fly.s = to.width / from.width;
    gsap.set(trace, { top: els.header.offsetHeight - 1 });
  };
  master.add(measureFly, flyAt - 0.01)
    .to(intro.wrap, { x: () => fly.dx, y: () => fly.dy, scale: () => fly.s, duration: 0.95, ease: 'power3.inOut' }, flyAt)
    .to(trace, { opacity: 1, duration: 0.2 }, flyAt + 0.3)
    .fromTo(trace, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'expo.inOut' }, flyAt + 0.25)
    .to(trace, { opacity: 0, duration: 0.9, ease: 'power2.out' }, flyAt + 1.2)
    .set(els.hdrEmblem, { opacity: 1 }, flyAt + 0.95)
    .set(intro.wrap, { opacity: 0 }, flyAt + 0.96)
    .to(els.hdrGlyphs, { opacity: 1, x: 0, duration: 0.8, stagger: 0.032, ease: 'expo.out' }, flyAt + 0.7)
    .to(els.hdrLinks, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, flyAt + 0.82)
    .to(els.hdrMenuBtn, { opacity: 1, duration: 0.6 }, flyAt + 0.9)
    .to(els.hdrCta, { opacity: 1, duration: 0.25 }, flyAt + 1.0)
    .to(els.hdrCta, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' }, flyAt + 1.0)
    .add(() => charge(els.hdrCta), flyAt + 1.75);

  /* 3 · residue streams to the structure, the hero assembles -------------------------- */
  const buildAt = lockAt + 0.06; // the residue leaves the emblem the moment it locks
  let particles: ReturnType<typeof createParticles> | null = null;
  const corners = els.wires.flatMap((w) => $$<SVGCircleElement>('circle', w));
  const targets = corners.map((c) => {
    const r = c.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const offscreen = targets.every((t) => t.y > window.innerHeight + 40);
  if (!offscreen) {
    particles = createParticles(intro.canvas, intro.wrap.getBoundingClientRect(), targets);
    const field = { t: 0 };
    master.to(field, {
      t: particles.span,
      duration: particles.span,
      ease: 'none',
      onUpdate: () => particles!.draw(field.t),
    }, buildAt);
    // each corner point lights the moment its carrier arrives
    particles.arrivals.forEach((t, i) => {
      master.to(corners[i], { scale: 1, duration: 0.45, ease: 'back.out(3)' }, buildAt + t - 0.04);
    });
  }
  // the headline waits until the emblem has crossed it on its way to the header
  const build = buildTimeline(els, split, leadSplit, particles ? particles.arrivals : null, 1, 0.34);
  master.add(build, buildAt);

  /* finish -------------------------------------------------------------------------------- */
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    removeSkip();
    intro.host.remove();
    trace.remove();
    gsap.set([els.hdrEmblem, els.hdrGlyphs, els.hdrLinks, els.hdrCta, els.hdrMenuBtn], { clearProps: 'opacity,transform,clipPath' });
    scope.gsap(() => startAmbient(els, ctx));
    ScrollTrigger.refresh();
  };
  master.eventCallback('onComplete', finish);

  // any input finishes the opening: a short fast-forward rather than a hard cut
  let skipping = false;
  const skip = () => {
    if (finished || skipping) return;
    skipping = true;
    removeSkip();
    master.pause();
    const ff = { p: master.progress() };
    scope.gsap(() => gsap.to(ff, {
      p: 1,
      duration: 0.42,
      ease: 'power2.out',
      onUpdate: () => {
        master.progress(ff.p, false);
      },
      onComplete: () => {
        master.progress(1, false);
        finish();
      },
    }));
  };
  const events: (keyof WindowEventMap)[] = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const removeSkip = () => events.forEach((ev) => window.removeEventListener(ev, skip));
  events.forEach((ev) => window.addEventListener(ev, skip, { passive: true }));
  scope.add(removeSkip);

  if (/[?&]debug\b/.test(location.search)) (window as unknown as { __tt: unknown }).__tt = { master };
  scope.frame(() => master.play());
}

/* ------------------------------------------------------------------------------------- */
/*  2. returning within the session: a short, quiet build                                 */
/* ------------------------------------------------------------------------------------- */

function playQuick(els: Els, ctx: Ctx, scope: Scope) {
  const root = document.documentElement;
  const split = splitHeadline(els);
  const leadSplit = SplitText.create(els.lead, { type: 'lines', mask: 'lines', aria: 'auto' });
  hideHeroForBuild(els, split, leadSplit);
  root.classList.remove('intro-pending', 'hero-quick');
  const tl = buildTimeline(els, split, leadSplit, null, 0.55);
  tl.eventCallback('onComplete', () => scope.gsap(() => startAmbient(els, ctx)));
}

/* ------------------------------------------------------------------------------------- */
/*  3. no build (reduced motion or late load): final state at once                         */
/* ------------------------------------------------------------------------------------- */

function settle(els: Els, ctx: Ctx, scope: Scope) {
  document.documentElement.classList.remove('intro-pending', 'hero-quick');
  if (!ctx.reduce) scope.gsap(() => startAmbient(els, ctx));
}

/* ------------------------------------------------------------------------------------- */
/*  ambient life: one tempo, paused off-screen                                            */
/* ------------------------------------------------------------------------------------- */

function startAmbient(els: Els, ctx: Ctx) {
  if (ctx.reduce) return;
  els.hero.classList.add('is-live');
  const loops: gsap.core.Tween[] = [];
  els.slabs.forEach((slab, k) => {
    const group: Element[] = [slab];
    if (els.rails[k]) group.push(els.rails[k], els.sockets[k]);
    if (k === 2) group.push(els.sphere, els.contact);
    loops.push(
      gsap.to(group, { y: -6, duration: 3.4 + k * 0.55, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: k * 0.45 }),
    );
  });

  let px: ((v: number) => void) | null = null;
  let py: ((v: number) => void) | null = null;
  let hx: ((v: number) => void) | null = null;
  if (ctx.finePointer) {
    px = gsap.quickTo(els.float, 'x', { duration: 1.6, ease: 'power3.out' });
    py = gsap.quickTo(els.float, 'y', { duration: 1.6, ease: 'power3.out' });
    hx = gsap.quickTo(els.horizonInner, 'x', { duration: 2.2, ease: 'power3.out' });
    els.hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      px!(nx * 18);
      py!(ny * 10);
      hx!(nx * -28);
    });
  }

  ScrollTrigger.create({
    trigger: els.hero,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      loops.forEach((l) => (self.isActive ? l.resume() : l.pause()));
      els.hero.classList.toggle('is-live', self.isActive);
    },
  });
}

/* ------------------------------------------------------------------------------------- */
/*  scroll: the hero recedes, the horizon light widens into the dawn                       */
/* ------------------------------------------------------------------------------------- */

function initScrollScenes(els: Els, ctx: Ctx, main: HTMLElement) {
  if (ctx.reduce) return;
  const scrub = ctx.lenis ? true : 0.6;
  gsap.timeline({
    scrollTrigger: { trigger: els.hero, start: 'top top', end: 'bottom top', scrub },
    defaults: { ease: 'none' },
  })
    .to(els.copy, { y: -110, opacity: 0, ease: 'power1.in' }, 0)
    .to(els.structure, { y: -50 }, 0)
    .to(els.horizonInner, { scaleY: 2.4, scaleX: 1.15 }, 0);

  const dawn = $('[data-dawn]', main);
  if (dawn) {
    gsap.timeline({
      scrollTrigger: { trigger: dawn, start: 'top bottom', end: 'bottom top', scrub },
      defaults: { ease: 'none' },
    })
      .fromTo($('[data-dawn-dots]', dawn), { yPercent: -9 }, { yPercent: 7 }, 0)
      .fromTo($('[data-dawn-light]', dawn), { opacity: 0.35, scaleY: 0.6 }, { opacity: 1, scaleY: 1.35 }, 0);
  }
}

/* the light that writes the section title once it comes into view */
function initTitleScan(ctx: Ctx, main: HTMLElement, scope: Scope) {
  const title = $('[data-exec-title]', main);
  if (!title || ctx.reduce) return;
  const beam = document.createElement('span');
  beam.className = 'title-scan';
  beam.setAttribute('aria-hidden', 'true');
  title.appendChild(beam);
  const text = document.createElement('span');
  text.className = 'title-text';
  while (title.firstChild && title.firstChild !== beam) text.appendChild(title.firstChild);
  title.insertBefore(text, beam);
  gsap.set(text, { clipPath: 'inset(-10% 100% -20% 0%)' });
  ScrollTrigger.create({
    trigger: title,
    start: 'top 82%',
    once: true,
    onEnter: () => {
      // the light stops where the words stop, not at the edge of the column
      const range = document.createRange();
      range.selectNodeContents(text);
      const left = text.getBoundingClientRect().left;
      const w = Math.max(...Array.from(range.getClientRects()).map((r) => r.right - left), 40);
      scope.gsap(() => gsap.timeline()
        .set(beam, { opacity: 1, x: 0 })
        .to(beam, { x: w + 8, duration: 1.15, ease: 'power2.inOut' }, 0)
        .to(text, { clipPath: 'inset(-10% 0% -20% 0%)', duration: 1.15, ease: 'power2.inOut' }, 0)
        .to(beam, { opacity: 0, duration: 0.35 }, 1.0));
    },
  });
}
