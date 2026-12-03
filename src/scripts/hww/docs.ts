/**
 * How We Work, the document drawer (components/hww/HwwDocs.astro, TASARIM.md §11.4). Tabs (click, arrow keys,
 * Home/End) or a benefit under the pointer or focused choose a document: it comes forward out of the drawer and its
 * rows are written one after another; the one before goes back. A new choice never waits for the last one.
 * Reduced motion: it is simply shown.
 */
import { gsap } from 'gsap';
import { app } from '../core/app';
import type { Scope } from '../core/scope';

export function initHwwDocs(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-hwd]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-hwd-tab]'));
  const docs = Array.from(root.querySelectorAll<HTMLElement>('[data-hwd-doc]'));
  const benefits = Array.from(root.querySelectorAll<HTMLElement>('[data-hwd-benefit]'));
  const strip = root.querySelector<HTMLElement>('[data-hwd-tabs]')!;
  const ids = tabs.map((t) => t.dataset.hwdTab!);
  const motion = !app.reduce;

  let on = 0;
  let writing: gsap.core.Tween | null = null;
  const choose = (i: number, focus = false) => {
    if (i === on && !focus) return;
    on = i;
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
    });
    docs.forEach((d, k) => d.classList.toggle('is-on', k === i));
    benefits.forEach((b) => b.classList.toggle('is-on', b.dataset.hwdBenefit === ids[i]));
    if (focus) tabs[i].focus();
    // the strip keeps the chosen tab in view (only the strip moves, never the page)
    const t = tabs[i];
    if (t.offsetLeft < strip.scrollLeft || t.offsetLeft + t.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: t.offsetLeft - 16, behavior: motion ? 'smooth' : 'auto' });
    writing?.kill();
    writing = null;
    if (!motion) return;
    // (only the lines the sheet shows: a skeleton carries more empty rows than its foot lets through)
    const foot = docs[i].getBoundingClientRect().bottom;
    const lines = Array.from(docs[i].querySelectorAll<HTMLElement>('[data-doc-line], .doc-head')).filter((l) => l.getBoundingClientRect().top < foot);
    scope.gsap(() => {
      writing = gsap.fromTo(lines, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42, ease: 'power2.out', stagger: 0.05, delay: 0.08, clearProps: 'clipPath', onComplete: () => (writing = null) });
    });
  };

  tabs.forEach((t, i) => {
    scope.on(t, 'click', () => choose(i));
    scope.on(t, 'keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      const n = tabs.length;
      const to = k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowLeft' ? (i + n - 1) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      choose(to, true);
    });
  });
  benefits.forEach((b) => {
    const i = ids.indexOf(b.dataset.hwdBenefit!);
    scope.on(b, 'pointerenter', (e) => (e as PointerEvent).pointerType === 'mouse' && choose(i));
    scope.on(b, 'focus', () => choose(i));
    scope.on(b, 'click', () => choose(i));
  });
  benefits.forEach((b) => b.classList.toggle('is-on', b.dataset.hwdBenefit === ids[0]));
  scope.add(() => writing?.kill());
}
