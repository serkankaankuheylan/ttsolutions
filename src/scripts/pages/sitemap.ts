/**
 * The site map (TASARIM.md §16): its lines drawn from the root out to the tips as the page opens (CSS, started by
 * one class); with reduced motion they stand at once.
 */
import { onPage } from '../interlude/lifecycle';

onPage('site-map', {
  init(main, scope) {
    const tree = main.querySelector<HTMLElement>('[data-tree]');
    if (!tree) return;
    // (the waiting state taken first, then drawn: the next frame)
    scope.frame(() => scope.frame(() => tree.classList.add('is-drawn')));
  },
});
