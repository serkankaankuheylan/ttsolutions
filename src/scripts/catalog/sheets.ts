/**
 * The catalog's six sheets (TASARIM.md §9.2, “üst üste binme”). The stacking itself is CSS (`position: sticky`,
 * catalog.css): the page scrolls as it always does. This script only follows it, one pass per frame of scroll while
 * the section is near:
 *   - how much of each sheet the next one covers (from where their anchors are: the sheets themselves stand still
 *     while stuck): the covered sheet shrinks very slightly and darkens (phones: it only darkens), and its object
 *     stops drawing once it is wholly covered;
 *   - a sheet that has settled at the top locks its tab (its light is drawn) and writes its four rows, once; on
 *     phones the rows are written when they come into view, and the strip under the header marks the sheet in front;
 *   - a sheet taller than the screen settles with its foot at the screen's foot, not its head at the top (--top), so
 *     nothing on it is ever out of reach.
 * Each sheet's object is a canvas of its own (objects/canvas.ts, at rest from the first frame, `resolve: false`):
 * made as its sheet comes near (one per frame at most), dropped when its sheet lies two deep under others. Until it
 * has drawn, its still shows (objects.css .obj-keep). Found settled on arrival (a link to a sheet): no playing.
 *
 * A link to a sheet (its tab, the phones' strip, the cover's objects) is the visitor's own request: the page glides
 * to where that sheet stands in front, its head at the top it sticks at, back or forward (as the section index does,
 * components/section-index.ts). Ours alone: neither the router nor Lenis's own anchor handling (on window, by its own
 * offset) acts on it.
 */
import { app } from '../core/app';
import type { Scope } from '../core/scope';
import { createScope } from '../core/scope';
import type { ObjectCanvas } from '../objects/canvas';
import { createObjectCanvas } from '../objects/canvas';

/** how much the covered sheet shrinks, and how dark it goes (§9.2 “çok hafifçe küçülür ve kararır”) */
const SHRINK = 0.032;
const DARK = 0.5;

interface Sheet {
  el: HTMLElement;
  anchor: HTMLElement;
  sheet: HTMLElement;
  shade: HTMLElement;
  host: HTMLElement | null;
  /** document y of its anchor (where it stands before it sticks), its height, the top it sticks at */
  y: number;
  h: number;
  top: number;
  canvas: ObjectCanvas | null;
  cscope: ReturnType<typeof createScope> | null;
  settled: boolean;
  /** last written values (nothing is set again unless it changed) */
  cov: number;
}

