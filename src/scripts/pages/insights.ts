/**
 * Insights' index (TASARIM.md §14.3–14.4). The waiting state is CSS alone (the scanning light, the cursor). The filled
 * state's filters: a kind chosen shows only its rows, chosen again shows all; the rows that stay glide to their new
 * places (each from where it stood: one move, cut by the next choice). Also on the review page (the filled index
 * with its marked samples).
 */
import { app } from '../core/app';
import { onPage } from '../interlude/lifecycle';

onPage((p) => p === 'blog' || p === 'review', {
  init(main, scope) {
    const bar = main.querySelector<HTMLElement>('[data-ins-filters]');
    const list = main.querySelector<HTMLElement>('[data-ins-rows]');
    if (!bar || !list) return;
    const btns = Array.from(bar.querySelectorAll<HTMLButtonElement>('[data-ins-filter]'));
    const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-ins-row]'));
    let on = '';
    const choose = (key: string) => {
      on = on === key ? '' : key;
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.insFilter === on)));
      const before = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
      rows.forEach((r) => (r.hidden = !!on && r.dataset.insRow !== on));
      if (app.reduce) return;
      rows.forEach((r) => {
        if (r.hidden) return;
        const was = before.get(r) ?? 0;
        const dy = was - r.getBoundingClientRect().top;
        if (Math.abs(dy) < 1) return;
        r.getAnimations().forEach((a) => a.cancel());
        r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      });
    };
    btns.forEach((b) => scope.on(b, 'click', () => choose(b.dataset.insFilter ?? '')));
  },
});
