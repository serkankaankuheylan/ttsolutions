/**
 * Entry point: runs once per visit (Astro's ClientRouter keeps one document across pages and never runs a script
 * twice). Motion stack:
 *  - GSAP 3.15 (timelines, ScrollTrigger, SplitText): every choreographed and scroll-linked move.
 *  - Lenis 1.3: wheel smoothing on fine pointers only. Touch keeps native scrolling, and
 *    prefers-reduced-motion turns smoothing off (Lenis' respectReducedMotion, plus our own guard).
 *  - Interlude (scripts/interlude/, MIT): the page transitions and the per-page lifecycle. Pages register their
 *    setup with onPage() from their own script (scripts/pages/*.ts); shared components from components/index.ts.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { app } from './core/app';
import { initHeader } from './header';
import { registerComponents } from './components';
import { startInterlude } from './interlude/controller';

gsap.registerPlugin(ScrollTrigger, SplitText);
// a phone's browser bar comes and goes as the page scrolls and changes the window's height each time: that is no
// new layout (the held sections are sized in svh). Without this every such change re-measured every trigger, in the
// middle of the visitor's scroll (a real change, a turned phone or another width, still does)
ScrollTrigger.config({ ignoreMobileResize: true });
gsap.config({ force3D: true });

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

let lenis: Lenis | null = null;
if (!reduce && finePointer) {
  lenis = new Lenis({
    lerp: 0.105,
    wheelMultiplier: 0.95,
    smoothWheel: true,
    syncTouch: false,
    anchors: { offset: -72 },
    autoRaf: false,
  });
  lenis.on('scroll', ScrollTrigger.update);
  // Lenis rides GSAP's ticker on every frame, also at rest. Taking it off while still (so the ticker could sleep) was
  // tried and undone: after a rest the first move answered later than the approved feel (site/DEVIR.md §15.6)
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

app.lenis = lenis;
app.reduce = reduce;
app.finePointer = finePointer;

initHeader(app);
registerComponents();

/* page transitions: scrolling and scroll-linked work keep in step with them ----------------------------------- */
// a navigation starts: nothing scrolls under the cover
document.addEventListener('interlude:leave', () => lenis?.stop());
// the new page is in, scrolled where the router put it (the top, or where the visitor was when going back)
const sync = () => {
  lenis?.resize();
  lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
};
let swapped = false;
document.addEventListener('astro:after-swap', () => {
  swapped = true;
  sync();
});
// the page is shown: scrolling again
document.addEventListener('interlude:idle', (e) => {
  if (!e.detail.initial) sync();
  if (!document.documentElement.classList.contains('menu-open')) lenis?.start();
});

startInterlude();

// scroll anchoring is off from the first paint (Base.astro) so a reload stays where it was put; once the page has
// loaded and ScrollTrigger has measured it (its own load refresh), it is the browser's again
{
  const anchorOn = () =>
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.style.removeProperty('overflow-anchor')));
  if (document.readyState === 'complete') anchorOn();
  else addEventListener('load', anchorOn, { once: true });
}

// the router records where the page rests (history.replaceState) on every scrollend of the page. A page moved by
// script frame by frame ends a scroll on every frame: on touch screens the second section's glide to a step, ~35 a
// step (Lenis holds back the browser's scrollends of its own scrolls and sends one at the end, so not with a mouse).
// WebKit allows 100 history updates in 10 s and then throws: after a few steps the next tap on a link went nowhere
// (Safari 26.2 on; measured in WebKit, 23 Nov 2026). A scrollend that comes on its own reaches the router as before;
// of a run of them (less than 100 ms apart) only the last does, 120 ms after the run
{
  let last = -1e9;
  let held = 0;
  addEventListener(
    'scrollend',
    (e) => {
      if (!e.isTrusted || e.target !== document) return;
      const t = performance.now();
      const inRun = t - last < 100;
      last = t;
      if (!inRun) return;
      e.stopImmediatePropagation();
      window.clearTimeout(held);
      held = window.setTimeout(() => document.dispatchEvent(new Event('scrollend', { bubbles: true })), 120);
    },
    true,
  );
}

// after the controller has set the new page up (its astro:page-load listener comes first): measure every
// ScrollTrigger against the new page now, while the old page's still copy covers the screen, so whatever that costs
// (the second section measures, redraws and prepares its drop on refresh) never lands on a frame of the line
document.addEventListener('astro:page-load', () => {
  if (!swapped) return; // the first load: ScrollTrigger measures on the window's own load, as it always has
  swapped = false;
  ScrollTrigger.refresh();
});

export type AppContext = typeof app;
