/**
 * Who We Help (components/home/WhoWeHelp.astro, TASARIM.md §8.3): the routing line. “Orientation”: the rail slides
 * to the chosen row and settles, the old arms are pulled in and the new ones reach out, one pulse runs along the
 * rail and lights the services it reaches as it arrives; the chosen audience's signs open one after another. All of
 * it a little over half a second; a new choice by the visitor never waits for it (the light continues from wherever
 * it is). The choice is the visitor's: pointer, click or tap, arrow keys, and the scroll. As the page is scrolled
 * the choice moves down the audiences with it, one after another, each change played exactly as a pointer's;
 * a scroll faster than the changes never skips one (they follow each other as each lands). The page is never held
 * or moved for it. See “following the scroll” below.
 * As the block comes into view: the heading resolves word by word, the audience the scroll stands at is chosen and
 * the rail is drawn once. Phones and tablets (< 1080 px): no rail across; a short line goes down from the signs to
 * the services the audience is sent to. Reduced motion: every change is immediate.
 * The light is placed from the layout (router px), so wraps, fonts and widths never misplace it.
 * The choice is announced (`who:choose`, on the section) for the services shelf below (TASARIM.md §8.3, 8.4); a
 * choice the scroll made says so (`detail.auto`), and the visitor's own last choice stands in `data-chosen`.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { app, debug } from '../core/app';
import { whenNear } from '../core/dom';
import { followScroll, pointerMoved, screenTop, WAVER, type Follow } from '../core/follow-scroll';
import type { Scope } from '../core/scope';

const WIDE = '(min-width: 1080px)';

/** seconds: the change (a little over half a second in all) and the first drawing */
const T = {
  move: 0.44, // the rail slides to its row, the signs' column re-folds, the collecting line follows
  armsIn: 0.14, // the old arms are pulled in
  armsAt: 0.22, // the new arms reach out…
  armsOut: 0.22, // …over this long
  sparkAt: 0.2, // the pulse leaves the name…
  sparkRun: 0.2, // …and reaches the collecting line
  leg: [0.05, 0.15] as const, // down (or up) the collecting line: by distance, within these
  arm: 0.09, // along an arm to the service
  signsAt: 0.08, // the signs open one after another
  signsGap: 0.05,
  sign: 0.26,
  hover: 70, // ms a pointer rests on a name before it counts as a choice
};

/** the approved settling curve's relative (TASARIM.md §4.1): smootherstep of t^0.75 */
const settle = (t: number) => {
  const x = Math.pow(Math.min(1, Math.max(0, t)), 0.75);
  return x * x * x * (x * (6 * x - 15) + 10);
};

type Geo = {
  wide: boolean;
  x0: number; // where the rail leaves the name
  len: number; // rail length (to the collecting line)
  y: number; // the rail's row
  xc: number; // the collecting line
  b0: number; // its lit part, from…
  b1: number; // …to
  dim0: number; // its whisper, from…
  dim1: number; // …to
  arms: { k: number; y: number; w: number }[]; // the arms of the chosen route
  armY: number[]; // every service's row
  armW: number; // an arm's length
  open: number; // the open signs' height
};

