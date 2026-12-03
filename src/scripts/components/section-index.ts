/**
 * Section index (components/SectionIndex.astro, TASARIM.md §7.2): shows once the page's first indexed section has
 * reached the strip and draws back at the top; carries the header's reading progress (the header's own rail gives
 * way to it) with a notch where each section starts, and lights the name of the section being read. A name glides
 * the page to its section (Lenis, or the browser's smooth scroll; at once with reduced motion) and moves focus
 * there. Phones: the current name and an arrow; the list drops down.
 */
import { app } from '../core/app';
import type { Scope } from '../core/scope';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function setupSectionIndex(main: HTMLElement, scope: Scope) {
  const sx = main.querySelector<HTMLElement>('[data-section-index]');
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!sx || !header) return;
  const links = Array.from(sx.querySelectorAll<HTMLAnchorElement>('[data-sx-link]'));
  const targets = links.map((a) => main.querySelector<HTMLElement>(`#${CSS.escape(a.dataset.target ?? '')}`));
  const notches = Array.from(sx.querySelectorAll<HTMLElement>('.sx-notch'));
  const toggle = sx.querySelector<HTMLButtonElement>('[data-sx-toggle]');
  const currentLabel = sx.querySelector<HTMLElement>('[data-sx-current]');
  if (!targets.some(Boolean)) return;
  const bar = sx;
  sx.hidden = false;

  /** where each section starts on the page (px), and where its notch stands on the rail (px from the rail's start).
   *  Where the names stand in a row (wide screens) each notch stands under the start of its own name and the sphere
   *  goes from name to name as their sections are read; where the list is folded into the dropdown the rail is the
   *  page itself, each notch at its section's share of it. */
  let tops: number[] = [];
  let xs: number[] = [];
  let railW = 1;
  let inline = false;
  let max = 1;
  const rail = sx.querySelector<HTMLElement>('[data-sx-rail]');
  const list = sx.querySelector<HTMLElement>('[data-sx-list]');
  const measure = () => {
    max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    // the strip's lower edge at rest: its own `top` is the condensed header's height, resolved to px (the token is a
    // clamp() on wide screens, which the custom property itself would hand back unresolved)
    const off = (parseFloat(getComputedStyle(sx).top) || 62) + sx.offsetHeight;
    tops = targets.map((t) => (t ? t.getBoundingClientRect().top + window.scrollY - off : Infinity));
    const rr = (rail ?? sx).getBoundingClientRect();
    railW = Math.max(1, rr.width);
    inline = !!list && getComputedStyle(list).position !== 'absolute';
    xs = inline
      ? links.map((a) => a.getBoundingClientRect().left - rr.left)
      : tops.map((top) => Math.min(1, Math.max(0, top / max)) * railW);
    xs.forEach((x, i) => notches[i]?.style.setProperty('--x', `${x.toFixed(1)}px`));
  };
  /** the sphere's place on the rail for a scroll position: from the rail's start to the first name while the page
   *  comes to its first section, from each name to the next while that section is read, from the last name to the
   *  rail's end over what follows it (so it stands on a notch exactly when that section's name lights) */
  const ballAt = (y: number) => {
    if (!inline) return Math.min(1, Math.max(0, y / max)) * railW;
    let y0 = 0;
    let x0 = 0;
    for (let i = 0; i <= tops.length; i++) {
      const y1 = Math.max(y0, i < tops.length ? Math.min(tops[i], max) : max);
      const x1 = i < tops.length ? xs[i] : railW;
      if (y < y1) return x0 + ((x1 - x0) * Math.max(0, y - y0)) / (y1 - y0);
      y0 = y1;
      x0 = x1;
    }
    return railW;
  };

  let shown = false;
  let current = -1;
  let ticking = false;
  /** the name the visitor clicked: it stays lit where the page glided for it, until the page moves on from there
   *  (it matters only where a section's start cannot reach the strip, at the end of a page) */
  let asked = -1;
  let askedY = 0;
  let reached = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const bx = ballAt(y);
    sx.style.setProperty('--ball', `${bx.toFixed(1)}px`);
    sx.style.setProperty('--fill', (bx / railW).toFixed(4));
    const on = y >= tops[0] - 2 && y > 24;
    if (on !== shown) {
      shown = on;
      sx.classList.toggle('is-shown', on);
      if (on) header.dataset.index = 'on';
      else delete header.dataset.index;
      if (!on) close();
    }
    let k = 0;
    tops.forEach((top, i) => {
      const passed = y >= top - 2;
      notches[i]?.classList.toggle('is-passed', passed);
      if (passed) k = i;
    });
    // at the very end of the page the last section is the one being read, even if its start cannot reach the strip
    if (y >= max - 2) k = tops.length - 1;
    if (asked >= 0) {
      if (Math.abs(y - askedY) <= 2) {
        reached = true;
        k = asked;
      } else if (reached) asked = -1;
    }
    if (k !== current) {
      current = k;
      links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      if (currentLabel) currentLabel.textContent = links[k]?.textContent ?? '';
    }
    sx.dataset.surface = header.dataset.surface ?? 'night';
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      scope.frame(update);
    }
  };
  measure();
  update();
  scope.on(window, 'scroll', onScroll, { passive: true });
  scope.on(window, 'resize', () => {
    measure();
    update();
  });
  const onRefresh = () => {
    measure();
    update();
  };
  ScrollTrigger.addEventListener('refresh', onRefresh);
  // the names are set in the system face: their places are known once it has loaded
  document.fonts?.ready.then(scope.guard(onRefresh));
  scope.add(() => {
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    delete header.dataset.index;
  });

  /* the names: glide to the section (the visitor's own request) ---------------------------------------- */
  // the section's start comes to rest right under the strip, where the index itself counts it as reached (the same
  // `tops`: measured against the condensed header, which is what stands once the page has moved)
  const go = (i: number) => {
    const t = targets[i];
    if (!t) return;
    measure();
    // rounded up: the start rests on the strip's edge or a fraction under it, never with a hairline of what is above
    const y = Math.max(0, Math.min(max, Math.ceil(tops[i])));
    asked = i;
    askedY = y;
    reached = false;
    if (app.lenis) app.lenis.scrollTo(y, { duration: app.reduce ? 0 : 1.1, immediate: app.reduce });
    else window.scrollTo({ top: y, behavior: app.reduce ? 'auto' : 'smooth' });
    onScroll(); // (the page may already stand there: no scroll event then)
    if (!t.hasAttribute('tabindex')) t.tabIndex = -1;
    t.focus({ preventScroll: true });
  };
  // the visitor's own scrolling takes over from a click (a glide given up half way leaves nothing behind)
  const release = () => {
    asked = -1;
  };
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) scope.on(window, type, release, { passive: true });
  links.forEach((a, i) =>
    scope.on(a, 'click', (e) => {
      // ours alone: neither the router (a same-page link) nor Lenis's own anchor handling (on window, which scrolls
      // to the anchor by its own offset, whatever preventDefault says) may act on it
      e.preventDefault();
      e.stopPropagation();
      close();
      go(i);
    }),
  );

  /* the dropdown on narrow screens ----------------------------------------------------------------------- */
  function close() {
    bar.classList.remove('is-open');
    toggle?.setAttribute('aria-expanded', 'false');
  }
  if (toggle) {
    scope.on(toggle, 'click', () => {
      const open = !sx.classList.contains('is-open');
      sx.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    scope.on(document, 'keydown', (e) => {
      if (e.key === 'Escape' && sx.classList.contains('is-open')) {
        close();
        toggle.focus();
      }
    });
    scope.on(document, 'pointerdown', (e) => {
      if (sx.classList.contains('is-open') && !sx.contains(e.target as Node)) close();
    });
  }
}
