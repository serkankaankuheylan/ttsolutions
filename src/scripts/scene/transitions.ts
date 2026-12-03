/**
 * How the “Built for execution” scene changes from one picture to the next: one setting.
 *
 *   'line-dots'  a thin line of light leads; right behind it the new state resolves out of the dot matrix
 *                (approved). Inside a card the loose parts move and settle behind that same line.
 *   'dots'       the same dot matrix without the line
 *   'fade'       plain crossfades of the finished renders: also what happens without WebGL2
 * For review, ?fx=line-dots|dots|fade overrides it without a rebuild.
 */
export type FxName = 'line-dots' | 'dots' | 'fade';
export const SCENE_FX: FxName = 'line-dots';

/** the line runs parallel to the logo's diagonal cut (45.6°), so the front travels at 44.4°, towards the lower right */
export const FRONT_ANGLE = (44.4 * Math.PI) / 180;
/** share of the sweep over which a dot grows from nothing to merged */
export const BAND: Record<Exclude<FxName, 'fade'>, number> = { 'line-dots': 0.15, dots: 0.2 };

export function sceneFx(): FxName {
  const asked = new URLSearchParams(location.search).get('fx');
  return asked === 'line-dots' || asked === 'dots' || asked === 'fade' ? asked : SCENE_FX;
}

/** two images and a progress value: the fallback technique, on the real <img> elements */
export interface ImageTransition {
  attach(from: HTMLImageElement | null, to: HTMLImageElement | null): void;
  render(progress: number): void;
  detach(): void;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** a crossfade in which the arriving state is fully in before the leaving one goes, so a shared platform never dims */
export function fadeTransition(): ImageTransition {
  let a: HTMLImageElement | null = null;
  let b: HTMLImageElement | null = null;
  const reset = (img: HTMLImageElement | null) => {
    if (!img) return;
    img.style.opacity = '';
    img.classList.remove('is-on');
  };
  return {
    attach(from, to) {
      a = from;
      b = to;
      a?.classList.add('is-on');
      b?.classList.add('is-on');
    },
    render(p) {
      const t = clamp01(p);
      if (b) b.style.opacity = String(Math.min(1, t * 2));
      if (a) a.style.opacity = String(b ? (t < 0.5 ? 1 : 1 - (t - 0.5) * 2) : 1 - t);
    },
    detach() {
      reset(a);
      reset(b);
      a = b = null;
    },
  };
}
