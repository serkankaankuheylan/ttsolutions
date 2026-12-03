/**
 * Contact, the form (components/contact/ContactForm.astro, TASARIM.md §13.2).
 * - Prepared by the address: `?reason=<key>` (data/contact.ts reasonKeys, or the reason's own code) selects the
 *   reason; `career` also brings the file field forward. (`&service=<slug>` stays in the address: not sent.)
 * - Nothing typed is lost: the fields (not the file) are kept for the tab (sessionStorage) as they are typed, and put
 *   back when the page is reached again (a step back, a failed send); cleared once it is sent.
 * - Checks: the site's own sentences, under their field (aria-invalid, aria-describedby), at the send and then as a
 *   field is left or changed; the first wrong field takes the focus; the summary is announced.
 * - The rail: a group's node takes its check when its required fields are good; the line reaches on.
 * - The slip writes itself as the form is filled (reason, name, company, location).
 * - Sending: what the live form sends, as it sends it (its code: site-audit/technical/source/js/4f40abf38c1cbc94.js):
 *   `POST` with a JSON body, its keys in its order (`city` empty and `newsletter` false, as there; `consent` true; the
 *   file as `{ filename, content (base64), contentType }` or null; the two traps). The button says “Sending...” (it
 *   keeps the focus: only marked off), the slip goes up its track to the first node. The outcomes, in one sentence each
 *   as there: sent (the site's sentence; the form is cleared); refused (the server's own `error`, else, for 429, “Too
 *   many requests…”, else “Failed to send message”); the request failed (network, or no answer in 30 s: “An unexpected
 *   error occurred…”); no endpoint set (no text: “Please try again later or contact us directly.”). On a failure the
 *   slip comes back and nothing typed is touched.
 * - Without script the button stays off (the backend takes JSON only); the script turns it on.
 */
import { gsap } from 'gsap';
import { app, debug } from '../core/app';
import type { Scope } from '../core/scope';
import { form as F, reasonKeys } from '../../data/contact';

const DRAFT = 'tt-contact-draft-2'; // (values are the reasons' codes since its second form)
const KEEP = ['inquiryReason', 'firstName', 'lastName', 'email', 'phone', 'company', 'position', 'location', 'state', 'inquiry', 'howDidYouHearDropdown', 'howDidYouHearText'];
/** the live form's check for an e-mail */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** the fields whose first letter the live form writes capital as they are typed (its `city` has no field here) */
const CAPS = ['firstName', 'lastName', 'company', 'state', 'inquiry', 'howDidYouHearText'];
const WAIT = 30000;

type Key = 'reason' | 'firstName' | 'lastName' | 'email' | 'company' | 'location' | 'heard' | 'consent';

