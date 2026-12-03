/**
 * Insights' records (TASARIM.md §14): every Markdown file in src/insights/ is an article, its file name its address
 * (/blog/<name>). Today there are none: the index opens in its waiting state and no article address exists. How to
 * add one: site/DEVIR.md §12.2, “Yazı eklemek”. The samples in src/insights/_sample/ are for the review page only
 * (pages/review/[sample].astro): they never reach the site.
 */
import type { InsightType } from './insights';

export interface PostMeta {
  title: string;
  type: InsightType;
  /** YYYY-MM-DD */
  date: string;
  /** the one sentence under the title (and the index's) */
  lead: string;
  /** reading time, minutes */
  minutes: number;
  /** the service it belongs to (its address under /services): the small plate at its end */
  service?: string;
  /** [Yer tutucu] until TT sends it: without it the block is not shown */
  author?: { name: string; title: string };
}
export interface Post extends PostMeta {
  slug: string;
  // (Astro's compiled Markdown: its body, and its headings for the contents)
  Content: (props: Record<string, unknown>) => unknown;
  headings: { depth: number; slug: string; text: string }[];
}
type Md = { frontmatter: PostMeta; Content: Post['Content']; getHeadings: () => Post['headings'] };

// (YAML reads an unquoted 2026-11-18 as a date, a quoted one as text: either way, YYYY-MM-DD)
const isoOf = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));
const load = (files: Record<string, Md>): Post[] =>
  Object.entries(files)
    .map(([path, m]) => ({ ...m.frontmatter, date: isoOf(m.frontmatter.date), slug: path.split('/').pop()!.replace(/\.md$/, ''), Content: m.Content, headings: m.getHeadings() }))
    .sort((a, b) => b.date.localeCompare(a.date));

/** review only */
export const samples: Post[] = load(import.meta.glob<Md>('../insights/_sample/*.md', { eager: true }));
// a check-only build (TT_SAMPLE_POSTS=1, never the site's): the samples stand in as records, so the record pages, their
// share cards and their structured data can be checked before TT's first record (site/DEVIR.md §16.9)
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
export const posts: Post[] = env?.TT_SAMPLE_POSTS === '1' ? samples : load(import.meta.glob<Md>('../insights/*.md', { eager: true }));

export const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** the few words the record pages need that the inventory does not have (TASLAK, TASARIM.md §19) */
export const postUi = {
  minutes: (n: number) => `${n} min read`,
  copyLink: 'Copy link',
  copied: 'Copied',
  copy: 'Copy',
  contents: 'On this page',
  prev: 'Previous',
  next: 'Next',
  filters: 'Show only',
};
