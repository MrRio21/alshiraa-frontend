import { useState, type ReactNode } from 'react'
import { AlertTriangle, ChevronDown, MapPin, Phone } from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  CARGO_FORM_LABELS,
  CONTAINER_STATUS_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
} from '@/features/shipments/utils/shipmentLabels'
import { readinessCodeLabel } from '@/features/shipments/utils/followUpLabels'
import type { CargoForm, ShipmentContainerStatus, ShipmentMode } from '@/features/shipments/types/shipment.type'
import { cn } from '@/lib/utils'
import {
  getTransportWorkItemStatusLabel,
  getTransportWorkItemStatusVariant,
} from '../../constants/transportWorkQueue.constants'
import { useMarkTransportWorkQueueWorking } from '../../hooks/useTransportWorkQueue'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import {
  formatCargoQuantity,
  workQueuePartyName,
  workQueueUserName,
} from '../../utils/transportWorkQueue.helpers'
import { formatTransportDate, formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { ExpectedDepartureControl } from './ExpectedDepartureControl'
import { WorkQueueItemActions } from './WorkQueueItemActions'

interface TransportWorkQueueItemCardProps {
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

function containerStatusLabel(status?: string | null): string {
  if (!status) return '—'
  return CONTAINER_STATUS_LABELS[status as ShipmentContainerStatus] ?? status
}

function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm text-slate-700 break-words">{value || '—'}</div>
    </div>
  )
}

