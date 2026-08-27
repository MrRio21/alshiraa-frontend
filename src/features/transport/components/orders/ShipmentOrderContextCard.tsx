import type { ReactNode } from 'react'
import {
  CARGO_FORM_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
} from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm, ShipmentMode } from '@/features/shipments/types/shipment.type'
import {
  formatCargoQuantity,
  workQueuePartyName,
} from '../../utils/transportWorkQueue.helpers'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'

interface ShipmentOrderContextCardProps {
  item: TransportWorkQueueItem
}

function modeLabel(mode?: string | null): string | null {
  if (!mode) return null
  return SHIPMENT_MODE_LABELS[mode as ShipmentMode] ?? mode
}

function cargoFormLabel(form?: string | null): string | null {
  if (!form) return null
  return CARGO_FORM_LABELS[form as CargoForm] ?? form
}

function ContextItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm text-slate-700 break-words">{value || '—'}</div>
    </div>
  )
}

export function ShipmentOrderContextCard({ item }: ShipmentOrderContextCardProps) {
  const cargoSummary = formatCargoQuantity(item)
  const containers = item.cargo.containers ?? []
  const containerNumbers = containers
    .map((container) => container.container_number)
    .filter(Boolean)

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
        <p className="text-xs text-slate-500">الشحنة</p>
        <p className="text-lg font-bold tracking-wide text-slate-900" dir="ltr">
          {item.transaction_number || `#${item.shipment_id}`}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <ContextItem label="العميل" value={workQueuePartyName(item.client)} />
        <ContextItem label="العميل الفرعي" value={workQueuePartyName(item.sub_client)} />
        <ContextItem
          label="بوليصة الشحن"
          value={item.bl_number ? <span dir="ltr">{item.bl_number}</span> : null}
        />
        <ContextItem
          label="رقم البيان"
          value={item.bayan_number ? <span dir="ltr">{item.bayan_number}</span> : null}
        />
        <ContextItem label="وسيلة الشحن" value={modeLabel(item.shipment_mode)} />
        <ContextItem label="شكل البضاعة" value={cargoFormLabel(item.cargo_form)} />
        {!item.cargo.is_container_cargo && (
          <>
            <ContextItem
              label="الوزن القائم"
              value={
                item.cargo.gross_weight != null && item.cargo.gross_weight !== ''
                  ? `${formatQty(item.cargo.gross_weight)} كجم`
                  : null
              }
            />
            <ContextItem
              label="عدد الطرود"
              value={
                item.cargo.packages_count != null ? formatQty(item.cargo.packages_count) : null
              }
            />
          </>
        )}
        {cargoSummary && <ContextItem label="الكمية" value={cargoSummary} />}
        {item.cargo.is_container_cargo && containerNumbers.length > 0 && (
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="text-[11px] text-slate-400">الحاويات</p>
            <p className="mt-0.5 text-sm text-slate-700" dir="ltr">
              {containerNumbers.join(' · ')}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
