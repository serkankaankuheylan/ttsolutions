/**
 * The home page's closing (TASARIM.md §8.9): the shared closing call (components/Closing.astro,
 * scripts/components/closing.ts: horizon, heading, the object out of its dots, the pulse on hovering the button)
 * with two things of its own.
 * - The rail that comes down from the week ruler's zero (Engagement Options, the 30-minute discovery meeting) goes on
 *   through the closing: down beside its words, then along to the rail of what happens next (form, reply, a time)
 *   and on it to the button. It is drawn as the button comes into view, and as it reaches the button the light runs
 *   once round the button's edge (this block's own light waits for it: `charge="page"`). Read from the layout: the
 *   zero's x is the ruler's, the joint is the end of the next-steps rail. Phones: the rail keeps to the gutter and
 *   comes into the button's left edge.
 * - The light on the waiting sphere follows the pointer (a soft highlight over the sphere in the picture), and stops
 *   when it has arrived.
 * Reduced motion: the rail stands drawn; the light stays where it rests.
 */
import { gsap } from 'gsap';
import { app } from '../core/app';
import { whenNear } from '../core/dom';
import type { Scope } from '../core/scope';
import { charge } from '../components/closing';

/** the sphere in the closing's picture (exec/00-owner, 1050 × 747): its centre and radius */
const SPHERE = { cx: 524, cy: 252, r: 123, w: 1050, h: 747 };
/** s: the rail's turn along to the joint, then its light along the next-steps rail into the button */
const T = { along: 0.34, steps: 0.32 };
/** the height on the screen (from its top) the rail's tip keeps to as the visitor scrolls */
const READ_AT = 0.72;

