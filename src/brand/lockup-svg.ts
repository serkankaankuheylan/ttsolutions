/**
 * The lock-up (emblem + SOLUTIONS, as in the header: brand/logo-data.ts) as a standalone SVG drawing, for the
 * footer's page-wide mark (served at /brand/tt-lockup.svg and /brand/tt-lockup-line.svg by src/pages/brand/).
 */
import { EMBLEM, LOCKUP } from './logo-data';

const gap = LOCKUP.gap * LOCKUP.h;
export const lockupSize = { w: +(EMBLEM.w + gap + LOCKUP.wordW).toFixed(2), h: LOCKUP.h };

const shapes = () =>
  [EMBLEM.bar, EMBLEM.stem, EMBLEM.right].map((d) => `<path d="${d}"/>`).join('') +
  `<g transform="translate(${(EMBLEM.w + gap).toFixed(2)} 0)">${LOCKUP.glyphs.map((d) => `<path d="${d}"/>`).join('')}</g>`;

/** filled black: used as a mask (its alpha is the shape) */
export const lockupFill = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lockupSize.w} ${lockupSize.h}"><g fill="#000">${shapes()}</g></svg>`;

/** the outline, a hairline at any size */
export const lockupLine = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lockupSize.w} ${lockupSize.h}"><g fill="none" stroke="#bedeee" stroke-opacity="0.26" stroke-width="1" vector-effect="non-scaling-stroke">${shapes().replaceAll('<path ', '<path vector-effect="non-scaling-stroke" ')}</g></svg>`;