export function initContactForm(main: HTMLElement, scope: Scope) {
  const formEl = main.querySelector<HTMLFormElement>('[data-cf]');
  if (!formEl) return;
  const form = formEl;
  // the script checks (the site's own sentences, under their fields); without it the browser's own checks stand
  form.noValidate = true;
  const q = <T extends Element = HTMLElement>(s: string) => form.querySelector<T>(s);
  const el = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  const reason = el('inquiryReason') as HTMLSelectElement;
  const first = el('firstName') as HTMLInputElement;
  const last = el('lastName') as HTMLInputElement;
  const email = el('email') as HTMLInputElement;
  const company = el('company') as HTMLInputElement;
  const country = el('location') as HTMLSelectElement;
  const heard = el('howDidYouHearDropdown') as HTMLSelectElement;
  const consent = el('consent') as HTMLInputElement;
  const inquiry = el('inquiry') as HTMLTextAreaElement;
  const file = q<HTMLInputElement>('[data-cf-file]')!;
  const fields: Record<Key, HTMLInputElement | HTMLSelectElement> = { reason, firstName: first, lastName: last, email, company, location: country, heard, consent };
  const groupsOf: Key[][] = [['reason', 'firstName', 'lastName', 'email'], ['company', 'location'], ['heard', 'consent']];
  const submit = q<HTMLButtonElement>('[data-cf-submit]')!;
  const submitLabel = q('[data-cf-submit-label]')!;
  const summary = q('[data-cf-summary]')!;
  const result = q('[data-cf-result]')!;
  const send = q('[data-cf-send]')!;
  const panel = main.querySelector<HTMLElement>('[data-cf-panel]');
  const slipTrack = panel?.querySelector<HTMLElement>('[data-cf-track]') ?? null;
  const motion = !app.reduce;
  const endpoint = form.dataset.endpoint ?? '';

  /* --- prepared by the address -------------------------------------------------------------------------------- */

  const params = new URLSearchParams(window.location.search);
  const key = (params.get('reason') ?? '').toLowerCase();
  const codes = F.reason.options.map(([v]) => v);
  const asked = reasonKeys[key] ?? (codes.includes(key) ? key : '');
  if (asked === 'career') form.classList.add('is-career');

  /* --- the draft: kept for the tab --------------------------------------------------------------------------- */

  const save = () => {
    const d: Record<string, string> = {};
    KEEP.forEach((n) => {
      const f = el(n);
      if (f && f.value) d[n] = f.value;
    });
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(d));
    } catch {
      /* (private mode, storage off: the form simply is not kept) */
    }
  };
  const restore = () => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') as Record<string, string>;
      Object.entries(d).forEach(([n, v]) => {
        const f = el(n);
        if (f && KEEP.includes(n)) f.value = v;
      });
    } catch {
      /* nothing kept */
    }
  };
  restore();
  // the address's reason wins over a kept one (the visitor came from a page that asked for it)
  if (asked) reason.value = asked;

  /* --- checks --------------------------------------------------------------------------------------------------- */

  const message = (k: Key): string => {
    const f = fields[k];
    if (k === 'consent') return (f as HTMLInputElement).checked ? '' : F.errors.consent;
    const v = f.value.trim();
    if (k === 'email') return !v ? F.errors.email : EMAIL.test(v) ? '' : F.errors.emailFormat;
    if (v) return '';
    return { reason: F.errors.reason, firstName: F.errors.firstName, lastName: F.errors.lastName, company: F.errors.company, location: F.errors.location, heard: F.errors.heard }[k as Exclude<Key, 'email' | 'consent'>];
  };
  const show = (k: Key, text: string) => {
    const f = fields[k];
    const box = q(`[data-cf-error="${k}"]`)!;
    box.textContent = text || box.textContent;
    box.hidden = !text;
    if (text) f.setAttribute('aria-invalid', 'true');
    else f.removeAttribute('aria-invalid');
  };
  const touched = new Set<Key>();
  let tried = false;
  const check = (k: Key) => {
    const m = message(k);
    if (tried || touched.has(k)) show(k, m);
    return !m;
  };

  /* --- the file ------------------------------------------------------------------------------------------------ */

  const chosen = q('[data-cf-chosen]')!;
  const fileErr = q('[data-cf-error="file"]')!;
  const drop = q('[data-cf-drop]')!;
  // as the live form checks: its size first, then its type (by the file's own type)
  const fileOk = (f: File | undefined) => (!f ? '' : f.size > F.file.maxBytes ? F.errors.fileSize : !F.file.types.includes(f.type) ? F.errors.fileType : '');
  const showFile = () => {
    const f = file.files?.[0];
    const err = fileOk(f);
    fileErr.textContent = err;
    fileErr.hidden = !err;
    if (err) file.setAttribute('aria-invalid', 'true');
    else file.removeAttribute('aria-invalid');
    chosen.hidden = !f || !!err;
    if (f && !err) {
      q('[data-cf-chosen-name]')!.textContent = f.name;
      q('[data-cf-chosen-size]')!.textContent = `${(f.size / 1024).toFixed(1)} KB`;
    }
  };
  scope.on(file, 'change', showFile);
  scope.on(q('[data-cf-remove]')!, 'click', () => {
    file.value = '';
    showFile();
    file.focus();
  });
  scope.on(drop, 'dragover', (e) => {
    e.preventDefault();
    drop.classList.add('is-over');
  });
  scope.on(drop, 'dragleave', () => drop.classList.remove('is-over'));
  scope.on(drop, 'drop', (e) => {
    e.preventDefault();
    drop.classList.remove('is-over');
    const dt = (e as DragEvent).dataTransfer;
    if (dt?.files?.length) {
      file.files = dt.files;
      showFile();
    }
  });

  /* --- the count ----------------------------------------------------------------------------------------------- */

  const countText = q('[data-cf-count-text]')!;
  const countFill = q<HTMLElement>('[data-cf-fill]')!;
  const count = () => {
    const n = inquiry.value.length;
    countText.textContent = `${n}/${F.inquiry.max}`;
    countFill.style.setProperty('--f', String(n / F.inquiry.max));
  };

  /* --- the rail: groups done -------------------------------------------------------------------------------------- */

  const rail = q('[data-cf-rail]')!;
  const nodes = Array.from(rail.querySelectorAll<HTMLElement>('[data-cf-node]'));
  const legends = Array.from(form.querySelectorAll<HTMLElement>('.cf-legend'));
  const placeRail = () => {
    const r = rail.getBoundingClientRect();
    const at = legends.map((l) => {
      const b = l.getBoundingClientRect();
      return b.top + b.height / 2 - r.top;
    });
    nodes.forEach((n, i) => n.style.setProperty('--at', `${at[i]}px`));
    rail.style.setProperty('--from', `${at[0]}px`);
    rail.style.setProperty('--span', `${at[at.length - 1] - at[0]}px`);
    return at;
  };
  let railAt = placeRail();
  const progress = () => {
    const done = groupsOf.map((g) => g.every((k) => !message(k)));
    nodes.forEach((n, i) => n.classList.toggle('is-done', done[i]));
    // the line reaches as far as the groups done in a row from the first
    let k = 0;
    while (k < done.length && done[k]) k++;
    const to = k === 0 ? 0 : k >= railAt.length ? railAt[railAt.length - 1] - railAt[0] : railAt[k] - railAt[0];
    rail.style.setProperty('--fill', `${to}px`);
    const ready = done.every(Boolean) && !fileOk(file.files?.[0]);
    send.classList.toggle('is-ready', ready);
  };

  /* --- the slip ------------------------------------------------------------------------------------------------- */

  const slipVals = Object.fromEntries(Array.from(panel?.querySelectorAll<HTMLElement>('[data-cf-slip-value]') ?? []).map((d) => [d.dataset.cfSlipValue!, d]));
  const optionText = (s: HTMLSelectElement) => (s.value ? s.selectedOptions[0]?.textContent?.trim() ?? '' : '');
  const slip = () => {
    const vals: Record<string, string> = {
      reason: optionText(reason),
      name: `${first.value.trim()} ${last.value.trim()}`.trim(),
      company: company.value.trim(),
      location: optionText(country).replace(/^\S+\s/, ''), // (without its flag)
    };
    Object.entries(vals).forEach(([k, v]) => {
      const d = slipVals[k];
      if (!d || d.textContent === v) return;
      const was = d.textContent;
      d.textContent = v;
      // a line written for the first time comes in from its left
      if (!was && v && motion) gsap.fromTo(d, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'power2.out', clearProps: 'clipPath' });
    });
  };

  /* --- typing ---------------------------------------------------------------------------------------------------- */

  const capital = (f: HTMLInputElement | HTMLTextAreaElement) => {
    const v = f.value;
    if (v && v[0] !== v[0].toUpperCase()) {
      const s = f.selectionStart;
      const e = f.selectionEnd;
      f.value = v[0].toUpperCase() + v.slice(1);
      f.setSelectionRange(s, e);
    }
  };
  scope.on(form, 'input', (e) => {
    const t = e.target as HTMLElement;
    if (CAPS.includes((t as HTMLInputElement).name)) capital(t as HTMLInputElement);
    if (t === inquiry) count();
    const k = (Object.keys(fields) as Key[]).find((x) => fields[x] === t);
    if (k && (tried || touched.has(k))) check(k);
    slip();
    progress();
    save();
    if (!summary.hidden && (Object.keys(fields) as Key[]).every((x) => !message(x))) summary.hidden = true;
  });
  scope.on(form, 'change', (e) => {
    const k = (Object.keys(fields) as Key[]).find((x) => fields[x] === e.target);
    if (k) {
      touched.add(k);
      check(k);
    }
    slip();
    progress();
    save();
  });
  (Object.keys(fields) as Key[]).forEach((k) =>
    scope.on(fields[k], 'blur', () => {
      if (fields[k].value || k === 'consent') touched.add(k);
      check(k);
    }),
  );

  /* --- sending -------------------------------------------------------------------------------------------------- */

  let busy = false;
  /** the body the live form sends: its keys, in its order, its values */
  const body = async () => {
    const v = (n: string) => el(n)?.value ?? '';
    const f = file.files?.[0];
    let attachment: { filename: string; content: string; contentType: string } | null = null;
    if (f) {
      const content = await new Promise<string>((ok, no) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result).split(',')[1] ?? '');
        r.onerror = () => no(r.error);
        r.readAsDataURL(f);
      });
      attachment = { filename: f.name, content, contentType: f.type };
    }
    return JSON.stringify({
      inquiryReason: v('inquiryReason'),
      firstName: v('firstName'),
      lastName: v('lastName'),
      email: v('email'),
      phone: v('phone'),
      company: v('company'),
      position: v('position'),
      location: v('location'),
      state: v('state'),
      city: '',
      inquiry: v('inquiry'),
      howDidYouHearDropdown: v('howDidYouHearDropdown'),
      howDidYouHearText: v('howDidYouHearText'),
      consent: consent.checked,
      newsletter: false,
      attachment,
      website: v('website'),
      company_url: v('company_url'),
    });
  };
  const say = (ok: boolean, title: string, text: string) => {
    result.setAttribute('role', ok ? 'status' : 'alert');
    result.classList.toggle('is-error', !ok);
    q('[data-cf-result-title]')!.textContent = title;
    q('[data-cf-result-text]')!.textContent = text;
    result.hidden = false;
  };
  // one move of the slip at a time (a new one takes over from wherever the last one is: `overwrite`); the departure
  // takes GO ms, and an answer is shown only once it is over (a quick answer would otherwise cut the slip off mid-way)
  const GO = 700;
  const slipGo = () => {
    if (!slipTrack || !motion) return;
    // up and away (the steps' rail it once flew to is gone: owner, 24 Nov 2026)
    scope.gsap(() => gsap.to(slipTrack, { y: -120, opacity: 0, scale: 0.92, duration: GO / 1000, ease: 'power2.in', overwrite: true }));
  };
  const slipBack = () => {
    if (!slipTrack) return;
    scope.gsap(() => gsap.to(slipTrack, { y: 0, opacity: 1, scale: 1, duration: motion ? 0.6 : 0, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' }));
  };
  const slipArrived = () => {
    if (!slipTrack) return;
    // the slip has reached the node: it comes back, empty, for the next one
    scope.gsap(() => gsap.fromTo(slipTrack, { y: 12, opacity: 0, scale: 1 }, { y: 0, opacity: 1, duration: motion ? 0.6 : 0, delay: 0.3, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' }));
  };

  scope.on(form, 'submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    tried = true;
    const keys = Object.keys(fields) as Key[];
    const wrong = keys.filter((k) => !check(k));
    const fileErrNow = fileOk(file.files?.[0]);
    if (wrong.length || fileErrNow) {
      summary.hidden = false;
      result.hidden = true;
      const firstWrong = wrong.length ? fields[wrong[0]] : file;
      firstWrong.focus();
      return;
    }
    summary.hidden = true;
    result.hidden = true;
    busy = true;
    submit.setAttribute('aria-disabled', 'true');
    submitLabel.textContent = F.sending;
    slipGo();
    const sentAt = performance.now();
    const gone = () => new Promise((r) => window.setTimeout(r, Math.max(0, (motion ? GO : 0) - (performance.now() - sentAt))));
    const fail = async (text: string) => {
      await gone();
      say(false, F.failed.title, text || F.failed.text);
      slipBack();
    };
    try {
      if (!endpoint) {
        if (debug()) console.warn('contact: no endpoint (PUBLIC_CONTACT_ENDPOINT) is set; nothing was sent');
        await new Promise((r) => window.setTimeout(r, GO));
        await fail('');
        return;
      }
      const payload = await body();
      const ctl = new AbortController();
      const timer = window.setTimeout(() => ctl.abort(), WAIT);
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, signal: ctl.signal });
      window.clearTimeout(timer);
      let own = '';
      try {
        const data = (await res.clone().json()) as { error?: unknown };
        if (typeof data?.error === 'string') own = data.error;
      } catch {
        /* not JSON: no text of its own */
      }
      if (!res.ok) {
        await fail(own || (res.status === 429 ? F.failed.busy : F.failed.status));
        return;
      }
      await gone();
      say(true, F.sent.title, F.sent.text);
      slipArrived();
      form.reset();
      file.value = '';
      showFile();
      count();
      touched.clear();
      tried = false;
      (Object.keys(fields) as Key[]).forEach((k) => show(k, ''));
      try {
        sessionStorage.removeItem(DRAFT);
      } catch {
        /* nothing kept */
      }
      slip();
      progress();
    } catch {
      await fail(F.failed.network);
    } finally {
      busy = false;
      submit.removeAttribute('aria-disabled');
      submitLabel.textContent = F.send;
    }
  });

  /* --- phones: the panel's line opens the rest ----------------------------------------------------------------- */

  const toggle = panel?.querySelector<HTMLButtonElement>('[data-cf-more-toggle]');
  if (panel && toggle)
    scope.on(toggle, 'click', () => {
      const open = !panel.classList.contains('is-open');
      panel.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });

  // narrow: the panel is drawn over the form (styles/contact.css), so it comes before the form in the page's order
  // too, and the keyboard reaches its line first, where it is seen; wide: beside the form and after it, as before
  // (site/DEVIR.md §14.9)
  const column = form.closest<HTMLElement>('.cf-main');
  const narrow = window.matchMedia('(max-width: 1079.98px)');
  const order = () => {
    if (!panel || !column) return;
    const over = narrow.matches;
    if (over ? panel.nextElementSibling === column : column.nextElementSibling === panel) return;
    const held = panel.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
    if (over) column.before(panel);
    else column.after(panel);
    held?.focus({ preventScroll: true });
  };
  order();
  scope.on(narrow, 'change', order);

  /* --- layout ------------------------------------------------------------------------------------------------------ */

  // (without script the button stays off: the backend takes JSON only)
  submit.disabled = false;
  count();
  slip();
  progress();
  // the rail's nodes keep level with their groups' names whatever moves them (an error line, the file's row, the
  // message's box drawn taller, the fonts)
  const groupsBox = q('.cf-groups');
  if (groupsBox && 'ResizeObserver' in window)
    scope.observe(new ResizeObserver(() => {
      railAt = placeRail();
      progress();
    })).observe(groupsBox);
  let lastW = window.innerWidth;
  scope.on(window, 'resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    railAt = placeRail();
    progress();
  });
  document.fonts?.ready.then(scope.guard(() => {
    railAt = placeRail();
    progress();
  }));

  if (debug()) {
    (window as unknown as { __cf: unknown }).__cf = { endpoint: () => endpoint, ready: () => send.classList.contains('is-ready') };
    scope.add(() => delete (window as unknown as { __cf?: unknown }).__cf);
  }
}