export function TransportWorkQueueItemCard({ item }: TransportWorkQueueItemCardProps) {
  const [expanded, setExpanded] = useState(false)
  const { mutate: markWorking, isPending, variables } = useMarkTransportWorkQueueWorking()
  const isStarting = isPending && variables === item.shipment_id
  const isNew = item.transport_status === 'new'
  const cargoSummary = formatCargoQuantity(item)
  const cityName =
    item.delivery.delivery_city?.name_ar?.trim() ||
    item.delivery.delivery_city?.name_en?.trim() ||
    null
  const mapsUrl = item.delivery.location_url?.trim() || null
  const containers = item.cargo.containers ?? []
  const overrideCodes = item.override_missing_requirements ?? []

  return (
    <article
      className={cn(
        'card overflow-hidden border-r-4',
        isNew ? 'border-r-cyan-400' : 'border-r-[#1B4F9C]'
      )}
    >
      {item.was_transferred_with_override && (
        <div className="flex items-start gap-2 border-b border-amber-100 bg-amber-50/80 px-4 py-2">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <p className="text-xs text-amber-800">
            نُقلت إلى النقل بتجاوز الجاهزية
            {overrideCodes.length > 0
              ? ` — ${overrideCodes.map((code) => readinessCodeLabel(code)).join('، ')}`
              : ''}
          </p>
        </div>
      )}

      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-lg font-bold tracking-wide text-slate-900" dir="ltr">
              {item.transaction_number || `#${item.shipment_id}`}
            </p>
            <p className="text-sm text-slate-700">
              {workQueuePartyName(item.client)}
              {item.sub_client ? (
                <span className="text-slate-500"> · {workQueuePartyName(item.sub_client)}</span>
              ) : null}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {modeLabel(item.shipment_mode) && (
                <span className="badge-neutral">{modeLabel(item.shipment_mode)}</span>
              )}
              {cargoFormLabel(item.cargo_form) && (
                <span className="badge-neutral">{cargoFormLabel(item.cargo_form)}</span>
              )}
              {item.readiness.has_storage_fees && <span className="badge-warning">أرضيات</span>}
            </div>
          </div>
          <StatusBadge
            variant={getTransportWorkItemStatusVariant(item.transport_status)}
            label={getTransportWorkItemStatusLabel(item.transport_status)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-start gap-2 text-sm text-slate-700">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">مدينة التسليم</p>
              <p>{cityName || '—'}</p>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#1B4F9C] hover:underline"
                >
                  موقع التسليم
                </a>
              )}
            </div>
          </div>
          <div className="flex items-start gap-2 text-sm text-slate-700">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-[11px] text-slate-400">هاتف المستلم</p>
              <p dir="ltr">{item.delivery.recipient_phone || '—'}</p>
            </div>
          </div>
          <div className="text-sm text-slate-700">
            <p className="text-[11px] text-slate-400">دخول النقل</p>
            <p>{formatTransportDateTime(item.readiness.entered_transport_at)}</p>
            {item.readiness.waiting_hours != null && (
              <p className="text-xs text-slate-400">
                منذ {item.readiness.waiting_hours.toLocaleString('ar-SA')} ساعة
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          {item.bl_number && (
            <span>
              <span className="text-slate-400">بوليصة الشحن: </span>
              <span dir="ltr">{item.bl_number}</span>
            </span>
          )}
          {item.bayan_number && (
            <span>
              <span className="text-slate-400">رقم البيان: </span>
              <span dir="ltr">{item.bayan_number}</span>
            </span>
          )}
          {cargoSummary && <span>{cargoSummary}</span>}
          {item.readiness.has_storage_fees && item.readiness.storage_start_date && (
            <span>
              بداية الأرضيات: {formatTransportDate(item.readiness.storage_start_date)}
            </span>
          )}
        </div>

        {item.cargo.is_container_cargo && containers.length > 0 && (
          <p className="text-sm text-slate-600" dir="ltr">
            {containers
              .map((container) => container.container_number)
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}

        <ExpectedDepartureControl
          key={`${item.shipment_id}-${item.expected_departure_at ?? ''}`}
          shipmentId={item.shipment_id}
          value={item.expected_departure_at}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <WorkQueueItemActions
            item={item}
            isStarting={isStarting}
            onStartWorking={() => markWorking(item.shipment_id)}
          />
          <button
            type="button"
            className="btn-ghost btn-sm text-slate-500"
            onClick={() => setExpanded((open) => !open)}
            aria-expanded={expanded}
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')} />
            {expanded ? 'إخفاء التفاصيل' : 'المزيد من التفاصيل'}
          </button>
        </div>

        {expanded && (
          <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50/80 p-3 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="اسم المستلم" value={item.delivery.recipient_name} />
            <DetailItem
              label="تاريخ التفريغ"
              value={formatTransportDateTime(
                item.cargo.discharged_at ?? item.readiness.discharged_at
              )}
            />
            {!item.cargo.is_container_cargo && (
              <>
                <DetailItem
                  label="الوزن القائم"
                  value={
                    item.cargo.gross_weight != null && item.cargo.gross_weight !== ''
                      ? `${formatQty(item.cargo.gross_weight)} كجم`
                      : null
                  }
                />
                <DetailItem
                  label="عدد الطرود"
                  value={
                    item.cargo.packages_count != null
                      ? formatQty(item.cargo.packages_count)
                      : null
                  }
                />
                <DetailItem
                  label="الحجم"
                  value={
                    item.cargo.volume_cbm != null && item.cargo.volume_cbm !== ''
                      ? `${formatQty(item.cargo.volume_cbm)} م³`
                      : null
                  }
                />
              </>
            )}
            {item.readiness.has_storage_fees && (
              <>
                <DetailItem
                  label="أيام الأرضيات"
                  value={
                    item.readiness.storage_days != null
                      ? item.readiness.storage_days.toLocaleString('ar-SA')
                      : null
                  }
                />
                <DetailItem
                  label="الأيام المجانية"
                  value={
                    item.readiness.free_days != null
                      ? item.readiness.free_days.toLocaleString('ar-SA')
                      : null
                  }
                />
              </>
            )}
            <DetailItem
              label="بدأ العمل"
              value={
                item.work_started_at
                  ? `${formatTransportDateTime(item.work_started_at)}${
                      item.work_started_by?.name
                        ? ` — ${workQueueUserName(item.work_started_by)}`
                        : ''
                    }`
                  : null
              }
            />
            <DetailItem
              label="آخر تحديث لموعد المغادرة"
              value={
                item.expected_departure_updated_at
                  ? `${formatTransportDateTime(item.expected_departure_updated_at)}${
                      item.expected_departure_updated_by?.name
                        ? ` — ${workQueueUserName(item.expected_departure_updated_by)}`
                        : ''
                    }`
                  : null
              }
            />
            {item.bayan_date_hijri && (
              <DetailItem label="تاريخ البيان الهجري" value={item.bayan_date_hijri} />
            )}

            {item.cargo.is_container_cargo && containers.length > 0 && (
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="mb-2 text-[11px] text-slate-400">الحاويات</p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-right text-sm">
                    <thead>
                      <tr className="text-[11px] text-slate-400">
                        <th className="pb-1 font-medium">الرقم</th>
                        <th className="pb-1 font-medium">الحجم / النوع</th>
                        <th className="pb-1 font-medium">الوزن</th>
                        <th className="pb-1 font-medium">الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {containers.map((container) => (
                        <tr key={container.id} className="border-t border-slate-200/80">
                          <td className="py-1.5" dir="ltr">
                            {container.container_number || '—'}
                          </td>
                          <td className="py-1.5">
                            {[container.container_size, container.container_type]
                              .filter(Boolean)
                              .join(' ') || '—'}
                          </td>
                          <td className="py-1.5">
                            {container.gross_weight != null && container.gross_weight !== ''
                              ? `${formatQty(container.gross_weight)} كجم`
                              : '—'}
                          </td>
                          <td className="py-1.5">{containerStatusLabel(container.current_status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
