import { STAGE_COLORS, STAGE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentStage } from '@/features/shipments/types/shipment.type'
import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'

export function StageBadge({
  stage,
  className,
}: {
  stage?: string | null
  className?: string
}) {
  if (!stage) {
    return <span className="text-slate-400">—</span>
  }

  const colors = STAGE_COLORS[stage as ShipmentStage]
  const label = STAGE_LABELS[stage as ShipmentStage]

  return (
    <span
      className={cn(
        'inline-flex max-w-full truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ring-black/5',
        colors?.bg ?? 'bg-slate-100',
        colors?.text ?? 'text-slate-700',
        className
      )}
    >
      {label ? t(label) : t(stage)}
    </span>
  )
}
