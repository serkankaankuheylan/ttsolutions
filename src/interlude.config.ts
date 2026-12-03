/**
 * Page transitions (Interlude engine, scripts/interlude/; the site's one transition, transitions/seam.ts).
 * TASARIM.md §4.4: there is a single page transition; the screen never goes dark between pages.
 */

/** `revealOnLoad`: on or off, or on with settings of its own. */
type RevealOnLoad = boolean | { transition?: string; minCoverTime?: number };

export const interlude = {
  /** the site's one transition: the old page is wiped by a thin line of light at the logo's cut, the new one
   *  resolves out of the dot matrix behind it */
  defaultTransition: 'seam',

  /** no minimum: the line runs as soon as the next page is ready (“bekleme yok”) */
  minCoverTime: 0,

  /** the first load is not covered: content first (the home page has its own opening) */
  revealOnLoad: false as RevealOnLoad,

  /** reduced motion: pages swap at once, nothing moves (TASARIM.md §4.4, §4.5) */
  reducedMotion: 'none' as 'fade' | 'none',

  /**
   * Before revealing a page, wait for the fonts and the images near the top to be decoded, but never longer than
   * this (ms): the old page stands still meanwhile, and a long wait reads as a click that did nothing.
   */
  mediaTimeout: 900,
};
