/**
 * The service pages' script (TASARIM.md §10): registers only (DEVIR.md §7.2); every section sets itself up from its
 * own module, inside the page's scope. One registration for the six pages (`service-…` ids, data/pages.ts).
 */
import { onPage } from '../interlude/lifecycle';
import { initServiceHero } from '../service/hero';
import { initFit } from '../service/fit';
import { initLanding } from '../service/landing';
import { initDeck } from '../service/deck';
import { initMethod } from '../service/method';
import { initSticky } from '../service/sticky';

onPage(/^service-/, {
  init(main, scope) {
    initServiceHero(main, scope);
    initFit(main, scope);
    initLanding(main, scope);
    initDeck(main, scope);
    initMethod(main, scope);
    initSticky(main, scope);
  },
});