export function initSheets(main: HTMLElement, scope: Scope) {
  const sec = main.querySelector<HTMLElement>('[data-cat-sheets]');
  if (!sec) return;
  const els = Array.from(sec.querySelectorAll<HTMLElement>('[data-foy]'));
  const anchors = Array.from(sec.querySelectorAll<HTMLElement>('[data-foy-anchor]'));
  if (!els.length || anchors.length !== els.length) return;
  const strip = Array.from(sec.querySelectorAll<HTMLAnchorElement>('[data-strip-link]'));
  const stripList = sec.querySelector<HTMLElement>('.cat-strip-list');
  const phone = matchMedia('(max-width: 759.98px)');
  const sheets: Sheet[] = els.map((el, i) => ({
    el,
    anchor: anchors[i],
    sheet: el.querySelector<HTMLElement>('[data-foy-sheet]')!,
    shade: el.querySelector<HTMLElement>('[data-foy-shade]')!,
    host: el.querySelector<HTMLElement>('[data-foy-obj]'),
    y: 0,
    h: 0,
    top: 0,
    canvas: null,
    cscope: null,
    settled: false,
    cov: -1,
  }));

  /* measuring ---------------------------------------------------------------------------------------------------- */
  let stick = 0;
  const measure = () => {
    // (the top every sheet sticks at, as the stylesheet has it, before any of them is moved for its height)
    sheets.forEach((s) => {
      s.el.style.removeProperty('--top');
      s.sheet.style.minHeight = '';
    });
    stick = parseFloat(getComputedStyle(sheets[0].el).top) || 0;
    // all as tall as the tallest: a shorter sheet on top would leave a strip of the one under it showing
    const tallest = Math.max(...sheets.map((s) => s.sheet.offsetHeight));
    sheets.forEach((s) => (s.sheet.style.minHeight = `${tallest}px`));
    const vh = window.innerHeight;
    sheets.forEach((s) => {
      s.y = s.anchor.getBoundingClientRect().top + window.scrollY;
      s.h = s.el.offsetHeight;
      // taller than the room under the header: it settles with its foot at the screen's foot
      const room = vh - stick - 12;
      s.top = s.h > room ? Math.round(vh - s.h - 12) : stick;
      if (s.top !== stick) s.el.style.setProperty('--top', `${s.top}px`);
    });
  };

  /* the objects -------------------------------------------------------------------------------------------------- */
  const queue: Sheet[] = [];
  let making = 0;
  const make = () => {
    making = 0;
    const s = queue.shift();
    if (!s) return;
    if (!s.canvas && s.host && scope.alive) {
      s.cscope = createScope();
      s.canvas = createObjectCanvas(s.host, s.cscope, { reduce: app.reduce, finePointer: app.finePointer, signature: false, resolve: false });
    }
    if (queue.length) making = scope.frame(make);
  };
  const want = (s: Sheet) => {
    if (s.canvas || queue.includes(s) || !s.host) return;
    queue.push(s);
    if (!making) making = scope.frame(make);
  };
  const drop = (s: Sheet) => {
    const q = queue.indexOf(s);
    if (q >= 0) queue.splice(q, 1);
    if (!s.canvas) return;
    s.cscope?.dispose();
    s.canvas = null;
    s.cscope = null;
  };
  scope.add(() => {
    queue.length = 0;
    sheets.forEach(drop);
  });

  /* following the scroll ----------------------------------------------------------------------------------------- */
  let quiet = true;
  const settle = (s: Sheet, now: boolean) => {
    if (s.settled) return;
    s.settled = true;
    if (now) s.el.classList.add('is-quiet');
    s.el.classList.add('is-locked');
    if (!phone.matches) s.el.classList.add('is-written');
    if (now) {
      void s.el.offsetWidth;
      s.el.classList.remove('is-quiet');
    }
  };
  let current = -1;
  const update = () => {
    raf = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const small = phone.matches;
    // where each sheet's head is now (stuck: its own top)
    const at = sheets.map((s) => Math.max(s.top, s.y - y));
    let front = -1;
    sheets.forEach((s, i) => {
      // settled: its head has reached the top it sticks at
      if (s.y - y <= s.top + 1) settle(s, quiet);
      // in front: its head has passed the top (a sheet taller than the screen is read before it settles)
      if (s.y - y <= stick + 1) front = i;
      // covered by the next one: how far up its own height the next one's head has come
      const next = sheets[i + 1];
      const cov = next ? Math.max(0, Math.min(1, (at[i] + s.h - at[i + 1]) / Math.max(1, s.h - (next.top - s.top)))) : 0;
      const c = Math.round(cov * 1000) / 1000;
      if (c !== s.cov) {
        s.cov = c;
        s.shade.style.opacity = c > 0 ? String(c * DARK) : '';
        s.sheet.style.transform = !small && c > 0 && !app.reduce ? `scale(${1 - SHRINK * c})` : '';
      }
      // its object: drawn while any of it can be seen; made as it comes near; dropped two deep
      const close = s.y - y < vh * 2.2;
      const deep = sheets[i + 2] !== undefined && sheets[i + 2].y - y <= sheets[i + 2].top + 1;
      if (deep || !close) drop(s);
      else want(s);
      s.canvas?.pause(c >= 0.999);
    });
    quiet = false;
    // phones: the strip marks the sheet in front
    if (strip.length && front !== current) {
      strip[current]?.classList.remove('is-current');
      current = front;
      const link = strip[current];
      if (link) {
        link.classList.add('is-current');
        link.setAttribute('aria-current', 'true');
        if (stripList && small) {
          // (the strip's own row, sideways; never the page)
          const l = link.offsetLeft - (stripList.clientWidth - link.offsetWidth) / 2;
          stripList.scrollTo({ left: Math.max(0, l), behavior: app.reduce ? 'auto' : 'smooth' });
        }
      }
      strip.forEach((a, k) => k !== current && a.removeAttribute('aria-current'));
    }
  };
  let raf = 0;
  const ask = () => {
    if (!raf) raf = scope.frame(update);
  };

  // only while the section is near
  let near = false;
  const io = scope.observe(
    new IntersectionObserver(
      (entries) => {
        near = entries.some((e) => e.isIntersecting);
        if (near) ask();
        else {
          queue.length = 0;
          sheets.forEach(drop);
        }
      },
      { rootMargin: '120% 0px 120% 0px' },
    ),
  );
  io.observe(sec);
  scope.on(window, 'scroll', () => near && ask(), { passive: true });
  const ro = scope.observe(
    new ResizeObserver(() => {
      measure();
      sheets.forEach((s) => (s.cov = -1));
      ask();
    }),
  );
  ro.observe(sec);
  measure();

  /* a link to a sheet: to where it stands in front ------------------------------------------------------------ */
  const go = (i: number) => {
    measure();
    sheets.forEach((s) => (s.cov = -1));
    // rounded up: its head on the line it sticks at, never a hairline of the one before showing over it
    const y = Math.max(0, Math.ceil(sheets[i].y - stick));
    if (app.lenis) app.lenis.scrollTo(y, { duration: app.reduce ? 0 : 1.1, immediate: app.reduce });
    else window.scrollTo({ top: y, behavior: app.reduce ? 'auto' : 'smooth' });
    ask();
    sheets[i].el.tabIndex = -1;
    sheets[i].el.focus({ preventScroll: true });
  };
  main.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    const i = anchors.findIndex((an) => `#${an.id}` === a.getAttribute('href'));
    if (i < 0) return;
    scope.on(a, 'click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      go(i);
    });
  });

  // phones: the rows are written as they come into view (the sheet may be taller than the screen)
  const rows = scope.observe(
    new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting || !phone.matches) return;
          e.target.closest('[data-foy]')?.classList.add('is-written');
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.3 },
    ),
  );
  sheets.forEach((s) => {
    const list = s.el.querySelector('.foy-offers');
    if (list) rows.observe(list);
  });
}
