import type { AccessWarning } from '../../types/accessControl.type'
import { getReviewTone, REVIEW_TONE_LABELS } from '../../utils/accessControlLabels'
import { t } from '@/i18n/t'


const TONE_CLASS: Record<string, string> = {
  problem: 'bg-red-50 text-red-700',
  review: 'bg-amber-50 text-amber-800',
  info: 'bg-cyan-50 text-cyan-800',
  none: 'text-slate-400',
}

export function AccessReviewStatus({ warnings }: { warnings: AccessWarning[] }) {
  const tone = getReviewTone(warnings)
  return (
    <span className={`inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-medium ${TONE_CLASS[tone]}`}>
      {t(REVIEW_TONE_LABELS[tone])}
    </span>
  )
}
