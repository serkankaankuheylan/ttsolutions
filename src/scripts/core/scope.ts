/**
 * Set up / tear down (“kur/temizle”): everything a page or a component starts while its page is on screen goes
 * through a Scope, and the Scope undoes all of it when the page leaves (Astro's ClientRouter swaps pages inside one
 * document, so nothing is thrown away by the browser any more: a listener left on `window`, a ScrollTrigger, a
 * running tween, an observer or a WebGL context outlives its page and acts on the next one).
 *
 *   onPage('home', (main, scope) => {
 *     scope.on(window, 'resize', fit);                          // removed on teardown
 *     scope.gsap(() => gsap.to(el, { x: 10 }));                 // tweens, timelines, ScrollTriggers, SplitTexts
 *     const mm = scope.matchMedia();                            // gsap.matchMedia, reverted on teardown
 *     scope.observe(new IntersectionObserver(cb)).observe(el);  // disconnected
 *     scope.timeout(fn, 400); scope.frame(fn);                  // cleared / cancelled
 *     scope.add(() => stage.destroy());                         // anything else
 *     fonts.ready.then(scope.guard(() => …));                   // async: runs only if the page is still here
 *   });
 *
 * GSAP: a `gsap.context` records what is created synchronously inside `scope.gsap(fn)`; work that starts later
 * (a promise, a timer, an event handler, a timeline callback) must enter it again with `scope.gsap(…)` (or be
 * created by a function that does), or it is not reverted. `scope.guard(fn)` and the timer helpers already run
 * their callbacks inside the scope's context.
 * Teardown order: last added first; GSAP is reverted last (inline styles it set go back to what they were).
 */
import { gsap } from 'gsap';

export interface Scope {
  /** false once torn down: async work checks it before touching the page */
  readonly alive: boolean;
  /** a cleanup, run on teardown (last added, first run) */
  add(fn: () => void): void;
  /** addEventListener, removed on teardown */
  on<K extends keyof WindowEventMap>(target: Window, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions): void;
  on<K extends keyof DocumentEventMap>(target: Document, type: K, fn: (e: DocumentEventMap[K]) => void, opts?: AddEventListenerOptions): void;
  on(target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions): void;
  /** run inside the scope's gsap.context: what it creates is reverted on teardown (no-op once torn down) */
  gsap<T>(fn: () => T): T | undefined;
  /** a gsap.matchMedia whose setups are reverted on teardown (once torn down: one that never sets anything up) */
  matchMedia(): gsap.MatchMedia;
  /** an observer, disconnected on teardown (once torn down: disconnected at once) */
  observe<T extends { disconnect(): void }>(observer: T): T;
  timeout(fn: () => void, ms: number): number;
  interval(fn: () => void, ms: number): number;
  /** one animation frame (requestAnimationFrame), cancelled on teardown */
  frame(fn: FrameRequestCallback): number;
  /** wraps a callback so it only runs while the scope is alive, inside its gsap.context */
  guard<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void;
  /** tear everything down (the engine calls this; pages never need to) */
  dispose(): void;
}

/** what `matchMedia()` hands back once its scope is torn down: nothing added to it is ever set up */
function inertMatchMedia(): gsap.MatchMedia {
  const mm = { contexts: [], add: () => mm, revert() {}, kill() {} };
  return mm as unknown as gsap.MatchMedia;
}

export function createScope(): Scope {
  let alive = true;
  const cleanups: (() => void)[] = [];
  const ctx = gsap.context(() => {});
  const frames = new Set<number>();
  const timers = new Set<number>();
  const intervals = new Set<number>();

  const run = <T>(fn: () => T): T | undefined => {
    if (!alive) return undefined;
    let out: T | undefined;
    ctx.add(() => {
      out = fn();
    });
    return out;
  };

  const scope: Scope = {
    get alive() {
      return alive;
    },
    add(fn) {
      if (!alive) {
        fn();
        return;
      }
      cleanups.push(fn);
    },
    on(target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions) {
      if (!alive) return;
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    },
    gsap: run,
    matchMedia() {
      if (!alive) return inertMatchMedia();
      const mm = gsap.matchMedia();
      cleanups.push(() => mm.revert());
      return mm;
    },
    observe(observer) {
      if (!alive) {
        // torn down already: disconnected now, and again once the caller's own `.observe(el)` (right after this
        // returns) has run; an observer delivers its records later than that, so nothing reaches its callback
        observer.disconnect();
        queueMicrotask(() => observer.disconnect());
        return observer;
      }
      cleanups.push(() => observer.disconnect());
      return observer;
    },
    // (once torn down nothing is scheduled any more: an interval started then would never be cleared)
    timeout(fn, ms) {
      if (!alive) return 0;
      const id = window.setTimeout(() => {
        timers.delete(id);
        run(fn);
      }, ms);
      timers.add(id);
      return id;
    },
    interval(fn, ms) {
      if (!alive) return 0;
      const id = window.setInterval(() => run(fn), ms);
      intervals.add(id);
      return id;
    },
    frame(fn) {
      if (!alive) return 0;
      const id = requestAnimationFrame((t) => {
        frames.delete(id);
        run(() => fn(t));
      });
      frames.add(id);
      return id;
    },
    guard(fn) {
      return (...args) => {
        run(() => fn(...args));
      };
    },
    dispose() {
      if (!alive) return;
      alive = false;
      frames.forEach((id) => cancelAnimationFrame(id));
      timers.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
      frames.clear();
      timers.clear();
      intervals.clear();
      for (let i = cleanups.length - 1; i >= 0; i--) {
        try {
          cleanups[i]();
        } catch (error) {
          console.error('[scope] a cleanup failed', error);
        }
      }
      cleanups.length = 0;
      ctx.revert();
    },
  };
  return scope;
}