export function initWho(main: HTMLElement, scope: Scope) {
  const root = main.querySelector<HTMLElement>('[data-who]');
  const router = root?.querySelector<HTMLElement>('[data-who-router]');
  const light = root?.querySelector<HTMLElement>('[data-who-light]');
  if (!root || !router || !light) return;
  const left = root.querySelector<HTMLElement>('[data-who-left]')!;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-who-tab]'));
  const names = tabs.map((t) => t.parentElement as HTMLElement);
  const texts = tabs.map((t) => t.querySelector<HTMLElement>('[data-who-text]')!);
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-who-panel]'));
  const inners = panels.map((p) => p.firstElementChild as HTMLElement);
  const svcs = Array.from(root.querySelectorAll<HTMLElement>('[data-who-svc]'));
  const rail = light.querySelector<HTMLElement>('[data-who-rail]')!;
  const spark = light.querySelector<HTMLElement>('[data-who-spark]')!;
  const node = light.querySelector<HTMLElement>('[data-who-node]')!;
  const dot = node.querySelector<HTMLElement>('[data-who-dot]')!;
  const bus = light.querySelector<HTMLElement>('[data-who-bus]')!;
  const busDim = light.querySelector<HTMLElement>('[data-who-bus-dim]')!;
  const arms = Array.from(light.querySelectorAll<HTMLElement>('[data-who-arm]'));
  const pulses = Array.from(light.querySelectorAll<HTMLElement>('[data-who-pulse]'));
  const routes = tabs.map((t) => (t.dataset.routes ?? '').split(' ').filter(Boolean).map(Number));
  const motion = !app.reduce;

  let sel = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-expanded') === 'true'));
  /** the light as it stands now (router px) */
  const now = { x0: 0, len: 0, y: 0, b0: 0, b1: 0 };
  const armNow = arms.map(() => 0);
  const panelNow: number[] = panels.map((_, i) => (i === sel ? -1 : 0)); // -1: open at its full height
  let geo: Geo | null = null;
  let tl: gsap.core.Timeline | null = null;
  let shown = false; // the first drawing has started (before it, the light waits)
  /** pulses on their way; the others wait, unseen, at the junction (and move with it: no jump when they set off) */
  const running = new Set<number>();
  /** performance.now() when the change (or the first drawing) playing now has landed: its services lit */
  let landed = 0;
  /** the choice following the scroll (core/follow-scroll.ts; set up below, once the layout is known) */
  let follow: Follow | null = null;

  /* --- the layout ------------------------------------------------------------------------------------------- */

  const wideNow = () => window.matchMedia(WIDE).matches;

  /** where everything stands once audience `s` is chosen (router px) */
  const measure = (s: number): Geo => {
    const wide = wideNow();
    const r = router.getBoundingClientRect();
    const open = Math.max(...inners.map((el) => el.offsetHeight));
    // an arm meets its service at the middle of the code it points at (the code sits on the name's baseline, a little
    // under the row's middle); a service out of the layout (narrow: not in the route) keeps its arm where it was
    const rows = svcs.map((el) => el.querySelector<HTMLElement>('.who-code')!.getBoundingClientRect());
    const armY = rows.map((b, k) => (b.height ? b.top - r.top + b.height / 2 : geo?.armY[k] ?? 0));
    const route = routes[s];
    if (wide) {
      const code = svcs[0].querySelector<HTMLElement>('.who-code')!.getBoundingClientRect();
      const armW = Math.min(44, Math.max(28, (code.left - r.left) * 0.06));
      const xc = Math.round(code.left - r.left - 14 - armW);
      // the chosen name's row once the signs have re-folded under it: the names above it keep only their own height
      let top = left.offsetTop;
      for (let j = 0; j < s; j++) top += names[j].offsetHeight;
      const t = texts[s];
      const y = Math.round(top + (t.offsetTop - names[s].offsetTop) + t.offsetHeight / 2);
      const x0 = Math.round(t.getBoundingClientRect().right - r.left + 20);
      const ys = route.map((k) => armY[k]);
      const b0 = Math.min(y, ...ys);
      const b1 = Math.max(y, ...ys);
      // the whisper of the collecting line spans every row the rail or an arm can take
      let lastTop = left.offsetTop;
      for (let j = 0; j < names.length - 1; j++) lastTop += names[j].offsetHeight;
      const tl = texts[names.length - 1];
      const yLast = lastTop + (tl.offsetTop - names[names.length - 1].offsetTop) + tl.offsetHeight / 2;
      const yFirst = left.offsetTop + (texts[0].offsetTop - names[0].offsetTop) + texts[0].offsetHeight / 2;
      return {
        wide, x0, len: Math.max(0, xc - x0), y, xc, b0, b1,
        dim0: Math.min(yFirst, armY[0]), dim1: Math.max(yLast, armY[armY.length - 1]),
        arms: route.map((k) => ({ k, y: armY[k], w: armW })), armY, armW, open,
      };
    }
    // narrow: one line of light down the left margin. Its node stands at the chosen name's row (where that row is
    // once the signs have re-folded under it), the collecting line runs from there to the services it reaches
    const xc = 6;
    let top = left.offsetTop;
    for (let j = 0; j < s; j++) top += names[j].offsetHeight;
    const t = texts[s];
    const y = Math.round(top + (t.offsetTop - names[s].offsetTop) + t.offsetHeight / 2);
    const yFirst = left.offsetTop + (texts[0].offsetTop - names[0].offsetTop) + texts[0].offsetHeight / 2;
    const code = svcs[0].querySelector<HTMLElement>('.who-code')!.getBoundingClientRect();
    const armW = Math.max(8, code.left - r.left - xc - 10);
    const ys = route.map((k) => armY[k]);
    return {
      wide, x0: xc, len: 0, y, xc, b0: Math.min(y, ...ys), b1: Math.max(y, ...ys),
      dim0: Math.min(yFirst, armY[0]), dim1: Math.max(y, armY[armY.length - 1]),
      arms: route.map((k) => ({ k, y: armY[k], w: armW })), armY, armW, open,
    };
  };

  /** an arm as long as `armNow` says (its dot shows only once it has left the collecting line) */
  const armTo = (a: HTMLElement, k: number, g: Geo | null = geo) => {
    if (g) a.style.transform = `translate3d(${g.xc}px, ${g.armY[k]}px, 0)`;
    a.style.width = `${armNow[k]}px`;
    a.style.visibility = armNow[k] > 0.5 ? '' : 'hidden';
  };

  /** the light, drawn as `now` says */
  const paint = (g: Geo) => {
    rail.style.transform = `translate3d(${now.x0}px, ${now.y}px, 0)`;
    rail.style.width = `${now.len}px`;
    node.style.transform = `translate3d(${now.x0 + now.len}px, ${now.y}px, 0)`;
    bus.style.transform = `translate3d(${g.xc}px, ${now.b0}px, 0)`;
    bus.style.height = `${Math.max(0, now.b1 - now.b0)}px`;
    busDim.style.transform = `translate3d(${g.xc}px, ${g.dim0}px, 0)`;
    busDim.style.height = `${Math.max(0, g.dim1 - g.dim0)}px`;
    arms.forEach((a, k) => armTo(a, k, g));
    pulses.forEach((p, k) => {
      if (!running.has(k)) gsap.set(p, { x: g.xc, y: now.y });
    });
  };

  const setPanels = () => {
    panels.forEach((p, i) => {
      const h = panelNow[i];
      p.style.height = h < 0 ? '' : `${h}px`;
      p.classList.toggle('is-closing', !p.classList.contains('is-open') && h > 0);
    });
  };

  /** stand exactly as audience `sel` says, at once (first layout, a resize, reduced motion, an interrupted drawing) */
  const snap = () => {
    tl?.kill();
    tl = null;
    // everything stands as the choice says before anything is measured (the light is placed from that layout)
    panels.forEach((_, i) => (panelNow[i] = i === sel ? -1 : 0));
    setPanels();
    gsap.set(svcs, { clearProps: 'opacity,transform' });
    const g = (geo = measure(sel));
    root.style.setProperty('--who-open', `${g.open}px`);
    Object.assign(now, { x0: g.x0, len: shown ? g.len : 0, y: g.y, b0: shown ? g.b0 : g.y, b1: shown ? g.b1 : g.y });
    arms.forEach((_, k) => (armNow[k] = shown && routes[sel].includes(k) ? g.armW : 0));
    svcs.forEach((el, k) => el.classList.toggle('is-on', shown && routes[sel].includes(k)));
    running.clear();
    gsap.set([spark, ...pulses], { opacity: 0 });
    gsap.set(dot, { scale: shown ? 1 : 0 });
    paint(g);
    light.classList.add('is-ready');
  };

  /* --- choosing --------------------------------------------------------------------------------------------- */

  /** `auto`: the scroll made this choice, not the visitor (the shelf below follows only the visitor's) */
  const mark = (s: number, auto = false) => {
    tabs.forEach((t, i) => t.setAttribute('aria-expanded', String(i === s)));
    panels.forEach((p, i) => p.classList.toggle('is-open', i === s));
    root.dataset.audience = String(s);
    if (!auto) root.dataset.chosen = String(s);
    root.dispatchEvent(new CustomEvent('who:choose', { bubbles: true, detail: { audience: s, routes: routes[s], auto } }));
  };

  /** the signs of the chosen audience open one after another */
  const openSigns = (t: gsap.core.Timeline, s: number, at: number) => {
    const items = Array.from(panels[s].querySelectorAll<HTMLElement>('.who-sign'));
    items.forEach((li, k) => {
      const path = li.querySelector('path');
      const text = li.querySelector('span');
      const t0 = at + k * T.signsGap;
      if (path) t.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: T.sign, ease: 'power2.out' }, t0);
      if (text) t.fromTo(text, { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: T.sign, ease: 'power3.out', clearProps: 'opacity,transform' }, t0);
    });
  };

  /** one pulse: along the rail (wide), down or up the collecting line, out along each arm; a service lights as
   *  its pulse arrives. Returns when the last of them is lit (s, on the timeline) */
  const sendPulse = (t: gsap.core.Timeline, g: Geo, at: number) => {
    let t1 = at;
    let land = at;
    if (g.wide && g.len > 0) {
      t.set(spark, { x: 0, opacity: 0 }, at);
      t.to(spark, { opacity: 1, duration: 0.09, ease: 'power1.out' }, at);
      t.to(spark, { x: () => now.len + 36, duration: T.sparkRun, ease: 'power1.in' }, at);
      t.to(spark, { opacity: 0, duration: 0.1 }, at + T.sparkRun - 0.04);
      t.set(spark, { x: 0 }, at + T.sparkRun + 0.1); // back to the rail's start, unseen
      t1 = at + T.sparkRun;
    }
    g.arms.forEach(({ k, y }) => {
      const p = pulses[k];
      const dy = Math.abs(y - g.y);
      const leg = Math.min(T.leg[1], Math.max(T.leg[0], dy / 1900));
      t.add(() => running.add(k), t1 - 0.06);
      t.fromTo(p, { x: g.xc, y: g.y, opacity: 0 }, { opacity: 1, duration: 0.08, ease: 'power1.out', immediateRender: false }, t1 - 0.06);
      t.to(p, { y, duration: leg, ease: 'none' }, t1);
      t.to(p, { x: g.xc + g.armW + 3, duration: T.arm, ease: 'power1.out' }, t1 + leg);
      t.add(() => svcs[k].classList.add('is-on'), t1 + leg + T.arm * 0.7);
      land = Math.max(land, t1 + leg + T.arm * 0.7);
      // back to the junction once it is out (unseen; it waits there for the next choice)
      t.add(() => {
        running.delete(k);
        gsap.set(p, { x: g.xc, y: now.y });
      }, t1 + leg + T.arm * 0.8 + 0.22);
      t.to(p, { opacity: 0, duration: 0.15, ease: 'power1.in' }, t1 + leg + T.arm * 0.8);
    });
    return land;
  };

  /** `auto`: a change the scroll makes (see “following the scroll”); the visitor's own choice holds until the scroll
   *  next passes a change */
  const choose = (s: number, auto = false) => {
    if (!auto) follow?.drop();
    if (s === sel) return;
    // where the signs' column stands now (read before anything changes: the classes below fold the old panel)
    const pFrom = panelNow.map((h, i) => (h < 0 ? panels[i].offsetHeight : h));
    sel = s;
    mark(s, auto);
    if (!motion || !shown) {
      snap();
      return;
    }
    tl?.kill();
    const on = routes[s];
    const cut = [...running]; // pulses of the choice this one cuts short: they fade where they are
    // the final layout, measured (the chosen panel open, the others folded), then back to where it stands: all in
    // this task, nothing of it is painted
    panels.forEach((p, i) => (p.style.height = i === s ? '' : '0px'));
    const g = (geo = measure(s));
    root.style.setProperty('--who-open', `${g.open}px`);
    const from = { ...now };
    const pTo = panels.map((_, i) => (i === s ? g.open : 0));
    panels.forEach((_, i) => (panelNow[i] = pFrom[i]));
    setPanels();
    // services leave the route at once (their colour eases out by itself); the new ones light as the pulse arrives
    svcs.forEach((el, k) => {
      if (!on.includes(k)) el.classList.remove('is-on');
    });
    const t = (tl = gsap.timeline({
      onComplete: () => {
        panels.forEach((_, i) => (panelNow[i] = i === s ? -1 : 0));
        setPanels();
        tl = null;
      },
    }));
    if (cut.length) {
      t.to(cut.map((k) => pulses[k]), { opacity: 0, duration: 0.1, ease: 'power1.in' }, 0);
      t.add(() => cut.forEach((k) => running.delete(k)), 0.1);
    }
    t.to(spark, { opacity: 0, duration: 0.08 }, 0);
    t.to(dot, { scale: 1, duration: 0.16, ease: 'power2.out' }, 0);
    const p = { e: 0 };
    t.to(p, {
      e: 1,
      duration: T.move,
      ease: settle,
      onUpdate: () => {
        const e = p.e;
        now.x0 = from.x0 + (g.x0 - from.x0) * e;
        now.len = from.len + (g.len - from.len) * e;
        now.y = from.y + (g.y - from.y) * e;
        now.b0 = from.b0 + (g.b0 - from.b0) * e;
        now.b1 = from.b1 + (g.b1 - from.b1) * e;
        panels.forEach((_, i) => (panelNow[i] = pFrom[i] + (pTo[i] - pFrom[i]) * e));
        setPanels();
        paint(g);
      },
    }, 0);
    // arms: the old ones in, the new ones out (an arm both routes share stays)
    arms.forEach((a, k) => {
      const want = on.includes(k) ? g.armW : 0;
      if (want === 0 && armNow[k] > 0) {
        t.to(armNow, { [k]: 0, duration: T.armsIn, ease: 'power2.in', onUpdate: () => armTo(a, k) }, 0);
      } else if (want > 0 && armNow[k] < want) {
        t.to(armNow, { [k]: want, duration: T.armsOut, ease: 'power2.out', onUpdate: () => armTo(a, k) }, T.armsAt);
      }
    });
    openSigns(t, s, T.signsAt);
    const land = sendPulse(t, g, T.sparkAt);
    landed = performance.now() + Math.max(land, T.move) * 1000;
  };

  /* --- the first drawing (as the block comes into view) ------------------------------------------------------ */

  const draw = () => {
    shown = true;
    if (!motion) {
      snap();
      return;
    }
    tl?.kill();
    const g = (geo = measure(sel));
    root.style.setProperty('--who-open', `${g.open}px`);
    router.classList.remove('is-waiting');
    Object.assign(now, { x0: g.x0, len: 0, y: g.y, b0: g.y, b1: g.y });
    arms.forEach((_, k) => (armNow[k] = 0));
    paint(g);
    const t = (tl = gsap.timeline({ onComplete: () => (tl = null) }));
    openSigns(t, sel, 0.08);
    const draw0 = 0.04;
    const drawRun = g.wide ? 0.46 : 0;
    if (g.wide) {
      // the rail is drawn from the name to the collecting line, its head lit
      const q = { v: 0 };
      t.to(q, { v: 1, duration: drawRun, ease: 'power2.inOut', onUpdate: () => {
        now.len = g.len * q.v;
        paint(g);
        gsap.set(spark, { x: now.len + 6, opacity: Math.min(1, q.v / 0.12, (1 - q.v) / 0.1) });
      } }, draw0);
      t.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.22, ease: 'back.out(2.2)' }, draw0 + drawRun - 0.06);
      t.set(spark, { x: 0, opacity: 0 }, draw0 + drawRun + 0.05);
    }
    // narrow: the node comes up at the chosen name, the line runs down from it
    if (!g.wide) t.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.22, ease: 'back.out(2.2)' }, draw0);
    const b = { v: 0 };
    const t1 = draw0 + drawRun;
    t.to(b, { v: 1, duration: 0.18, ease: 'power2.out', onUpdate: () => {
      now.b0 = g.y + (g.b0 - g.y) * b.v;
      now.b1 = g.y + (g.b1 - g.y) * b.v;
      paint(g);
    } }, t1 - 0.02);
    g.arms.forEach(({ k }) => {
      t.to(armNow, { [k]: g.armW, duration: T.armsOut, ease: 'power2.out', onUpdate: () => armTo(arms[k], k) }, t1 + 0.04);
    });
    const land = sendPulse(t, { ...g, len: 0, wide: false }, t1 + 0.02);
    landed = performance.now() + Math.max(land, t1 + 0.04 + T.armsOut) * 1000;
  };

  /* --- input ------------------------------------------------------------------------------------------------ */

  // (every choice re-enters the page's gsap.context: what it starts is reverted when the page leaves)
  const pick = (i: number) => scope.gsap(() => choose(i));
  // a pointer at rest is no choice when the page scrolls a name under it: the browser re-targets a still pointer after
  // a scroll (enter events at the same place), and that would turn the choice against the one the scroll is making.
  // Only a pointer that has itself moved chooses: its place is compared with its last move (before any move, a scroll
  // in the last 0.3 s means it was the page that moved)
  const moved = pointerMoved(scope);
  let hoverTimer = 0;
  let hoverOn = -1;
  const rest = (e: Event, i: number) => {
    const p = e as PointerEvent;
    if (p.pointerType !== 'mouse' || hoverOn === i || !moved(p)) return;
    window.clearTimeout(hoverTimer);
    hoverOn = i;
    hoverTimer = scope.timeout(() => {
      hoverOn = -1;
      choose(i);
    }, T.hover);
  };
  const leave = () => {
    window.clearTimeout(hoverTimer);
    hoverOn = -1;
  };
  tabs.forEach((tab, i) => {
    scope.on(tab, 'click', () => pick(i));
    if (app.finePointer) {
      scope.on(tab, 'pointerenter', (e) => rest(e, i));
      // (a name the page brought under a still pointer is chosen once the pointer moves on it)
      scope.on(tab, 'pointermove', (e) => {
        if (i !== sel) rest(e, i);
      });
      scope.on(tab, 'pointerleave', leave);
    }
    scope.on(tab, 'keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      const n = tabs.length;
      const to = k === 'ArrowDown' || k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowUp' || k === 'ArrowLeft' ? (i + n - 1) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      tabs[to].focus();
      pick(to);
    });
  });

  // the row of names on narrow screens: a chosen name that stands half outside the row comes fully into it
  // (the row only, never the page)
  const row = root.querySelector<HTMLElement>('[data-who-names]')!;
  scope.on(root, 'who:choose', () => {
    if (wideNow() || row.scrollWidth <= row.clientWidth) return;
    const b = tabs[sel].getBoundingClientRect();
    const rb = row.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    // to the row's start, where the row snaps (aligning its end instead would be snapped back, half outside)
    if (b.left < rb.left + pad - 1 || b.right > rb.right - pad + 1) row.scrollBy({ left: b.left - rb.left - pad, behavior: motion ? 'smooth' : 'auto' });
  });

  /* --- following the scroll --------------------------------------------------------------------------------- */
  // As the page is scrolled the choice moves with it, down the audiences one after another (and back up), each change
  // played exactly as a pointer's (core/follow-scroll.ts: order, no skipping, the visitor's own choice, out of sight).
  // Where: the routing's middle passing the middle of the screen (below the header) is the change between the two
  // middle audiences; the others lie one spacing before and after it, the spacing chosen so the first change comes
  // just as the whole routing has come into sight below the header and the last just before it starts to leave (in
  // both directions, the waver included). So every change is seen whole, with all the names and services around it,
  // at the same pace; the first audience is drawn as the routing comes in, the last stays as it goes. (A screen too
  // short for that keeps the changes at least 150 px apart.) A change lands as its services light.
  const n = tabs.length;
  follow = followScroll(scope, {
    el: router,
    count: n,
    place: () => {
      const r = router.getBoundingClientRect();
      const vh = window.innerHeight;
      const top = screenTop();
      const vis = vh - top;
      // the outermost change (one spacing and a waver from the middle) still finds the routing 8 px inside the screen
      const gap = Math.min(vis * 0.3, Math.max(150, (vis - r.height - 16) / (2 * (1 + WAVER))));
      return { u: (n - 1) / 2 + (top + vis / 2 - (r.top + r.height / 2)) / gap, seen: r.bottom > top && r.top < vh };
    },
    current: () => sel,
    landed: () => landed,
    ready: () => shown,
    motion,
    play: (s) => choose(s, true),
    // out of sight (or before the first drawing): stand there at once
    put: (s) => {
      sel = s;
      mark(s, true);
      snap();
    },
  });

  /* --- layout changes, visibility -------------------------------------------------------------------------- */

  const relayout = () => {
    if (!tl) snap();
    else {
      tl.progress(1);
      snap();
    }
    // the spacing follows the screen: where the scroll stands is read again, and stood at at once
    follow?.reread();
  };
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW && !wideNow() === !geo?.wide) return;
    lastW = window.innerWidth;
    relayout();
  });
  document.fonts?.ready.then(scope.guard(relayout));

  // the weekly beat runs only while the block is seen
  const live = scope.observe(new IntersectionObserver((entries) => root.classList.toggle('is-live', entries.some((e) => e.isIntersecting))));
  live.observe(root);

  // the first state, then the drawing as the routing comes into view
  if (motion) router.classList.add('is-waiting');
  scope.add(() => {
    tl?.kill();
    router.classList.remove('is-waiting');
    light.classList.remove('is-ready');
    root.classList.remove('is-live');
  });
  snap();
  if (motion) {
    const title = root.querySelector<HTMLElement>('[data-who-title]');
    const lead = root.querySelector<HTMLElement>('[data-who-lead]');
    const words = title ? SplitText.create(title, { type: 'words', wordsClass: 'ww' }) : null;
    const lines = lead ? SplitText.create(lead.querySelectorAll('p'), { type: 'lines', mask: 'lines' }) : null;
    if (words) gsap.set(words.words, { opacity: 0, yPercent: 18, filter: 'blur(10px)' });
    if (lines) gsap.set(lines.lines, { yPercent: 110 });
    whenNear(scope, title ?? root, () => {
      const t = gsap.timeline({ defaults: { ease: 'expo.out' } });
      if (words) t.to(words.words, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.0, stagger: 0.07 }, 0);
      if (lines) t.to(lines.lines, { yPercent: 0, duration: 0.95, stagger: 0.07 }, 0.18);
      t.add(() => {
        words?.revert();
        lines?.revert();
      });
    });
    whenNear(scope, router, draw);
  } else {
    shown = true;
    snap();
  }

  if (debug()) {
    (window as unknown as { __who: unknown }).__who = {
      choose: (s: number) => choose(s),
      sel: () => sel,
      shown: () => shown,
      playing: () => !!tl,
      geo: () => geo,
      now: () => ({ ...now, arms: armNow.slice(), panels: panelNow.slice() }),
      // following the scroll
      goal: () => follow?.goal() ?? sel,
      along: () => follow?.along() ?? 0,
      queue: () => follow?.queue() ?? [],
      chosen: () => root.dataset.chosen ?? null,
    };
    scope.add(() => delete (window as unknown as { __who?: unknown }).__who);
  }
}
