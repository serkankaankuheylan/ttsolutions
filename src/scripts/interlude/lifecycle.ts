/**
 * Per-page lifecycle: page scripts register hooks with `onPage()`, and the
 * controller runs them for whichever page is current. Pages are identified by
 * `<html data-page="…">`, set by the layout.
 *
 * Adapted from Interlude (Codrops, MIT; LICENSE in this folder): each `init` gets a Scope (scripts/core/scope.ts)
 * that is disposed when the page leaves, before its own cleanup and `destroy`.
 */
import { createScope, type Scope } from '../core/scope';
import type { PageHooks, PageMatcher, TransitionContext } from './types';

interface Registration {
  matches: (page: string) => boolean;
  hooks: PageHooks;
  scope?: Scope;
  cleanup?: () => void;
}

const registrations: Registration[] = [];

const toTest = (matcher: PageMatcher) => {
  if (typeof matcher === 'string') return (page: string) => page === matcher;
  if (matcher instanceof RegExp) return (page: string) => matcher.test(page);
  return matcher;
};

/** The current page's id, from `<html data-page>`. `''` if the layout didn't set one. */
export const currentPage = () => document.documentElement.dataset.page ?? '';

/** Every page: for code that sets up shared components wherever they appear. */
export const ANY_PAGE = () => true;

/**
 * Registers hooks for the pages that `matcher` matches: an id (`'home'`), a pattern (`/^service-/`) or a
 * function. A page whose script arrives after the page was already set up (the router runs a new page's module
 * scripts before `astro:page-load`, so this is rare) is set up at once.
 */
export function onPage(matcher: PageMatcher, hooks: PageHooks) {
  const registration: Registration = { matches: toTest(matcher), hooks };
  registrations.push(registration);
  if (live && registration.matches(currentPage())) start(registration, live);
}

/** the page that is set up now (its `<main>`), so late registrations can join it */
let live: HTMLElement | null = null;

function start(registration: Registration, main: HTMLElement) {
  const scope = createScope();
  registration.scope = scope;
  try {
    const cleanup = registration.hooks.init?.(main, scope);
    if (typeof cleanup === 'function') registration.cleanup = cleanup;
  } catch (error) {
    console.error('[interlude] a page script failed in init().', error);
  }
}

const forCurrentPage = () => {
  const page = currentPage();
  return registrations.filter((registration) => registration.matches(page));
};

/** The page is in the DOM: run `init` with its `<main>` and a fresh scope. */
export function initPage(main: HTMLElement) {
  live = main;
  for (const registration of forCurrentPage()) start(registration, main);
}

/** The page is leaving the DOM: tear down its scopes, then run cleanups and `destroy`. */
export function destroyPage() {
  live = null;
  for (const registration of registrations) {
    if (!registration.scope) continue;
    const { scope, cleanup } = registration;
    registration.scope = undefined;
    registration.cleanup = undefined;
    try {
      cleanup?.();
    } catch (error) {
      console.error('[interlude] a page cleanup failed.', error);
    }
    scope.dispose();
    try {
      registration.hooks.destroy?.();
    } catch (error) {
      console.error('[interlude] a page script failed in destroy().', error);
    }
  }
}

/** Runs the current page's `enter` or `leave` hooks alongside a transition. */
export function animatePage(phase: 'enter' | 'leave', context: TransitionContext) {
  for (const registration of forCurrentPage()) {
    try {
      registration.hooks[phase]?.(context);
    } catch (error) {
      console.error(`[interlude] a page script failed in ${phase}().`, error);
    }
  }
}
