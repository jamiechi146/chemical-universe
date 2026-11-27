// Review-status badge shown next to an item title (reaction and knowledge pages).
import { reviewOf, type Subject } from '../registry.ts';
import { esc } from '../dom.ts';
import { t } from '../i18n/index.ts';

/** review-status badge shown next to the item title */
export function reviewBadge(s: Subject, module: string, id: string): string {
  const r = reviewOf(s, module, id);
  const label = r.status === 'reviewed' && r.reviewer && r.date ? t('reviewedBy', { who: r.reviewer, date: r.date }) : t(`review_${r.status}`);
  return ` <span class="rev rev-${r.status}" title="${esc(t('reviewStatus'))}${r.note ? ': ' + esc(r.note) : ''}">${esc(label)}</span>`;
}
