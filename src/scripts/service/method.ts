/**
 * How We Work (TASARIM.md §10.1): the delivery line set upright beside the engagement formats
 * (components/service/ServiceMethod.astro). It draws itself once, when it comes into view: TT's lane from its name
 * down through the four phases, the change of lanes at the handover, the team's lane on to its name, one piece after
 * another with no pause between them (the timing is in styles/method-band.css). Every phase's text stands beside it
 * from the start. With reduced motion it stands drawn; without script too.
 */
import { app } from '../core/app';
import type { Scope } from '../core/scope';
import { whenNear } from '../core/dom';

export function initMethod(main: HTMLElement, scope: Scope) {
  const line = main.querySelector<HTMLElement>('[data-svc-method] [data-mv]');
  if (!line) return;
  if (app.reduce) {
    line.classList.add('is-on');
    return;
  }
  whenNear(scope, line, () => line.classList.add('is-on'), '0px 0px -22% 0px');
}
