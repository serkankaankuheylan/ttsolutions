/**
 * Interlude: types shared by the engine, transitions and page scripts.
 * (`gsap.core.Animation` is a global type, declared by GSAP's own types.)
 *
 * The engine is Interlude (Codrops, 2026, MIT; see LICENSE in this folder), adapted for this site: page scripts
 * get a `Scope` with their `<main>` (scripts/core/scope.ts), so everything a page sets up is torn down with it.
 */
import type { Scope } from '../core/scope';

export type Direction = 'forward' | 'back';

/** Everything a transition gets to work with. */
export interface TransitionContext {
  /**
   * The persistent layer above the page. Build the transition's visuals inside
   * it (see `panel()` in helpers), never on the root element itself: the engine
   * owns the root's state and clears it between transitions.
   */
  root: HTMLElement;
  /** The page content (`<main>`). The old page during `leave`, the new one during `enter`. */
  content: HTMLElement;
  /**
   * The name of the transition in use, or `'none'` when the page is swapped
   * without one (reduced motion, `data-transition="none"`, the first load…).
   */
  transition: string;
  from: URL;
  to: URL;
  /** `back` for history navigation backwards, so a transition can play mirrored. */
  direction: Direction;
  /** The link or button that started the navigation, if any. */
  trigger: Element | undefined;
  /** Where the navigation "came from" on screen, in px: the pointer, or the trigger's centre. */
  origin: { x: number; y: number };
  /** The visitor prefers reduced motion (an OS setting), as of the navigation's start. */
  reducedMotion: boolean;
  /** True on the very first page load (there was no `leave`). */
  initial: boolean;
  /**
   * When the page's own content may start coming in, in seconds from the start
   * of the reveal: the transition's `entrance` (0 without a transition).
   * `false` when there's nothing to bring in: the transition moves the content
   * itself, or the page is already on screen (a first load).
   */
  entrance: number | false;
}

/** What `leave` and `enter` may return: nothing, a promise, or a GSAP tween or timeline. */
export type Awaitable = void | PromiseLike<unknown> | gsap.core.Animation;

/** A page transition: how the current page gets covered, and how the next one is revealed. */
export interface Transition {
  /** Unique name, used as `data-transition="name"` on links. Same as the file name. */
  name: string;
  /** Cover the current page. Resolve once it's completely hidden. */
  leave(context: TransitionContext): Awaitable;
  /**
   * Reveal the new page. Build what you need synchronously (before the first
   * `await`): the layer drops its solid fill in the same frame.
   */
  enter(context: TransitionContext): Awaitable;
  /** Right after the new page is swapped in, before it paints: set its starting state. */
  prepare?(context: TransitionContext): void;
  /** Resolves once the transition can play (something set up asynchronously). */
  ready?(): PromiseLike<unknown>;
  /** The cover of a first page load (`revealOnLoad`), built synchronously in `context.root`. */
  cover?(context: TransitionContext): void;
  /**
   * By default the layer is painted solid while the page is covered. `false`: the
   * transition hides the page some other way (here: a still copy of the old page).
   */
  solidCover?: boolean;
  /** When the page's own content starts coming in, in seconds after `enter` starts; `false`: it doesn't. */
  entrance?: number | false;
}

/** Matches the page id set on `<html data-page="…">` by the layout. */
export type PageMatcher = string | RegExp | ((page: string) => boolean);

/** Hooks a page script can register with `onPage()`. */
export interface PageHooks {
  /**
   * The page is in the DOM, before it's revealed: set it up. Everything made through `scope` (listeners on window
   * or document, GSAP tweens and ScrollTriggers, observers, timers, frames) is torn down when the page leaves; it
   * may also return a cleanup of its own. Look for the page's elements inside `main`, not in the whole document:
   * during a transition the layer can hold a still copy of the old page with the same classes.
   */
  init?: (main: HTMLElement, scope: Scope) => void | (() => void);
  /** The page is being revealed (also on the first load, where `context.initial` is set). */
  enter?: (context: TransitionContext) => void;
  /** The page is being covered. */
  leave?: (context: TransitionContext) => void;
  /** The page is about to be swapped out (after its scope is torn down). */
  destroy?: () => void;
}

/**
 * Events dispatched on `document` at each step of a navigation:
 *
 *   interlude:leave     a navigation starts: the page is about to be covered
 *   interlude:snapshot  (this site) a still copy of the page is about to be made: draw canvases now
 *   interlude:covered   the old page is hidden (the swap happens next)
 *   interlude:enter     the new page is about to be revealed (also on the first load)
 *   interlude:idle      the reveal is over: the page is interactive again
 */
export type InterludePhase = 'leave' | 'covered' | 'enter' | 'idle';

declare global {
  interface DocumentEventMap {
    'interlude:leave': CustomEvent<TransitionContext>;
    'interlude:snapshot': CustomEvent<void>;
    'interlude:covered': CustomEvent<TransitionContext>;
    'interlude:enter': CustomEvent<TransitionContext>;
    'interlude:idle': CustomEvent<TransitionContext>;
  }
}
