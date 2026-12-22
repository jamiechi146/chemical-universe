// Review-status badge shown next to an item title (reaction and knowledge pages).
import { reviewOf, type Subject } from '../registry.ts';
import type { Review } from '../data/review.ts';
import { esc } from '../dom.ts';
import { t } from '../i18n/index.ts';

/** review-status badge shown next to the item title */
export const reviewBadge = (s: Subject, module: string, id: string): string => statusBadge(reviewOf(s, module, id));

/** badge for a review record; no record = unreviewed */
export function statusBadge(r: Review = { status: 'unreviewed' }): string {
  const label = r.status === 'reviewed' && r.reviewer && r.date ? t('reviewedBy', { who: r.reviewer, date: r.date }) : t(`review_${r.status}`);
  return ` <span class="rev rev-${r.status}" title="${esc(t('reviewStatus'))}${r.note ? ': ' + esc(r.note) : ''}">${esc(label)}</span>`;
}
