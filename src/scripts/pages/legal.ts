/**
 * The legal documents (TASARIM.md §16): no motion. The contents light the heading being read (the last one whose
 * start has passed the header); on narrow screens they start closed (a pill).
 */
import { onPage } from '../interlude/lifecycle';

onPage((p) => p === 'privacy-policy' || p === 'cookie-policy', {
  init(main, scope) {
    const toc = main.querySelector<HTMLDetailsElement>('[data-lg-toc]');
    if (!toc) return;
    if (matchMedia('(max-width: 1079.98px)').matches) toc.open = false;
    const links = Array.from(toc.querySelectorAll<HTMLAnchorElement>('[data-lg-link]'));
    const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    let current = -1;
    let raf = 0;
    const update = () => {
      raf = 0;
      let k = -1;
      heads.forEach((h, i) => {
        if (h && h.getBoundingClientRect().top <= 120) k = i;
      });
      if (k === current) return;
      links[current]?.classList.remove('is-on');
      links[current]?.removeAttribute('aria-current');
      current = k;
      links[current]?.classList.add('is-on');
      links[current]?.setAttribute('aria-current', 'location');
    };
    scope.on(window, 'scroll', () => {
      if (!raf) raf = scope.frame(update);
    }, { passive: true });
    update();
  },
});
