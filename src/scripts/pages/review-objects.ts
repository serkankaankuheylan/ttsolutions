/**
 * The objects' review page (pages/review/objects): one object canvas per host, its buttons and its scrubber, and
 * `?debug` hooks for the checks in tools/qc/objects (window.__objects).
 */
import { onPage } from '../interlude/lifecycle';
import { app, debug } from '../core/app';
import { createObjectCanvas, type ObjectCanvas } from '../objects/canvas';
import { createStage } from '../scene/stage';
import { OBJECT_KIT } from '../scene/object-kit';
import { OBJECTS, GEOMETRY } from '../scene/objects';
import type { ObjFrame } from '../scene/marks';
import { BAND, FRONT_ANGLE } from '../scene/transitions';

onPage('review', {
  init(main, scope) {
    if (!main.querySelector('[data-objects-review]')) return;
    // one canvas per host, made as the host comes within a screen of the view and dropped when it goes further: the
    // page has more hosts than a browser keeps WebGL contexts (about sixteen)
    const canvases = Array.from(main.querySelectorAll<HTMLElement>('[data-obj-host]')).map((host) => ({ host, c: null as ObjectCanvas | null }));
    const near = scope.observe(
      new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            const rec = canvases.find((x) => x.host === e.target);
            if (!rec) return;
            if (e.isIntersecting && !rec.c) rec.c = createObjectCanvas(rec.host, scope, { reduce: app.reduce, finePointer: app.finePointer });
            else if (!e.isIntersecting && rec.c) {
              rec.c.destroy();
              rec.c = null;
            }
          }),
        { rootMargin: '100% 0px' },
      ),
    );
    canvases.forEach((rec) => near.observe(rec.host));
    const slotOf = (cls: string) => main.querySelector<HTMLElement>(`.${cls}`);
    const canvasOf = (el: HTMLElement): ObjectCanvas | null => canvases.find((x) => x.host.contains(el))?.c ?? null;

    main.querySelectorAll<HTMLButtonElement>('[data-play]').forEach((b) =>
      b.addEventListener('click', () => {
        const el = slotOf(b.dataset.for ?? '');
        if (el) canvasOf(el)?.play(el, b.dataset.play === 'dots' ? 'dots' : 'nothing');
      }),
    );
    main.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((b) =>
      b.addEventListener('click', () => {
        const el = slotOf(b.dataset.open ?? '');
        const c = el && canvasOf(el);
        if (!el || !c) return;
        c.setState(el, 'live');
        c.play(el, 'dots');
      }),
    );
    main.querySelectorAll<HTMLInputElement>('[data-scrub]').forEach((r) => {
      const el = slotOf(r.dataset.scrub ?? '');
      const out = main.querySelector<HTMLOutputElement>(`[data-scrub-out="${r.dataset.scrub}"]`);
      r.addEventListener('input', () => {
        if (!el) return;
        const t = parseFloat(r.value);
        canvasOf(el)?.hold(el, t);
        if (out) out.textContent = `${t.toFixed(2)} s`;
      });
      r.addEventListener('change', () => {
        // let go at the very end: the object lives on in its calm loop
        if (el && parseFloat(r.value) >= parseFloat(r.max) - 1e-3) {
          canvasOf(el)?.hold(el, null);
          if (out) out.textContent = '—';
        }
      });
    });

    if (debug()) {
      (window as unknown as { __objects: unknown }).__objects = {
        ids: Object.keys(OBJECTS),
        defs: OBJECTS,
        /** every host's canvas and its slots (by their class) */
        canvases: () => canvases.map(({ host, c }) => ({ ok: !!c, ready: host.classList.contains('objects-ready'), slots: Array.from(host.querySelectorAll<HTMLElement>('[data-obj-slot]')).map((s) => s.className) })),
        status: (cls: string) => {
          const el = slotOf(cls);
          return el ? canvasOf(el)?.status(el) ?? null : null;
        },
        play: (cls: string, from: 'nothing' | 'dots' = 'nothing') => {
          const el = slotOf(cls);
          if (el) canvasOf(el)?.play(el, from);
          return !!el;
        },
        hold: (cls: string, t: number | null, beat?: number) => {
          const el = slotOf(cls);
          if (el) canvasOf(el)?.hold(el, t, beat);
          return !!el;
        },
        /**
         * a state drawn alone on a canvas of its own, `w` device px wide, as PNG (the files the page shows without
         * WebGL: tools/qc/objects/export-objects.mjs). state: 'complete' | 'start' | 'unresolved' | a time (s)
         */
        geometry: GEOMETRY,
        /** the parts' measured numbers (object-kit.ts), for the checks */
        kit: OBJECT_KIT,
        /** review only: some of a frame's marks alone, without the platform, on a clear canvas `w` px wide (the
         *  geometry check measures each part's own silhouette: tools/qc/objects/geometry.py) */
        exportMarks: async (id: string, t: number, kinds: string[], w: number, index?: number) => {
          const def = OBJECTS[id];
          if (!def) return null;
          const f = def.at(t);
          let marks = f.marks.filter((m) => kinds.includes(m.k));
          if (index !== undefined) marks = [marks[index]].filter(Boolean);
          return (window as unknown as { __objects: { exportStill: (id: string, s: string | number, w: number, f?: ObjFrame) => Promise<unknown> } }).__objects.exportStill(id, t, w, { marks, bare: true } as ObjFrame & { bare: boolean });
        },
        exportStill: async (id: string, state: string | number, w: number, only?: ObjFrame & { bare?: boolean }) => {
          const def = OBJECTS[id];
          if (!def) return null;
          const H = def.frame.bottom - def.frame.top;
          const host = document.createElement('div');
          const dpr = window.devicePixelRatio || 1;
          Object.assign(host.style, { position: 'fixed', left: '0', top: '0', width: `${w / dpr}px`, height: `${(w * H) / 1054 / dpr}px`, zIndex: '-1' });
          document.body.appendChild(host);
          const st = createStage(host, { line: false, band: BAND['line-dots'], angle: FRONT_ANGLE, lattice: () => ({ pitch: 5.5, stagger: 0.5, ox: 0, oy: 0 }) });
          if (!st) return null;
          await st.objectsLoad(def.needs, st.canvas.width / 1054);
          for (let i = 0; i < 100 && !st.objectsReady(def.needs); i++) await new Promise((r) => setTimeout(r, 30));
          const frame = (t: number) => def.at(t);
          const t = typeof state === 'number' ? state : state === 'start' ? 0 : def.sig;
          const show =
            state === 'unresolved'
              ? ({ kind: 'dots', a: { key: id + ':complete', frame: frame(def.sig) }, b: null, p: 0, r0: 0.3, line: false } as const)
              : ({ kind: 'frame', frame: only ?? frame(t) } as const);
          st.objects([{ x: 0, y: 0, w: st.canvas.width, top: def.frame.top, bottom: def.frame.bottom, show }]);
          const url = st.canvas.toDataURL('image/png');
          const size = [st.canvas.width, st.canvas.height];
          st.destroy();
          host.remove();
          return { url, size };
        },
      };
      scope.add(() => delete (window as unknown as { __objects?: unknown }).__objects);
    }
  },
});
