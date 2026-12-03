/**
 * FAQ (components/Faq.astro, TASARIM.md §7.5): questions open one at a time; the opening answer's lines come up
 * one after another, a thin aqua line stands on its left, the other questions step back. The search narrows the
 * list as one types (question and answer both), and says how many remain. Closed answers stay findable by the
 * browser's own find (`hidden="until-found"`: a match opens its question).
 * Reduced motion: the same states, without movement.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { app } from '../core/app';
import type { Scope } from '../core/scope';
import { faqUi } from '../../data/site';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

export function setupFaqs(main: HTMLElement, scope: Scope) {
  main.querySelectorAll<HTMLElement>('[data-faq]').forEach((faq) => setupFaq(faq, scope));
}

function setupFaq(faq: HTMLElement, scope: Scope) {
  const list = faq.querySelector<HTMLElement>('[data-faq-list]')!;
  const items = Array.from(faq.querySelectorAll<HTMLElement>('[data-faq-item]')).map((li) => ({
    li,
    btn: li.querySelector<HTMLButtonElement>('[data-faq-btn]')!,
    panel: li.querySelector<HTMLElement>('[data-faq-a]')!,
    text: li.querySelector<HTMLElement>('.faq-a-text')!,
    hay: norm(li.textContent ?? ''),
    split: null as SplitText | null,
  }));
  let open: (typeof items)[number] | null = null;

  const shut = (it: (typeof items)[number], now = false) => {
    it.li.classList.remove('is-open');
    it.btn.setAttribute('aria-expanded', 'false');
    // after the answer has folded away: out of the page's text, but still found by the browser's find
    const hide = () => {
      if (!it.li.classList.contains('is-open')) it.panel.setAttribute('hidden', 'until-found');
    };
    if (now || app.reduce) hide();
    else scope.timeout(hide, 500);
  };
  const reveal = (it: (typeof items)[number]) => {
    if (open && open !== it) shut(open);
    open = it;
    it.panel.removeAttribute('hidden');
    it.li.classList.add('is-open');
    it.btn.setAttribute('aria-expanded', 'true');
    list.classList.add('has-open');
    if (app.reduce) return;
    // line by line: the lines rise out of their own masks, one after another
    scope.gsap(() => {
      it.split?.revert();
      it.split = SplitText.create(it.text, { type: 'lines', mask: 'lines', linesClass: 'faq-line' });
      gsap.fromTo(it.split.lines, { yPercent: 105 }, { yPercent: 0, duration: 0.62, ease: 'expo.out', stagger: 0.07, delay: 0.05, onComplete: () => {
        it.split?.revert();
        it.split = null;
      } });
    });
  };
  const toggle = (it: (typeof items)[number]) => {
    if (it.li.classList.contains('is-open')) {
      shut(it);
      open = null;
      list.classList.remove('has-open');
    } else reveal(it);
  };

  // with script: every answer starts folded (without it they all stand open)
  faq.classList.add('is-ready');
  for (const it of items) {
    shut(it, true);
    scope.on(it.btn, 'click', () => toggle(it));
    // the browser's find matched text in a folded answer: open it
    scope.on(it.panel, 'beforematch', () => reveal(it));
  }
  scope.add(() => {
    faq.classList.remove('is-ready');
    items.forEach((it) => it.split?.revert());
  });

  /* the search ------------------------------------------------------------------------------------------- */
  const search = faq.querySelector<HTMLElement>('[data-faq-search]');
  const input = faq.querySelector<HTMLInputElement>('[data-faq-input]');
  const count = faq.querySelector<HTMLElement>('[data-faq-count]');
  const empty = faq.querySelector<HTMLElement>('[data-faq-empty]');
  if (!search || !input) return;
  search.hidden = false;
  const filter = () => {
    const words = norm(input.value).split(' ').filter(Boolean);
    let shown = 0;
    for (const it of items) {
      const hit = words.every((w) => it.hay.includes(w));
      it.li.hidden = !hit;
      if (hit) shown++;
      else if (it === open) {
        shut(it, true);
        open = null;
        list.classList.remove('has-open');
      }
    }
    if (count) count.textContent = words.length ? faqUi.count(shown, items.length) : '';
    if (empty) empty.hidden = shown > 0;
  };
  scope.on(input, 'input', filter);
  // Escape clears the search
  scope.on(input, 'keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Escape' && input.value) {
      input.value = '';
      filter();
    }
  });
}
