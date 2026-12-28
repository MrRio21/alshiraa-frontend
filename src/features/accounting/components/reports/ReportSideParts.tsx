import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'
import type { ReportSide } from '../../types/financialReport.type'
import { REPORT_SIDES, sideLabel } from './reportSide'
import { formatAmount } from '../shared/formatAmount'

const SIDE_BADGES: Record<ReportSide, string> = { transport: 'badge-info', yards: 'badge-warning', general: 'badge-neutral' }

/** Whose a movement is: transport, general, or the yard's name. */
export function SideBadge({ side, yard }: { side: ReportSide; yard?: string | null }) {
  return <span className={cn(SIDE_BADGES[side], 'whitespace-nowrap')}>{yard ?? sideLabel(side)}</span>
}

/** Each side's part of a balance, then the whole. */
export function SideSummary({ sides, total, totalLabel }: { sides: Partial<Record<ReportSide, string>>; total: string; totalLabel?: string }) {
  const figures = REPORT_SIDES.filter((side) => sides[side] !== undefined).map((side) => ({ key: side as string, label: sideLabel(side), value: sides[side] as string }))
  return (
    <dl className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" data-testid="side-summary">
      {[...figures, { key: 'total', label: totalLabel ?? t('الإجمالي'), value: total }].map(({ key, label, value }) => (
        <div key={key} data-testid={`side-${key}`} className={cn('rounded-xl border px-3 py-2 sm:min-w-36', key === 'total' ? 'border-navy-100 bg-navy-50' : 'border-slate-200 bg-white')}>
          <dt className="text-xs text-slate-500">{label}</dt>
          <dd className={cn('font-bold', key === 'total' ? 'text-navy-900' : 'text-slate-800')}><span dir="ltr" className="tabular-nums">{formatAmount(value)}</span></dd>
        </div>
      ))}
    </dl>
  )
}
