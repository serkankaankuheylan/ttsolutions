/**
 * Insights, /blog (TASARIM.md §14): every text verbatim from site-audit/content/pages/blog.md (ids in the comments).
 * There are no articles in the inventory: the index opens in its waiting state (§14.3) and no article address
 * exists. An article is a Markdown file in src/insights/ (site/DEVIR.md §12.2, “Yazı eklemek”); the index and
 * /blog/<file name> pick it up.
 */

export type InsightType = 'frameworks' | 'cases' | 'guidance';

export const insights = {
  title: "Insights & Updates", // blog.u017
  lead: "Practical, field-tested lessons on execution, strategy, and structured delivery.", // blog.u018
  text: "We share what works in real projects: how to reduce ambiguity, align stakeholders, and deliver outcomes with a clear cadence. Until the blog goes live, you can follow our updates and frameworks on LinkedIn.", // blog.u019
  waiting: {
    status: "Coming Soon", // blog.u020 (the old section's heading: the status of every empty row, and the plate's)
    title: "We are preparing the blog.", // blog.u022
    text: "Soon you will find delivery playbooks, decision frameworks, and practical case studies from real engagements. For now, the best way to stay in the loop is LinkedIn.", // blog.u023
    follow: { label: "Follow us on LinkedIn", href: "https://www.linkedin.com/company/ttsolutionsintl" }, // blog.u025 (new tab)
    ask: { label: "Get in touch", href: "/contact" }, // blog.u027 (“Get in touch →”, to /contact)
  },
  expect: {
    title: "What to expect", // blog.u028
    lead: "Short, actionable content you can use immediately.", // blog.u029
  },
  /** the three kinds of record (§14.1): the index's groups and filters, each with its “What to expect” sentence */
  types: [
    { key: 'frameworks', name: "Execution frameworks", text: "How we structure delivery, define scope, and keep teams aligned. Templates, cadences, and governance patterns you can copy." }, // blog.u031–u032
    { key: 'cases', name: "Case studies", text: "Real project learnings, what worked, what did not, and how we adjusted when constraints changed." }, // blog.u034–u035
    { key: 'guidance', name: "Practical guidance", text: "Checklists and decision tools for founders and operators. Clear steps, no fluff, just execution support." }, // blog.u037–u038
  ] as { key: InsightType; name: string; text: string }[],
  stay: {
    title: "Stay updated", // blog.u039
    text: "Follow us on LinkedIn for new insights and project learnings while we finalize the blog. If you want to discuss a specific challenge, reach out and we will point you in the right direction.", // blog.u040
    follow: { label: "Follow on LinkedIn", href: "https://www.linkedin.com/company/ttsolutionsintl" }, // blog.u042 (new tab)
  },
};
