/**
 * The How We Work page's script (TASARIM.md §11): registers only (DEVIR.md §7.2); each section sets itself up from
 * its own module (scripts/hww/), inside the page's scope.
 */
import { onPage } from '../interlude/lifecycle';
import { initHwwLine } from '../hww/line';
import { initHwwWeek } from '../hww/week';
import { initHwwDocs } from '../hww/docs';
import { initHwwFormats } from '../hww/formats';

onPage('how-we-work', {
  init(main, scope) {
    scope.gsap(() => initHwwLine(main, scope));
    scope.gsap(() => initHwwWeek(main, scope));
    scope.gsap(() => initHwwDocs(main, scope));
    scope.gsap(() => initHwwFormats(main, scope));
  },
});
