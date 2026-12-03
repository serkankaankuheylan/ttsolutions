/**
 * The dawn band's alternative (?band=grid): noise resolves into structure.
 * At the top of the band the points are scattered and trembling; going down they settle onto the 20 px grid
 * that carries on into the section (.exec::before) and under the board. Scrolling lets the order win further.
 * Drawn only while the band is on screen; with reduced motion it is one still frame.
 */
type Ctx = { reduce: boolean };

const STEP = 20; // the section's grid
const OFF = 1.5; // its dot centre inside a cell

/** set up with the home page; returns its teardown */
export function initDawnGrid(ctx: Ctx, main: HTMLElement): () => void {
  const none = () => {};
  const root = document.documentElement;
  if (root.dataset.band !== 'grid') return none;
  const dawn = main.querySelector<HTMLElement>('[data-dawn]');
  const canvas = main.querySelector<HTMLCanvasElement>('[data-dawn-grid]');
  const g = canvas?.getContext('2d');
  if (!dawn || !canvas || !g) return none;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let pts: { x: number; y: number; dx: number; dy: number; ph: number; sp: number }[] = [];
  // a fixed seed: the same scatter on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const layout = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = dawn.clientWidth;
    H = dawn.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    seed = 7;
    pts = [];
    for (let y = OFF; y < H; y += STEP) {
      for (let x = OFF; x < W + STEP; x += STEP) {
        const a = rnd() * Math.PI * 2;
        const r = 0.35 + 0.65 * rnd();
        pts.push({ x, y, dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.7, ph: rnd() * 6.283, sp: 0.7 + rnd() * 0.9 });
      }
    }
  };

  const light = root.dataset.day === 'light';
  const BUCKETS = 8;
  const draw = (time: number) => {
    const r = dawn.getBoundingClientRect();
    // 0 while the band enters at the bottom of the screen, 1 when it leaves at the top
    const s = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const t = time / 1000;
    const paths: Path2D[] = Array.from({ length: BUCKETS }, () => new Path2D());
    for (const p of pts) {
      const k = p.y / H; // 0 at the top, 1 where the band meets the section
      const order = k * k * (3 - 2 * k);
      const dis = (1 - order) * (1 - 0.6 * s);
      const amp = 34 * dis;
      const tremble = 2.2 * dis;
      const x = p.x + p.dx * amp + (ctx.reduce ? 0 : Math.sin(t * p.sp * 1.7 + p.ph) * tremble);
      const y = p.y + p.dy * amp + (ctx.reduce ? 0 : Math.cos(t * p.sp * 1.3 + p.ph * 1.7) * tremble);
      const rad = 1 + 0.9 * dis;
      const b = Math.min(BUCKETS - 1, Math.floor(dis * BUCKETS));
      paths[b].moveTo(x + rad, y);
      paths[b].arc(x, y, rad, 0, Math.PI * 2);
    }
    paths.forEach((path, b) => {
      const dis = (b + 0.5) / BUCKETS;
      const alpha = 0.15 + 0.55 * dis;
      // on the light alternative the grid ends on paper: dark points there, light ones in the night above
      g.fillStyle = light && dis < 0.35 ? `rgba(10,22,40,${0.16 + 0.2 * dis})` : `rgba(183,246,239,${alpha})`;
      g.fill(path);
    });
  };

  let raf = 0;
  let visible = false;
  const loop = (time: number) => {
    draw(time);
    raf = visible && !ctx.reduce ? requestAnimationFrame(loop) : 0;
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible && !raf) raf = requestAnimationFrame(loop);
  });
  layout();
  draw(0);
  io.observe(dawn);
  let rt = 0;
  const onResize = () => {
    window.clearTimeout(rt);
    rt = window.setTimeout(() => {
      layout();
      draw(performance.now());
    }, 120);
  };
  window.addEventListener('resize', onResize);
  // with reduced motion the frame still follows the scroll, it just does not tremble
  const onScroll = () => visible && draw(0);
  if (ctx.reduce) window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    visible = false;
    io.disconnect();
    window.clearTimeout(rt);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onScroll);
  };
}
