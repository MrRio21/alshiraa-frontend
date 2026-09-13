import { containerProgressSummaryItems } from '../../utils/containerWorkspace.helpers'
import type { TransportContainerProgressSummary } from '../../types/transportTripContainer.type'
import { t } from '@/i18n/t'

interface ContainerProgressSummaryBarProps {
  total: number
  summary?: TransportContainerProgressSummary
}

export function ContainerProgressSummaryBar({ total, summary }: ContainerProgressSummaryBarProps) {
  const items = containerProgressSummaryItems(summary)

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <p className="font-semibold text-slate-800">{total}  {t('حاويات')}</p>
      {items.map((item) => (
        <p key={item.key} className="text-slate-600">
          <span className="font-semibold text-slate-800">{item.count}</span> {t(item.label)}
        </p>
      ))}
    </div>
  )
}
