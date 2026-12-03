/**
 * The Contact page's script (TASARIM.md §13): registers only (DEVIR.md §7.2); the form, the hour and the opening's
 * line each from their own module, inside the page's scope.
 */
import { gsap } from 'gsap';
import { onPage } from '../interlude/lifecycle';
import { app } from '../core/app';
import { initContactForm } from '../contact/form';
import { initContactHour } from '../contact/overlap';

onPage('contact', {
  init(main, scope) {
    scope.gsap(() => initContactForm(main, scope));
    scope.gsap(() => initContactHour(main, scope));
    // the questions' “Get in touch” leads up to the form: a glide, as the site's other in-page links do (ours alone:
    // neither the router, which takes a same-page link, nor Lenis's own anchor handling acts on it), then the form's
    // section holds the focus
    const ask = main.querySelector<HTMLAnchorElement>('#faq .faq-ask a[href="#message"]');
    const message = main.querySelector<HTMLElement>('#message');
    if (ask && message)
      scope.on(ask, 'click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const head = document.querySelector<HTMLElement>('[data-header]')?.getBoundingClientRect().height ?? 62;
        const y = Math.max(0, Math.round(message.getBoundingClientRect().top + window.scrollY - head));
        if (app.lenis) app.lenis.scrollTo(y, { duration: app.reduce ? 0 : 1.1, immediate: app.reduce });
        else window.scrollTo({ top: y, behavior: app.reduce ? 'auto' : 'smooth' });
        if (!message.hasAttribute('tabindex')) message.tabIndex = -1;
        message.focus({ preventScroll: true });
      });
    // the opening: the line between the two nodes opens, one beat goes along it (once)
    const wire = main.querySelector<HTMLElement>('[data-ch-line] .ch-wire');
    if (wire && !app.reduce) {
      scope.gsap(() => {
        const tl = gsap.timeline({ delay: 0.25 });
        tl.fromTo(wire, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power2.inOut', clearProps: 'transform' }, 0);
        tl.fromTo(wire.querySelector('b'), { x: -36, opacity: 0 }, { x: () => wire.offsetWidth, opacity: 1, duration: 0.9, ease: 'power1.inOut' }, 0.7);
        tl.to(wire.querySelector('b'), { opacity: 0, duration: 0.2 }, 1.45);
      });
    }
  },
});
