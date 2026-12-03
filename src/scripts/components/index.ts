/**
 * Shared components, set up on whatever page has them (onPage for every page). Each looks for its elements inside
 * the page's <main>, or with pageQuery() outside it (the footer), never in the transition layer's copy, and makes
 * everything through the page's Scope, so it all goes when the page does.
 */
import { onPage, ANY_PAGE } from '../interlude/lifecycle';
import { setupBands } from './bands';
import { setupClosings } from './closing';
import { setupFaqs } from './faq';
import { setupFooter } from './footer';
import { setupSectionIndex } from './section-index';

export function registerComponents() {
  onPage(ANY_PAGE, {
    init(main, scope) {
      scope.gsap(() => {
        setupBands(main, scope);
        setupFaqs(main, scope);
        setupClosings(main, scope);
        setupSectionIndex(main, scope);
        setupFooter(scope);
      });
    },
  });
}
