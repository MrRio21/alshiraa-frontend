import { cn } from '@/lib/utils'
import { containerProgressSummaryItems } from '../../utils/containerWorkspace.helpers'
import type { TransportContainerProgressSummary } from '../../types/transportTripContainer.type'
import { t } from '@/i18n/t'

interface ContainerProgressSummaryBarProps {
  total: number
  summary?: TransportContainerProgressSummary
}

const ITEM_CHIP: Record<string, string> = {
  completed: 'bg-emerald-100 text-emerald-800',
  delivered: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  at_yard: 'bg-sky-100 text-sky-800',
  moving: 'bg-amber-100 text-amber-900',
  planned: 'bg-navy-50 text-navy-800',
  unplanned: 'bg-amber-100 text-amber-950',
}

export function ContainerProgressSummaryBar({ total, summary }: ContainerProgressSummaryBarProps) {
  const items = containerProgressSummaryItems(summary)

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p className="inline-flex items-center rounded-full bg-navy-700 px-2.5 py-0.5 text-xs font-semibold text-white">
        {total} {t('حاويات')}
      </p>
      {items.map((item) => (
        <p
          key={item.key}
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
            ITEM_CHIP[item.key] ?? 'bg-slate-100 text-slate-700'
          )}
        >
          <span className="font-semibold">{item.count}</span> {t(item.label)}
        </p>
      ))}
    </div>
  )
}
