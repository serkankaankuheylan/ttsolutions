/**
 * Finding the page's own elements. During a page transition the layer holds a still copy of the old page with the
 * same classes and data attributes (scripts/interlude/old-page.ts), and it comes first in the document: anything
 * outside `<main>` (the footer) is looked up here, never with a bare `document.querySelector`.
 */
const NOT_IN_LAYER = ':not([data-interlude] *)';

export const pageQuery = <T extends Element = HTMLElement>(selector: string) =>
  document.querySelector<T>(`${selector}${NOT_IN_LAYER}`);

export const pageQueryAll = <T extends Element = HTMLElement>(selector: string) =>
  Array.from(document.querySelectorAll<T>(`${selector}${NOT_IN_LAYER}`));

/** run when the element first comes within `margin` of the screen, once */
export function whenNear(scope: import('./scope').Scope, el: Element, fn: () => void, margin = '0px 0px -12% 0px') {
  const io = scope.observe(
    new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        scope.gsap(fn);
      },
      { rootMargin: margin },
    ),
  );
  io.observe(el);
}
