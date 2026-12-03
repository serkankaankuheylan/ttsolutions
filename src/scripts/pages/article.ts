/**
 * An Insights record (TASARIM.md §14.5): a reading page, so almost nothing moves. The cover comes clear of its dot
 * texture once; a template block is written once as it arrives and carries a copy button; the contents light the
 * heading being read (the last one whose start has passed the header); “Copy link”; on narrow screens the contents
 * start closed (an “On this page” pill). Also on the review page (its marked sample).
 */
import { app } from '../core/app';
import { onPage } from '../interlude/lifecycle';

onPage((p) => p === 'blog-post' || p === 'review', {
  init(main, scope) {
    const art = main.querySelector<HTMLElement>('[data-article]');
    if (!art) return;
    const body = art.querySelector<HTMLElement>('[data-post-body]');
    const seen = (el: Element, fn: () => void) => {
      const io = scope.observe(
        new IntersectionObserver(
          (es) => {
            if (!es.some((e) => e.isIntersecting)) return;
            io.disconnect();
            fn();
          },
          { rootMargin: '0px 0px -15% 0px' },
        ),
      );
      io.observe(el);
    };
    // the cover
    const cover = art.querySelector<HTMLElement>('[data-post-cover]');
    if (cover) {
      if (app.reduce) cover.classList.add('is-clear');
      else seen(cover, () => cover.classList.add('is-clear'));
    }
    // template blocks: a copy button each, written once
    const copyLabel = body?.dataset.copy ?? 'Copy';
    body?.querySelectorAll<HTMLElement>('pre').forEach((pre) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'post-tpl-copy';
      b.textContent = copyLabel;
      scope.on(b, 'click', () => {
        void navigator.clipboard?.writeText(pre.querySelector('code')?.textContent ?? pre.textContent ?? '');
      });
      pre.append(b);
      if (app.reduce) pre.classList.add('is-written');
      else seen(pre, () => pre.classList.add('is-written'));
    });
    // the check list: Markdown writes its boxes disabled and unnamed; here they can be ticked, each named by its line
    body?.querySelectorAll<HTMLInputElement>('li.task-list-item > input[type="checkbox"]').forEach((box) => {
      box.disabled = false;
      const li = box.closest('li');
      if (li) box.setAttribute('aria-label', (li.textContent ?? '').trim());
    });
    // copy the page's link
    const copy = art.querySelector<HTMLButtonElement>('[data-post-copy]');
    if (copy) {
      const span = copy.querySelector('span');
      const label = span?.textContent ?? '';
      scope.on(copy, 'click', () => {
        void navigator.clipboard?.writeText(location.href.split('#')[0]);
        if (span) span.textContent = copy.dataset.done ?? label;
        scope.timeout(() => span && (span.textContent = label), 1600);
      });
    }
    // the contents: the heading being read
    const toc = art.querySelector<HTMLDetailsElement>('[data-post-toc]');
    if (toc && matchMedia('(max-width: 1079.98px)').matches) toc.open = false;
    const links = Array.from(art.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
    const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    let current = -1;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = 120;
      let k = -1;
      heads.forEach((h, i) => {
        if (h && h.getBoundingClientRect().top <= line) k = i;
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
