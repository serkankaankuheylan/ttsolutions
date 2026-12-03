/**
 * Footer (components/Footer.astro, TASARIM.md §7.4), on every page:
 *  - the globe behind it (globe.ts) is made when the footer comes near, and draws only while it is on screen;
 *  - each office row shows whether TT is open now, from the site's Business Hours (PT), and the city's local time;
 *    updated on the minute;
 *  - the lock-up fills with its teal as a light at the logo's cut crosses it, once, when it comes into view.
 */
import { gsap } from 'gsap';
import { app } from '../core/app';
import { pageQuery, whenNear } from '../core/dom';
import type { Scope } from '../core/scope';
import { footer as F } from '../../data/site';
import { createGlobe } from './globe';

/** minutes since midnight and weekday (0 = Sunday) in a time zone */
function zoned(now: Date, zone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export function isOpen(now = new Date()) {
  const { day, minutes } = zoned(now, F.hours.zone);
  const span = F.hours.open[day];
  return !!span && minutes >= span[0] && minutes < span[1];
}

export function setupFooter(scope: Scope) {
  const footer = pageQuery('[data-footer]');
  if (!footer) return;

  /* the world behind it: made a screen before it is reached (a few ms of work), torn down with the page ---------- */
  const world = footer.querySelector<HTMLElement>('[data-ft-world]');
  if (world)
    whenNear(scope, footer, () => {
      const globe = createGlobe(world, footer, scope, { reduce: app.reduce, finePointer: app.finePointer });
      if (globe) scope.add(() => globe.destroy());
    }, '0px 0px 100% 0px');

  /* live office rows ------------------------------------------------------------------------------------- */
  const rows = Array.from(footer.querySelectorAll<HTMLElement>('[data-office]'));
  const clocks = rows.map((row) => ({
    live: row.querySelector<HTMLElement>('[data-live]')!,
    clock: row.querySelector<HTMLTimeElement>('[data-clock]')!,
    state: row.querySelector<HTMLElement>('[data-state]')!,
    word: row.querySelector<HTMLElement>('[data-state-word]')!,
    fmt: new Intl.DateTimeFormat('en-US', { timeZone: row.dataset.zone, hour: 'numeric', minute: '2-digit' }),
    zone: new Intl.DateTimeFormat('en-US', { timeZone: row.dataset.zone, timeZoneName: 'short' }),
  }));
  const tick = () => {
    const now = new Date();
    const open = isOpen(now);
    for (const c of clocks) {
      const zoneName = c.zone.formatToParts(now).find((p) => p.type === 'timeZoneName')?.value ?? '';
      c.clock.textContent = `${c.fmt.format(now)} ${zoneName}`.trim();
      c.clock.dateTime = now.toISOString();
      c.state.toggleAttribute('data-open', open);
      c.word.textContent = open ? F.state.open : F.state.closed;
      c.live.hidden = false;
    }
  };
  tick();
  // on the minute, then every minute
  scope.timeout(() => {
    tick();
    scope.interval(tick, 60_000);
  }, 60_000 - (Date.now() % 60_000) + 50);

  /* the lock-up fills behind a light at the logo's cut --------------------------------------------------- */
  const mark = footer.querySelector<HTMLElement>('[data-ft-mark]');
  if (!mark || app.reduce) return;
  mark.setAttribute('data-armed', '');
  mark.style.setProperty('--sweep', '0');
  scope.add(() => {
    mark.removeAttribute('data-armed');
    mark.style.removeProperty('--sweep');
  });
  // (the mark is the last thing on the page: it is seen from its first visible pixels, or it would never be)
  whenNear(scope, mark, () => {
    gsap.to(mark, {
      '--sweep': 1,
      duration: 1.6,
      ease: 'power1.inOut',
      onComplete: () => {
        mark.classList.add('is-lit');
        mark.removeAttribute('data-armed');
        mark.style.removeProperty('--sweep');
      },
    });
  }, '0px');
}
