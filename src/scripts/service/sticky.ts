/**
 * Phones (TASARIM.md §10.1, §17): the primary button holds at the bottom of the screen once the hero's own button
 * has gone up past the top, and draws back while the closing call or the footer is on screen (the call is never
 * shown twice at once). Wide screens: CSS keeps it hidden.
 */
import { pageQuery } from '../core/dom';
import type { Scope } from '../core/scope';

export function initSticky(main: HTMLElement, scope: Scope) {
  const bar = main.querySelector<HTMLElement>('[data-svc-sticky]');
  const heroBtn = main.querySelector<HTMLElement>('[data-svc-call]');
  const closing = main.querySelector<HTMLElement>('[data-closing]');
  if (!bar || !heroBtn) return;
  const btn = bar.querySelector<HTMLElement>('a');
  let passed = false;
  let late = false;
  const update = () => {
    const on = passed && !late;
    bar.classList.toggle('is-on', on);
    bar.setAttribute('aria-hidden', on ? 'false' : 'true');
    btn?.setAttribute('tabindex', on ? '0' : '-1');
  };
  const top = scope.observe(
    new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      // gone up past the top of the screen (not merely below it)
      passed = !e.isIntersecting && e.boundingClientRect.top < 0;
      update();
    }),
  );
  top.observe(heroBtn);
  const end = scope.observe(
    new IntersectionObserver((entries) => {
      late = entries.some((e) => e.isIntersecting) || [closing, pageQuery('[data-footer]')].some((el) => el && el.getBoundingClientRect().top < innerHeight);
      update();
    }),
  );
  if (closing) end.observe(closing);
  const foot = pageQuery('[data-footer]');
  if (foot) end.observe(foot);
}