export function initHomeClosing(main: HTMLElement, scope: Scope) {
  const section = main.querySelector<HTMLElement>('[data-closing]');
  const zero = main.querySelector<HTMLElement>('[data-eng-rail]');
  if (!section || !zero) return;
  const btn = section.querySelector<HTMLElement>('[data-closing-btn]');
  const steps = section.querySelector<HTMLElement>('[data-closing-rail]');
  const scene = section.querySelector<HTMLElement>('[data-closing-scene]');
  if (!btn || !steps) return;
  const motion = !app.reduce;

  /* --- the rail: from the closing's top, at the ruler's zero, to the button ------------------------------- */

  // the rail is drawn as the ruler's own (styles/engagement.css `.eng-rail`, `.hc-beam`): the same element, colour,
  // light and thickness at the same x on both sides of the closing's top edge, so the two read as one beam (an SVG
  // stroke beside it was a shade brighter and thicker, and its joint showed in device pixels)
  const down = document.createElement('i');
  down.className = 'hc-beam hc-down';
  const along = document.createElement('i');
  along.className = 'hc-beam hc-along';
  const head = document.createElement('i');
  head.className = 'hc-head';
  [down, along, head].forEach((el) => {
    el.setAttribute('aria-hidden', 'true');
    section.append(el);
  });

  // the light along the next-steps rail, from its far node into the button (a short bright line; beside the rail,
  // not in it: the rail is a list)
  const run = document.createElement('i');
  run.className = 'hc-steps-run';
  run.setAttribute('aria-hidden', 'true');
  const act = steps.parentElement ?? section;
  act.append(run);

  // the route: down (`down` px) at the zero's x, then along (`along` px) to the joint
  let g = { x0: 0, x1: 0, down: 0, along: 0, total: 1, wide: true };
  const half = (v: number) => Math.round(v * 2) / 2;
  const measure = () => {
    const s = section.getBoundingClientRect();
    const z = zero.getBoundingClientRect();
    // (the ruler's own x, exactly: not rounded, so the two halves of the beam are the same pixels)
    const x0 = z.left + z.width / 2 - s.left;
    const wide = window.matchMedia('(min-width: 1080px)').matches;
    let y1: number;
    let x1: number;
    if (wide) {
      // to the next-steps rail's line (closing.css: 3 px under its top), at its last node (what comes before the
      // meeting: choosing a time); the light then goes on along that rail into the button
      const r = steps.getBoundingClientRect();
      const nodes = steps.querySelectorAll('li > i');
      const last = nodes[nodes.length - 1]?.getBoundingClientRect();
      y1 = half(r.top + 3.5 - s.top);
      x1 = last ? last.left + last.width / 2 - s.left : r.right - 3 - s.left;
    } else {
      // phones and tablets: down the gutter, into the button's left edge
      const b = btn.getBoundingClientRect();
      y1 = half(b.top + b.height / 2 - s.top);
      x1 = b.left - s.left;
    }
    const along_ = Math.abs(x0 - x1);
    g = { x0, x1, down: y1, along: along_, total: y1 + along_ || 1, wide };
    down.style.left = `${x0}px`;
    along.style.top = `${y1}px`;
    // the light along the next-steps rail: from its last node to its first (under the button), in the button
    // row's own px
    const nodes = Array.from(steps.querySelectorAll('li > i')).map((n) => n.getBoundingClientRect());
    if (wide && nodes.length > 1) {
      const ar = act.getBoundingClientRect();
      const a = nodes[nodes.length - 1].left + nodes[nodes.length - 1].width / 2 - ar.left;
      const b = nodes[0].left + nodes[0].width / 2 - ar.left;
      run.style.left = `${(a - 18).toFixed(1)}px`;
      run.style.top = `${(steps.getBoundingClientRect().top - ar.top + 2).toFixed(1)}px`;
      run.style.setProperty('--run-w', `${(a - b).toFixed(1)}px`);
    }
  };

  /** the route drawn to `len` px of it (its tip lit while it moves): down, then (round the corner, the two parts
   *  abutting, not overlapping: no brighter corner) along to the joint */
  const at = (len: number) => {
    const l = Math.max(0, Math.min(g.total, len));
    const dn = Math.min(l, g.down);
    const al = Math.max(0, l - g.down);
    const dir = Math.sign(g.x1 - g.x0) || -1;
    down.style.height = `${dn + (al > 0 ? 0.75 : 0)}px`;
    along.style.width = `${Math.max(0, al - 0.75)}px`;
    along.style.left = dir < 0 ? `${g.x0 - al}px` : `${g.x0 + 0.75}px`;
    head.style.transform = `translate(${(l <= g.down ? g.x0 : g.x0 + dir * al).toFixed(2)}px, ${dn.toFixed(2)}px)`;
  };

  let drawn = 0; // px of the way down, drawn (it never goes back up)
  let arrived = false;

  /** the arrival: along to the joint, the light along the next-steps rail into the button, the button's edge */
  const arrive = (instant: boolean) => {
    if (arrived) return;
    arrived = true;
    drawn = g.down;
    if (instant || !motion) {
      at(g.total);
      head.style.opacity = '0';
      return;
    }
    const o = { l: g.down };
    scope.gsap(() => {
      const tl = gsap.timeline();
      tl.to(o, { l: g.total, duration: T.along, ease: 'power2.out', onUpdate: () => at(o.l) }, 0);
      tl.to(head, { opacity: 0, duration: 0.16 }, T.along - 0.06);
      if (g.wide) {
        tl.add(() => {
          run.classList.remove('is-on');
          void run.offsetWidth;
          run.classList.add('is-on');
        }, T.along);
        tl.add(() => charge(btn, scope), T.along + T.steps);
      } else tl.add(() => charge(btn, scope), T.along);
    });
  };

  // the tip keeps to this height on the screen while the visitor scrolls (the page never stops; it moves with the
  // page, so the page's own whole pixels are its own)
  const follow = (instant = false) => {
    if (arrived) return;
    const reach = window.innerHeight * READ_AT - section.getBoundingClientRect().top;
    if (reach <= drawn) return;
    drawn = Math.min(g.down, reach);
    if (drawn >= g.down - 0.5) return arrive(instant);
    head.style.opacity = drawn > 0 ? '1' : '0';
    at(drawn);
  };

  const layout = () => {
    measure();
    if (arrived) at(g.total);
    else {
      drawn = Math.min(drawn, g.down);
      at(drawn);
      // a page opened (or returned to) below it: as it ends, without playing
      follow(true);
    }
  };
  head.style.opacity = '0';
  if (!motion) {
    measure();
    arrived = true;
    at(g.total);
  } else {
    layout();
    if (app.lenis) {
      const lenis = app.lenis;
      scope.add(lenis.on('scroll', () => follow()));
    } else scope.on(window, 'scroll', () => follow(), { passive: true });
  }
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    layout();
  });
  document.fonts?.ready.then(scope.guard(layout));

  /* --- the light on the waiting sphere follows the pointer --------------------------------------------- */

  let glint: HTMLElement | null = null;
  if (scene) {
    glint = document.createElement('i');
    glint.className = 'hc-glint';
    glint.setAttribute('aria-hidden', 'true');
    glint.style.left = `${((SPHERE.cx - SPHERE.r) / SPHERE.w) * 100}%`;
    glint.style.top = `${((SPHERE.cy - SPHERE.r) / SPHERE.h) * 100}%`;
    glint.style.width = `${((2 * SPHERE.r) / SPHERE.w) * 100}%`;
    glint.style.height = `${((2 * SPHERE.r) / SPHERE.h) * 100}%`;
    scene.append(glint);
    // it lights once the object has resolved out of its dots (closing.ts: from 0.15 s, 1.3 s)
    whenNear(scope, section, () => scope.timeout(() => glint?.classList.add('is-on'), motion ? 1600 : 0), '0px 0px -18% 0px');

    if (motion && app.finePointer) {
      const light = { x: 34, y: 30 };
      const apply = () => {
        glint!.style.setProperty('--lx', `${light.x.toFixed(2)}%`);
        glint!.style.setProperty('--ly', `${light.y.toFixed(2)}%`);
      };
      const to = scope.gsap(() => [gsap.quickTo(light, 'x', { duration: 0.9, ease: 'power3.out' }), gsap.quickTo(light, 'y', { duration: 0.9, ease: 'power3.out', onUpdate: apply })])!;
      scope.on(section, 'pointermove', (e) => {
        const pe = e as PointerEvent;
        if (pe.pointerType !== 'mouse') return;
        const gr = glint!.getBoundingClientRect();
        const dx = pe.clientX - (gr.left + gr.width / 2);
        const dy = pe.clientY - (gr.top + gr.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / (gr.width * 2.2)); // far away: the light at the sphere's edge that way
        to[0](50 + (dx / d) * 24 * k);
        to[1](50 + (dy / d) * 24 * k);
      });
      scope.on(section, 'pointerleave', () => {
        to[0](34);
        to[1](30);
      });
    }
  }

  scope.add(() => {
    down.remove();
    along.remove();
    head.remove();
    run.remove();
    glint?.remove();
  });
}
