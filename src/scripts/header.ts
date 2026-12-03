/**
 * The header and the mobile menu: one element each for the whole visit (`transition:persist` in Base.astro), set
 * up once by `initHeader`. What depends on the page (the surface under the header, the menu item that marks the
 * current page) is set up per page through `onPage`. While a page transition runs the header holds still: its
 * state (glass, word, progress, surface) changes when the new page is revealed, not under the old page's copy.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { App } from './core/app';
import { onPage, ANY_PAGE } from './interlude/lifecycle';

export function initHeader({ lenis, reduce, finePointer }: App) {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  const root = document.documentElement;

  /* --- transitions: the header holds still while the page under it changes --------------------------- */
  let holding = false;
  let pendingSurface: string | null = null;
  const setSurface = (v: string) => {
    if (holding) pendingSurface = v;
    else header.dataset.surface = v;
  };

  /* --- surface awareness: the header takes the colours of whatever is under it (per page) ------------ */
  const surfaces = (main: HTMLElement, scope: import('./core/scope').Scope) =>
    scope.gsap(() => {
      main.querySelectorAll<HTMLElement>('[data-surface]').forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 40px',
          end: 'bottom 40px',
          onToggle: (self) => {
            if (self.isActive) setSurface(section.dataset.surface ?? 'night');
          },
        });
      });
      // transitions that change surface half-way (the dawn): first half one surface, second half the other
      main.querySelectorAll<HTMLElement>('[data-surface-split]').forEach((el) => {
        const [a, b] = (el.dataset.surfaceSplit ?? 'night day').split(' ');
        ScrollTrigger.create({
          trigger: el,
          start: 'top 40px',
          end: 'bottom 40px',
          onUpdate: (self) => setSurface(self.progress < 0.55 ? a : b),
          onToggle: (self) => {
            if (self.isActive) setSurface(self.progress < 0.55 ? a : b);
          },
        });
      });
    });

  /* --- the current page: a short aqua line under its menu item (TASARIM.md §7.1) --------------------- */
  const markCurrent = (where = location.pathname) => {
    const path = where.replace(/\/+$/, '') || '/';
    const here = (href: string | null) => {
      if (!href) return false;
      const h = href.replace(/\/+$/, '') || '/';
      return h === '/services' ? path === '/services' || path.startsWith('/services/') : h === path;
    };
    header.querySelectorAll<HTMLAnchorElement>('.hdr-link').forEach((a) => {
      if (here(a.getAttribute('href'))) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll<HTMLAnchorElement>('[data-mobile-menu] .m-main a, [data-mobile-menu] .m-svc a, [data-services-panel] .svc-tile').forEach((a) => {
      const href = (a.getAttribute('href') ?? '').replace(/\/+$/, '') || '/';
      if (href === path) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };

  /* --- condensed state, wordmark retraction, reading progress ---------------------------------------- */
  let lastY = window.scrollY;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    if (holding) {
      lastY = y;
      return;
    }
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    header.style.setProperty('--progress', (y / max).toFixed(4));
    header.dataset.state = y > 24 ? 'condensed' : 'top';
    const dy = y - lastY;
    if (y < 160 || dy < -6) header.dataset.word = 'shown';
    else if (dy > 6) header.dataset.word = 'hidden';
    lastY = y;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  update();

  onPage(ANY_PAGE, {
    init(main, scope) {
      surfaces(main, scope);
      markCurrent();
    },
  });

  document.addEventListener('interlude:leave', (e) => {
    holding = true;
    pendingSurface = null;
    // the item of the page the visitor is going to takes the line at once: the click is answered before the page
    // is there
    markCurrent(e.detail.to.pathname);
  });
  document.addEventListener('interlude:enter', (e) => {
    if (!holding) return;
    holding = false;
    if (pendingSurface) header.dataset.surface = pendingSurface;
    pendingSurface = null;
    markCurrent();
    if (!e.detail.initial && !e.detail.reducedMotion) {
      // the progress sphere travels back along the rail with the line (or on to where the page was left)
      header.classList.add('is-turning');
      window.setTimeout(() => header.classList.remove('is-turning'), 1100);
    }
    update();
  });

  /* --- services panel ------------------------------------------------------------------------------------ */
  const trigger = header.querySelector<HTMLAnchorElement>('[data-services-trigger]');
  const panel = header.querySelector<HTMLElement>('[data-services-panel]');
  const sheet = panel?.querySelector<HTMLElement>('.svc-sheet');
  if (trigger && panel && sheet) {
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('aria-expanded', 'false');
    const items = panel.querySelectorAll<HTMLElement>('.svc-item, .svc-side > *');
    let open = false;
    let tl: gsap.core.Timeline | null = null;
    // the six pictures are lazy (the panel is the desktop's: phones never fetch them); on a desktop they are fetched
    // once the page has settled, so the first opening finds them ready
    const arts = Array.from(panel.querySelectorAll<HTMLImageElement>('img[data-svc-art]'));
    const fetchArts = () => arts.forEach((img) => (img.loading = 'eager'));
    if (finePointer && window.matchMedia('(min-width: 1180px)').matches) {
      const later = () => {
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(fetchArts, { timeout: 4000 });
        else setTimeout(fetchArts, 2500);
      };
      if (document.readyState === 'complete') later();
      else window.addEventListener('load', later, { once: true });
    }
    trigger.addEventListener('pointerenter', fetchArts, { once: true });

    // the sheet opens along the logo's seam angle: a diagonal edge sweeping from top-left
    const diag = { t: 0 };
    const applyClip = () => {
      const w = sheet.offsetWidth;
      const h = sheet.offsetHeight;
      const x = diag.t * (w + h);
      sheet.style.clipPath = `polygon(0 0, ${x}px 0, ${x - h}px 100%, 0 100%)`;
    };

    const show = (focusFirst = false) => {
      if (open) return;
      open = true;
      panel.hidden = false;
      header.dataset.panel = 'open';
      trigger.setAttribute('aria-expanded', 'true');
      tl?.kill();
      if (reduce) {
        sheet.style.clipPath = 'none';
      } else {
        tl = gsap.timeline();
        // fast start: the sheet is visibly opening on the very first frames after the click
        tl.fromTo(diag, { t: 0.04 }, { t: 1, duration: 0.6, ease: 'expo.out', onUpdate: applyClip, onComplete: () => (sheet.style.clipPath = 'none') })
          .fromTo(items, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out', stagger: 0.03 }, 0.05);
      }
      if (focusFirst) panel.querySelector<HTMLElement>('a')?.focus();
    };

    const hide = (returnFocus = false) => {
      if (!open) return;
      open = false;
      trigger.setAttribute('aria-expanded', 'false');
      tl?.kill();
      const done = () => {
        panel.hidden = true;
        delete header.dataset.panel;
        gsap.set(items, { clearProps: 'all' });
      };
      if (reduce) done();
      else {
        diag.t = 1;
        tl = gsap.timeline({ onComplete: done });
        tl.to(diag, { t: 0, duration: 0.38, ease: 'power2.in', onUpdate: applyClip });
      }
      if (returnFocus) trigger.focus();
    };

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      if (open) hide();
      else show(e.detail === 0); // keyboard activation moves focus into the panel
    });
    const focusables = () => Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
    const nextNavLink = () =>
      trigger.closest('li')?.nextElementSibling?.querySelector<HTMLElement>('a, button') ?? null;

    trigger.addEventListener('keydown', (e) => {
      // an open panel (however it was opened) is the next stop for Tab
      if (e.key === 'Tab' && !e.shiftKey && open) {
        e.preventDefault();
        focusables()[0]?.focus();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (open) hide();
        else show(true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        show(true);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && open) hide(true);
    });
    document.addEventListener('pointerdown', (e) => {
      if (open && !panel.contains(e.target as Node) && !trigger.contains(e.target as Node)) hide();
    });
    panel.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const list = focusables();
      const first = list[0];
      const last = list[list.length - 1];
      if (!e.shiftKey && document.activeElement === last) {
        // leaving the panel forwards: close it and continue with the next menu item
        e.preventDefault();
        hide();
        nextNavLink()?.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        trigger.focus();
      }
    });
    trigger.addEventListener('focusout', (e) => {
      const next = e.relatedTarget as Node | null;
      if (open && next && !panel.contains(next)) hide();
    });
    panel.addEventListener('focusout', (e) => {
      const next = e.relatedTarget as Node | null;
      if (open && next && !panel.contains(next) && next !== trigger) hide();
    });
    window.addEventListener('scroll', () => open && window.scrollY > 600 && hide(), { passive: true });
    // a link in the panel was followed: the sheet folds away while the page changes under it
    document.addEventListener('interlude:leave', () => hide());
  }

  /* --- mobile menu: full-height sheet opening from the button's corner -------------------------------------- */
  const menuBtn = header.querySelector<HTMLAnchorElement>('[data-menu-btn]');
  const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
  if (menuBtn && menu) {
    const closeBtn = menu.querySelector<HTMLAnchorElement>('[data-menu-close]');
    const label = menuBtn.querySelector<HTMLElement>('[data-menu-label]');
    menuBtn.setAttribute('role', 'button');
    closeBtn?.setAttribute('role', 'button');
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'Menu');
    let isOpen = false;
    const corner = { t: 0 };
    const clip = () => {
      const w = menu.clientWidth;
      const h = window.innerHeight;
      const r = corner.t * (w + h) * 1.02;
      // a triangle growing from the top-right corner along the seam angle
      menu.style.clipPath = `polygon(${w}px 0, ${w - r}px 0, ${w}px ${r}px)`;
      if (corner.t >= 1) menu.style.clipPath = 'none';
    };
    const parts = () => menu.querySelectorAll<HTMLElement>('.m-menu-kicker, .m-svc li, .m-main li');

    const openMenu = () => {
      if (isOpen) return;
      isOpen = true;
      menu.classList.add('is-open');
      root.classList.add('menu-open');
      menuBtn.setAttribute('aria-expanded', 'true');
      if (label) label.textContent = 'Close menu';
      lenis?.stop();
      if (!reduce) {
        gsap.timeline()
          .fromTo(corner, { t: 0.05 }, { t: 1, duration: 0.62, ease: 'expo.out', onUpdate: clip })
          .fromTo(parts(), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out', stagger: 0.025 }, 0.08);
      }
      menu.querySelector<HTMLElement>('.m-svc a')?.focus({ preventScroll: true });
    };
    const closeMenu = (focusBtn = true) => {
      if (!isOpen) return;
      isOpen = false;
      const finish = () => {
        menu.classList.remove('is-open');
        menu.style.clipPath = '';
        gsap.set(parts(), { clearProps: 'all' });
      };
      root.classList.remove('menu-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      if (label) label.textContent = 'Open menu';
      lenis?.start();
      if (reduce) finish();
      else gsap.fromTo(corner, { t: 1 }, { t: 0, duration: 0.42, ease: 'power2.in', onUpdate: clip, onComplete: finish });
      if (focusBtn) menuBtn.focus({ preventScroll: true });
    };

    menuBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (isOpen) closeMenu();
      else openMenu();
    });
    closeBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      closeMenu();
    });
    menu.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest('a');
      if (a && a !== closeBtn && !a.hasAttribute('data-menu-close')) closeMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeMenu();
      if (e.key === 'Tab') {
        const focusables = Array.from(menu.querySelectorAll<HTMLElement>('a[href], button'));
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
    window.matchMedia('(min-width: 1180px)').addEventListener('change', (m) => m.matches && closeMenu(false));
    // a navigation from anywhere else (back, forward) closes the menu too; its own links already do
    document.addEventListener('interlude:leave', () => closeMenu(false));
    if (location.hash === '#mobile-menu') history.replaceState(history.state, '', location.pathname + location.search);
  }
}
