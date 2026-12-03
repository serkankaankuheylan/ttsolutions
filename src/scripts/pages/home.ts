/**
 * The home page's script (imported by pages/index.astro). It only registers: the router runs it before the page
 * is set up, on a first load and when the page is reached from another one, and the hooks do the rest.
 */
import { onPage } from '../interlude/lifecycle';
import { app } from '../core/app';
import { initHome } from '../home';
import { initWho } from '../sections/who';
import { initShelf } from '../sections/shelf';
import { initDelivery } from '../sections/delivery';
import { initWhatYouGet } from '../sections/what-you-get';
import { initClients } from '../sections/clients';
import { initEngagement } from '../sections/engagement';
import { initHomeClosing } from '../sections/closing-home';

onPage('home', {
  init(main, scope) {
    // inside the page's gsap.context: what the choreography creates is reverted when the page leaves
    scope.gsap(() => initHome(app, main, scope));
    // the sections after the second one (TASARIM.md §8.3–8.9), each on its own
    scope.gsap(() => initWho(main, scope));
    scope.gsap(() => initShelf(main, scope));
    scope.gsap(() => initDelivery(main, scope));
    scope.gsap(() => initWhatYouGet(main, scope));
    scope.gsap(() => initClients(main, scope));
    scope.gsap(() => initEngagement(main, scope));
    scope.gsap(() => initHomeClosing(main, scope));
  },
});
