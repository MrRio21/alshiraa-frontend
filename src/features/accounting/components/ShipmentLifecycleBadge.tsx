import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import type { AccountingShipment } from '../types/shipmentService.type'

const STYLES: Record<string, { label: string; className: string }> = {
  open: { label: 'مفتوحة', className: 'bg-emerald-50 text-emerald-700' },
  closed: { label: 'مقفولة', className: 'bg-slate-100 text-slate-600' },
  cancelled: { label: 'ملغاة', className: 'bg-red-50 text-red-600' },
}

export function ShipmentLifecycleBadge({ status }: { status: AccountingShipment['lifecycle_status'] }) {
  const style = status ? STYLES[status] : undefined
  if (!style) return null

  return <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', style.className)}>{t(style.label)}</span>
}
