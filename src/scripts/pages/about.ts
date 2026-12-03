/**
 * About's script (TASARIM.md §12): registers only (DEVIR.md §7.2); each part sets itself up from its own module,
 * inside the page's scope.
 */
import { onPage } from '../interlude/lifecycle';
import { initAboutHero } from '../about/hero';
import { initNetwork } from '../about/network';
import { initWhy, initWords, initValues, initCases } from '../about/sections';

onPage('about', {
  init(main, scope) {
    initAboutHero(main, scope);
    initWhy(main, scope);
    initWords(main, scope);
    initNetwork(main, scope);
    initValues(main, scope);
    initCases(main, scope);
  },
});
