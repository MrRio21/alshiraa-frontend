import { Plane, Ship, Truck, type LucideIcon } from 'lucide-react'
import type { ShipmentMode } from '@/features/transport/types/shipment.type'
import { SHIPMENT_MODE_LABELS } from '@/features/transport/utils/shipmentLabels'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

const MODE_STYLES: Record<ShipmentMode, { icon: LucideIcon; className: string }> = {
  sea: { icon: Ship, className: 'bg-sky-50 text-sky-800' },
  land: { icon: Truck, className: 'bg-emerald-50 text-emerald-800' },
  air: { icon: Plane, className: 'bg-violet-50 text-violet-800' },
}

function isShipmentMode(value: unknown): value is ShipmentMode {
  return value === 'sea' || value === 'land' || value === 'air'
}

interface ShipmentModeBadgeProps {
  mode?: string | null
  /** Optional secondary text, e.g. the cargo form, shown under the badge. */
  detail?: string | null
  className?: string
}

/** بحري / بري / جوي — same look in every transport table. */
export function ShipmentModeBadge({ mode, detail, className }: ShipmentModeBadgeProps) {
  if (!isShipmentMode(mode)) return <span className="text-[13px] text-slate-300">—</span>

  const { icon: Icon, className: tone } = MODE_STYLES[mode]
  return (
    <span className={cn('inline-flex flex-col items-start gap-0.5', className)}>
      <span className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold', tone)}>
        <Icon className="h-3 w-3" aria-hidden />
        {t(SHIPMENT_MODE_LABELS[mode])}
      </span>
      {detail ? <span className="truncate text-[11px] text-slate-500">{detail}</span> : null}
    </span>
  )
}
