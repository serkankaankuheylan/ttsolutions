/**
 * Contact, the hour (components/contact/ContactOffices.astro, TASARIM.md §13.3): the visitor's own day, 24 hours across
 * in their local time, with the hours TT is open laid on it in aqua (from the site's Business Hours, Pacific Time:
 * data/site.ts footer.hours; the same rule as the footer's open / closed, components/footer.ts isOpen), and now marked;
 * the state says whether TT is open now. Minute by minute while seen. `?debug&now=<ISO time>` sets the clock (review).
 */
import { debug } from '../core/app';
import type { Scope } from '../core/scope';
import { isOpen } from '../components/footer';
import { offices as O } from '../../data/contact';

const STEP = 5; // minutes

export function initContactHour(main: HTMLElement, scope: Scope) {
  const box = main.querySelector<HTMLElement>('[data-co-day]');
  if (!box) return;
  const state = box.querySelector<HTMLElement>('[data-co-state]')!;
  const local = box.querySelector<HTMLElement>('[data-co-local]')!;
  const open1 = box.querySelector<HTMLElement>('[data-co-open]')!;
  const open2 = box.querySelector<HTMLElement>('[data-co-open2]')!;
  const nowMark = box.querySelector<HTMLElement>('[data-co-now]')!;
  const span = box.querySelector<HTMLElement>('[data-co-span]')!;
  const fixed = debug() ? new URLSearchParams(window.location.search).get('now') : null;
  const clock = () => (fixed ? new Date(fixed) : new Date());
  const hm = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const zoneName = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' });

  const draw = () => {
    const now = clock();
    // the visitor's local day: from its midnight, minute by minute (a day of 23 or 25 hours across a clock change)
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const len = (end.getTime() - start.getTime()) / 60000;
    const runs: [number, number][] = [];
    let from = -1;
    for (let m = 0; m <= len; m += STEP) {
      const t = new Date(start.getTime() + m * 60000);
      const o = m < len && isOpen(t);
      if (o && from < 0) from = m;
      if (!o && from >= 0) {
        runs.push([from, m]);
        from = -1;
      }
    }
    const bars = [open1, open2];
    bars.forEach((b, i) => {
      const r = runs[i];
      b.hidden = !r;
      if (r) {
        b.style.setProperty('--a', `${(r[0] / len) * 100}%`);
        b.style.setProperty('--w', `${((r[1] - r[0]) / len) * 100}%`);
      }
    });
    const n = (now.getTime() - start.getTime()) / 60000;
    nowMark.style.setProperty('--n', `${(n / len) * 100}%`);
    const isOn = isOpen(now);
    state.textContent = isOn ? O.state.open : O.state.closed;
    state.dataset.tone = isOn ? 'ok' : 'stop';
    const zone = zoneName.formatToParts(now).find((p) => p.type === 'timeZoneName')?.value ?? '';
    local.textContent = `${hm.format(now)} ${zone}`;
    span.textContent = runs.map((r) => `${hm.format(new Date(start.getTime() + r[0] * 60000))}–${hm.format(new Date(start.getTime() + r[1] * 60000))}`).join(' · ');
    box.hidden = false;
  };
  draw();
  if (!fixed) scope.interval(draw, 60000);
}
