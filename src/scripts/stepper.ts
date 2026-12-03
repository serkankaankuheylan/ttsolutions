/**
 * One gesture, one step: the input layer of “Built for execution” (the owner's model since 19 Nov 2026:
 * “Her seferde bir scroll zorunlu olacak. Bir güçlü scroll ile birden fazla adım atlanmayacak.”).
 *
 * The section holds a short stretch of page with one resting place per step. While the page is in that stretch,
 * wheel, touch and the scrolling keys are taken: each gesture moves exactly one step, however strong (a trackpad's
 * momentum tail is part of the gesture that started it), and the page glides to that step's place. The stretch is
 * held on screen, so that glide is invisible; it only keeps the page position, the scrollbar and history in step.
 *
 *  - Arriving (22 Nov 2026, as on the Mavi Protein site: “sadece section gelir gelmez sabitlensin”): nothing but
 *    the visitor's own scroll moves the page. It brings the section up at its own pace, and in the frame the
 *    section takes hold the page stops there, on the first step (from above) or the last (from below); what is
 *    left of that gesture is spent. Nothing is glided, pulled or settled: a scroll that ends short of the section
 *    leaves it exactly where it stopped. Touch scrolls natively; a fling that carries the page in is put back on
 *    the edge once it has stopped (inside the held stretch nothing visible moves).
 *  - Leaving: at the first or last step, a new gesture outward is not taken: the page simply scrolls on.
 *  - A new gesture is a wheel input after a quiet moment; a push that is clearly stronger than the tail it
 *    interrupts, once the gesture before it has passed its peak (a swipe speeds up before it slows down, and a
 *    mouse wheel sends larger deltas the faster it turns: growing stronger is not a second gesture); a real turn
 *    the other way (a few px of wobble as a finger lifts is not one); a new touch; or a key press (held keys do not
 *    repeat steps). Two steps are never closer together than a hand can make two gestures.
 *  - Anything else that moves the page (scrollbar, find, Home/End, focus) is followed: the scene shows the step
 *    nearest to where the page is, and the stretch is taken again from there.
 *  - Never while the menu is open (Lenis stopped), on the header, or for pinch/ctrl-zoom.
 */
import type Lenis from 'lenis';

export type How = 'step' | 'enter' | 'sync';
export interface StepperOptions {
  lenis: Lenis | null;
  count: number;
  /** page scroll position of step i, read live (the layout may change) */
  at: (i: number) => number;
  /** show step i; dir is the direction of travel */
  go: (i: number, dir: 1 | -1, how: How) => void;
  /** events on these targets are never taken */
  ignore: (target: EventTarget | null) => boolean;
  /** the page is not ours to move right now */
  paused: () => boolean;
}
export interface Stepper {
  current(): number;
  engaged(): boolean;
  /** bring the page and the scene to step i (focus, links) */
  to(i: number): void;
  /** the layout changed: put the page back on the current step's place */
  resync(): void;
  destroy(): void;
}

const QUIET = 260; // ms without wheel input: the gesture is over (a trackpad's momentum keeps it alive; a wheel turned on is one)
const FRESH = 1.6; // a wheel push this much stronger than the tail it interrupts starts a new gesture …
const SPENT = 0.5; // … but only when that tail has fallen under this share of the gesture's strongest input
const TURN = 16; // px travelled against the gesture's direction: the visitor has turned round, a new gesture
/** ms: a second gesture back this soon after a step back goes straight to the first step (owner, 22 Nov 2026:
 *  going back card by card is tiring; one step back to look again, the next one takes you to the start, the one
 *  after that out). A pause longer than this, and gestures back are single steps again */
