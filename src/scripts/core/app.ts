/**
 * What lasts the whole visit (one document across every page, Astro's ClientRouter): set once by scripts/main.ts.
 * Page and component scripts read it inside their `onPage` setup, never at import time (main.ts may not have run
 * yet when a page's own script is evaluated).
 */
import type Lenis from 'lenis';

export interface App {
  /** smooth wheel scrolling on fine pointers (null on touch, and with reduced motion) */
  lenis: Lenis | null;
  /** the visitor prefers reduced motion (read at the first load) */
  reduce: boolean;
  /** a mouse or a trackpad */
  finePointer: boolean;
}

export const app: App = { lenis: null, reduce: false, finePointer: false };

/** `?debug`: review hooks on window (`__exec`, `__tt`, `__interlude`) */
export const debug = () => /[?&]debug\b/.test(location.search);