const AGAIN = 1500;
const FLING = 4000; // ms after a finger left the screen in which a moving page is taken for its fling
const APART = 120; // ms: no two steps closer than this (no hand makes two gestures that fast)
const SWIPE = 26;
const FLICK = 10; // px: a finger that leaves the screen after at least this much has made its step too // px a finger travels before a touch is a step
const GLIDE = 0.65; // s the page takes to the step's place
const EDGE = 2; // px of slack at the ends of the stretch
const CATCH_AFTER = 1500; // ms after the last touch or wheel in which a scroll into the stretch is a fling to catch
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createStepper(o: StepperOptions): Stepper {
  const { lenis, count } = o;
  const first = () => o.at(0);
  const last = () => o.at(count - 1);
  const now = () => performance.now();
  const target = () => (lenis ? lenis.targetScroll : window.scrollY);
  const inside = (y: number) => y >= first() - EDGE && y <= last() + EDGE;
  const nearest = (y: number) => {
    let best = 0;
    for (let i = 1; i < count; i++) if (Math.abs(o.at(i) - y) < Math.abs(o.at(best) - y)) best = i;
    return best;
  };
  const prevent = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };

  let cur = 0;
  let engaged = false;
  let armed = true;
  let lastWheel = -1e9;
  let lastDir = 0; // the direction of the gesture under way
  let peak = 0; // its strongest input so far
  let against = 0; // px that have come against its direction, in a row
  let lastStep = -1e9;
  let lastBack = -1e9; // when the last step back was taken (a step forward forgets it)
  let lastInput = -1e9;
  /** an arrival under way: the visitor's scroll is aimed past the edge of the stretch and has not reached it yet */
  let run: { dir: 1 | -1; edge: number; cap: number; aim: number } | null = null;
  /** native scrolling only: the place the page was stopped on, kept for a moment against the browser's own glide */
  let pinY = 0;
  let pinUntil = 0;
  const mags: number[] = [];
  let side: 'above' | 'below' = 'above';
  let touch: { y0: number; dy: number; decided: '' | 'take' | 'free'; stepped: boolean } | null = null;
  let lastTouch = -1e9; // when a finger was last on the screen
  let pinMax = 0; // how long at most the page is kept on the place it was stopped
  let carried = false; // a finger is carrying the page through the stretch it has just entered: the section holds its step meanwhile
  let driving = false;
  let raf = 0;
  let stopTimer = 0;

  /* the page glides to a step's place (with Lenis through Lenis, so the two never disagree) */
  const drive = (i: number, dur = GLIDE) => {
    const to = Math.round(o.at(i));
    driving = true;
    pinUntil = 0;
    if (lenis) {
      if (dur <= 0) {
        lenis.scrollTo(to, { immediate: true, force: true });
        requestAnimationFrame(() => (driving = false));
      } else lenis.scrollTo(to, { duration: dur, easing: easeInOut, force: true, onComplete: () => (driving = false) });
      return;
    }
    cancelAnimationFrame(raf);
    const from = window.scrollY;
    const t0 = now();
    if (dur <= 0 || Math.abs(to - from) < 1) {
      window.scrollTo(0, to);
      requestAnimationFrame(() => (driving = false));
      return;
    }
    const tick = () => {
      const k = Math.min(1, (now() - t0) / (dur * 1000));
      window.scrollTo(0, from + (to - from) * easeInOut(k));
      if (k < 1) raf = requestAnimationFrame(tick);
      else requestAnimationFrame(() => (driving = false));
    };
    raf = requestAnimationFrame(tick);
  };

  /** end the browser's own glide after a fling (iOS goes on gliding over a position set by script): for one frame
   *  the page cannot scroll */
  const stopFling = () => {
    const el = document.documentElement;
    el.style.overflow = 'hidden';
    requestAnimationFrame(() => (el.style.overflow = ''));
  };
  /** the page is put on the place of the step that stands and kept there against whatever glide follows */
  const hold = () => {
    carried = false;
    const y = Math.round(o.at(cur));
    park(y);
    pinY = y;
    pinUntil = now() + 400;
    pinMax = now() + 3500;
    stopFling();
  };
  /** put the page somewhere at once (only ever inside the held stretch, where nothing visible moves) */
  const park = (y: number) => {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  };
  /** the visitor's own scroll, taken exactly as Lenis takes every wheel input (same smoothing), aimed at `to` */
  const follow = (to: number) => lenis!.scrollTo(to, { programmatic: false, lerp: lenis!.options.lerp });

  /* arriving: the visitor's scroll carries the page; it stops where the section takes hold ---------------- */
  /** a scroll aimed past the edge of the stretch: it goes on at its own pace (aimed at most one screen past the
   *  edge, so its speed is its own right up to the edge) and is stopped on the edge when the page gets there */
  const arrive = (dir: 1 | -1, y: number, dy: number, e: Event) => {
    const edge = dir > 0 ? first() : last();
    const reach = window.innerHeight;
    const cap = dir > 0 ? Math.min(edge + reach, last()) : Math.max(edge - reach, first());
    // aimed at the edge at least: a scroll that would end within the slack of it is on it (the section holds
    // from a few px before the first place, so that last bit is never seen)
    run = { dir, edge, cap, aim: dir > 0 ? Math.min(Math.max(y + dy, edge), cap) : Math.max(Math.min(y + dy, edge), cap) };
    if (!lenis) return true; // native: the browser carries it on, onScroll sees it arrive
    prevent(e);
    follow(run.aim);
    return false;
  };
  const reached = (y: number) => !!run && (run.dir > 0 ? y >= run.edge : y <= run.edge);
  /** the section takes hold: the page stops here, in this frame, and the gesture that brought it is spent */
  const land = () => {
    if (!run) return;
    const { dir, edge } = run;
    run = null;
    engaged = true;
    armed = false;
    cur = dir > 0 ? 0 : count - 1;
    side = dir > 0 ? 'above' : 'below';
    park(edge);
    if (!lenis) {
      pinY = edge;
      pinUntil = now() + 700;
    }
    o.go(cur, dir, 'enter');
  };
  // with Lenis the page is moved in its own frame: stopped there, before anything is painted past the edge
  const onLenis = () => {
    if (run && reached(lenis!.animatedScroll)) land();
  };
  const offLenis = lenis?.on('scroll', onLenis);

  const stepTo = (next: number, dir: 1 | -1, far = true) => {
    armed = false;
    // back again right after a step back (wheel or touch; not the keys, which are pressed in a row): to the first step
    if (far && dir < 0 && next > 0 && now() - lastBack < AGAIN) next = 0;
    lastStep = now();
    lastBack = dir < 0 ? lastStep : -1e9;
    cur = next;
    drive(cur);
    o.go(cur, dir, 'step');
  };
  const catchAt = (i: number, dir: 1 | -1, dur: number) => {
    engaged = true;
    armed = false;
    cur = i;
    drive(i, dur);
    o.go(i, dir, 'enter');
  };

  /** a gesture inside the stretch: one step, or out at the ends (returns true when the page may scroll) */
  const take = (dir: 1 | -1, e: Event | null) => {
    const next = cur + dir;
    if (next < 0 || next >= count) {
      if (armed) {
        engaged = false; // a new gesture outward: the page scrolls on
        side = dir > 0 ? 'below' : 'above';
        return true;
      }
      if (e) prevent(e);
      return false;
    }
    if (e) prevent(e);
    if (armed && now() - lastStep < APART) armed = false;
    // (back again right after a step back: all the way to the first step)
    if (armed) stepTo(next, dir);
    return false;
  };

  /* wheel (through Lenis when it smooths the wheel, else native) ------------------------------------- */
  const onWheel = (dy: number, e: Event): boolean => {
    if (!dy || o.paused() || o.ignore(e.target) || (e as WheelEvent).ctrlKey) return true;
    const t = now();
    const m = Math.abs(dy);
    const dir: 1 | -1 = dy > 0 ? 1 : -1;
    /* one gesture or a new one? */
    const quiet = t - lastWheel > QUIET;
    const opposite = !quiet && lastDir !== 0 && dir !== lastDir;
    against = opposite ? against + m : 0;
    const turned = opposite && against >= TURN;
    // a new push into a gesture that is dying away: the recent inputs are well under its peak, and this one is
    // clearly above them. (While a gesture is still growing, its inputs are its peak: that is one gesture.)
    const tail = mags.slice(-3);
    const pushed = !opposite && tail.length === 3 && Math.max(...tail) < SPENT * peak && m > 12 && m > FRESH * Math.max(...tail);
    lastWheel = t;
    lastInput = t;
    if (quiet || turned || pushed) {
      armed = true;
      mags.length = 0;
      peak = 0;
      against = 0;
      lastDir = dir;
    } else if (opposite) {
      // a few px the other way (a finger lifting): not a turn. Where the stretch is held it moves nothing
      if (engaged) {
        prevent(e);
        return false;
      }
      if (!run) return true;
    }
    if (!opposite || turned) {
      mags.push(m);
      if (mags.length > 6) mags.shift();
      peak = Math.max(peak, m);
      if (!lastDir) lastDir = dir;
    }
    if (engaged) return take(dir, e);
    // an arrival that something else has cut short (the menu, a link, another scroll) is over
    if (run && lenis && Math.abs(lenis.targetScroll - run.aim) > 0.5) run = null;
    if (run) {
      if (dir !== run.dir) {
        // turned round before the section took hold: the page turns with it, from where it is
        run = null;
        if (!lenis) return true;
        prevent(e);
        follow(lenis.animatedScroll + dy);
        return false;
      }
      // the same scroll goes on: its aim moves on with it, no further than the cap
      const next = run.aim + dy;
      const over = dir > 0 ? next > run.cap : next < run.cap;
      run.aim = over ? run.cap : next;
      if (!lenis) {
        if (over) prevent(e);
        return !over;
      }
      prevent(e);
      follow(run.aim);
      return false;
    }
    const y = target();
    if (dir > 0 && y < first() - EDGE && y + dy >= first() - EDGE) return arrive(1, y, dy, e);
    if (dir < 0 && y > last() + EDGE && y + dy <= last() + EDGE) return arrive(-1, y, dy, e);
    if (inside(y)) {
      // in the stretch without having been taken (after a scrollbar drag, say): take it from here
      engaged = true;
      cur = nearest(y);
      o.go(cur, dir, 'sync');
      return take(dir, e);
    }
    return true;
  };
  const prevHook = lenis?.options.virtualScroll;
  if (lenis) {
    lenis.options.virtualScroll = (data) => {
      try {
        if (data.event.type.includes('touch')) return true; // touch is ours below; Lenis leaves it native
        return onWheel(data.deltaY, data.event);
      } catch {
        return true;
      }
    };
  }
  const nativeWheel = (e: WheelEvent) => {
    onWheel(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY, e);
  };
  if (!lenis) addEventListener('wheel', nativeWheel, { passive: false });

  /* touch -------------------------------------------------------------------------------------------- */
  const onTouchStart = (e: TouchEvent) => {
    if (o.paused() || o.ignore(e.target) || e.touches.length > 1) {
      touch = null;
      return;
    }
    touch = { y0: e.touches[0].clientY, dy: 0, decided: '', stepped: false };
    armed = true;
    lastInput = lastTouch = now();
    pinUntil = 0; // (a finger on the screen: whatever glide was being held off is over)
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!touch || e.touches.length > 1) return;
    lastInput = lastTouch = now();
    const dy = touch.y0 - e.touches[0].clientY; // positive: toward the end of the page
    touch.dy = dy;
    if (touch.decided === 'free') return;
    if (!touch.decided) {
      if (Math.abs(dy) < 2) return;
      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      if (!engaged) {
        // outside the stretch the page scrolls natively; carried into it, it is taken once it stops (onScroll)
        if (inside(window.scrollY)) {
          engaged = true;
          cur = nearest(window.scrollY);
          o.go(cur, dir, 'sync');
        } else {
          touch.decided = 'free';
          return;
        }
      }
      const next = cur + dir;
      if ((next < 0 || next >= count) && armed) {
        engaged = false;
        side = dir > 0 ? 'below' : 'above';
        touch.decided = 'free';
        return;
      }
      touch.decided = 'take';
    }
    prevent(e);
    if (!touch.stepped && armed && Math.abs(dy) >= SWIPE) {
      touch.stepped = true;
      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      const next = cur + dir;
      if (next >= 0 && next < count) stepTo(next, dir);
      else armed = false;
    }
  };
  const onTouchEnd = () => {
    const was = touch;
    touch = null;
    lastInput = lastTouch = now();
    if (!was) return;
    if (carried) hold();
    // a short flick (the finger is up before it has gone SWIPE px): still a step
    if (was.decided === 'take' && !was.stepped && armed && Math.abs(was.dy) >= FLICK) {
      const dir: 1 | -1 = was.dy > 0 ? 1 : -1;
      const next = cur + dir;
      if (next >= 0 && next < count) stepTo(next, dir);
    }
    // the finger carried the page into the stretch and let go without a fling: it is taken on the edge it came in by
    if (!engaged && inside(window.scrollY)) {
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(() => {
        if (engaged || driving || !inside(window.scrollY) || touch) return;
        catchAt(side === 'above' ? 0 : count - 1, side === 'above' ? 1 : -1, 0);
      }, 140);
    }
  };
  addEventListener('touchstart', onTouchStart, { passive: true });
  addEventListener('touchmove', onTouchMove, { passive: false });
  addEventListener('touchend', onTouchEnd, { passive: true });
  addEventListener('touchcancel', onTouchEnd, { passive: true });

  /* keys --------------------------------------------------------------------------------------------- */
  const editable = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  const onKey = (e: KeyboardEvent) => {
    if (!engaged || o.paused() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || editable(e.target)) return;
    const fwd = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
    const back = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
    if (!fwd && !back) return;
    const dir: 1 | -1 = fwd ? 1 : -1;
    const next = cur + dir;
    if (next < 0 || next >= count) {
      engaged = false; // out at the ends: the key scrolls the page as usual
      side = dir > 0 ? 'below' : 'above';
      return;
    }
    prevent(e);
    if (e.repeat) return;
    armed = true;
    stepTo(next, dir, false);
  };
  addEventListener('keydown', onKey);

  /* anything else that moves the page ----------------------------------------------------------------- */
  const onScroll = () => {
    if (driving) return;
    // native wheel: the browser carried the page in; it stops on the edge (the held section never moved)
    if (run && !lenis && reached(window.scrollY)) land();
    const y = window.scrollY;
    if (engaged && now() < pinUntil) {
      // the browser's own glide may still push on for a few frames: the page stays where it was stopped (a fling
      // on a touch screen pushes on for seconds: as long as it does, and no finger is down)
      if (Math.abs(y - pinY) > 0.5) {
        park(pinY);
        if (pinMax) pinUntil = Math.min(pinMax, now() + 300);
      }
      return;
    }
    if (engaged && carried) {
      if (inside(y)) return; // the finger moves the page; the step stands
      carried = false; // carried right through and out
    }
    if (engaged) {
      if (inside(y)) {
        // moved by something we did not take (scrollbar, find, focus): show the step nearest to the page
        const n = nearest(y);
        if (n !== cur) {
          const dir: 1 | -1 = n > cur ? 1 : -1;
          cur = n;
          o.go(cur, dir, 'sync');
        }
      } else {
        engaged = false;
        side = y < first() ? 'above' : 'below';
      }
      return;
    }
    if (!inside(y)) {
      side = y < first() ? 'above' : 'below';
      // outside the stretch it waits on the step a reader coming back meets first: the first above, the last below
      // (leaving at an end it is there already; a jump past the section takes it there with the jump)
      const want = side === 'above' ? 0 : count - 1;
      if (want !== cur) {
        cur = want;
        o.go(cur, want > 0 ? 1 : -1, 'sync');
      }
      return;
    }
    if (!lenis && now() - lastTouch < FLING) {
      // touch: the page comes into the stretch under a finger or on the fling after it. The section takes hold at
      // once, on the edge it comes in by, as it does for the wheel (22 Nov 2026: left to run, a strong fling slid
      // 1300 to 2200 px through the held stretch, the scene standing on its first picture meanwhile, and the cards
      // went by without playing). A fling is stopped there; a finger cannot be (its scroll is the browser's), so
      // the section holds its step while the finger carries the page on, and the page is put right when it lets go
      const dir: 1 | -1 = side === 'above' ? 1 : -1;
      window.clearTimeout(stopTimer);
      engaged = true;
      armed = false;
      cur = dir > 0 ? 0 : count - 1;
      if (touch) carried = true;
      else hold();
      o.go(cur, dir, 'enter');
      return;
    }
    if (now() - lastInput < CATCH_AFTER) {
      // a fling (or native wheel) carried the page into the stretch: once it stops, it rests on the edge it came in by
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(() => {
        if (engaged || driving || !inside(window.scrollY) || touch) return;
        catchAt(side === 'above' ? 0 : count - 1, side === 'above' ? 1 : -1, 0);
      }, 140);
      return;
    }
    // the scrollbar (or a link) brought the page here: take it where it is
    engaged = true;
    cur = nearest(y);
    o.go(cur, 1, 'sync');
  };
  addEventListener('scroll', onScroll, { passive: true });

  // where the page is now
  {
    const y = window.scrollY;
    if (inside(y)) {
      engaged = true;
      cur = nearest(y);
    } else {
      side = y < first() ? 'above' : 'below';
      cur = side === 'above' ? 0 : count - 1;
    }
    o.go(cur, 1, 'sync');
  }

  return {
    current: () => cur,
    engaged: () => engaged,
    to(i) {
      const n = Math.max(0, Math.min(count - 1, i));
      const dir: 1 | -1 = n >= cur ? 1 : -1;
      engaged = true;
      cur = n;
      drive(n, 0);
      o.go(n, dir, 'sync');
    },
    resync() {
      run = null;
      pinUntil = 0;
      if (engaged) drive(cur, 0);
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.clearTimeout(stopTimer);
      offLenis?.();
      if (lenis) lenis.options.virtualScroll = prevHook;
      removeEventListener('wheel', nativeWheel);
      removeEventListener('touchstart', onTouchStart);
      removeEventListener('touchmove', onTouchMove);
      removeEventListener('touchend', onTouchEnd);
      removeEventListener('touchcancel', onTouchEnd);
      removeEventListener('keydown', onKey);
      removeEventListener('scroll', onScroll);
    },
  };
}
