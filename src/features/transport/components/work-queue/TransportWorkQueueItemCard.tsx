import { useState, type ReactNode } from 'react'
import { AlertTriangle, ChevronDown, ExternalLink, MapPin, Phone } from 'lucide-react'
import {
  CARGO_FORM_LABELS,
  CONTAINER_STATUS_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
} from '@/features/shipments/utils/shipmentLabels'
import { readinessCodeLabel } from '@/features/shipments/utils/followUpLabels'
import type { CargoForm, ShipmentContainerStatus, ShipmentMode } from '@/features/shipments/types/shipment.type'
import { cn } from '@/lib/utils'
import { getTransportWorkItemStatusLabel } from '../../constants/transportWorkQueue.constants'
import { useMarkTransportWorkQueueWorking } from '../../hooks/useTransportWorkQueue'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import {
  formatCargoQuantity,
  workQueuePartyName,
  workQueuePortName,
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

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function WorkQueueStatusChip({ status }: { status: string }) {
  const isNew = status === 'new'
  const isWorking = status === 'working'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold',
        isNew && 'bg-cyan-100 text-cyan-800',
        isWorking && 'bg-[#1B4F9C]/12 text-[#1B4F9C]',
        !isNew && !isWorking && 'bg-slate-100 text-slate-600'
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          isNew && 'bg-cyan-500',
          isWorking && 'bg-[#1B4F9C]',
          !isNew && !isWorking && 'bg-slate-400'
        )}
      />
      {getTransportWorkItemStatusLabel(status)}
    </span>
  )
}

function collectWarnings(item: TransportWorkQueueItem, cityName: string | null): string[] {
  const warnings: string[] = []
  const overrideCodes = item.override_missing_requirements ?? []

  if (item.was_transferred_with_override) {
    warnings.push(
      overrideCodes.length > 0
        ? `تجاوز الجاهزية — ${overrideCodes.map((code) => readinessCodeLabel(code)).join('، ')}`
        : 'تجاوز الجاهزية'
    )
  }
  if (item.readiness.has_storage_fees) {
    warnings.push('أرضيات')
  }
  if (item.transport_status === 'working' && !item.expected_departure_at) {
    warnings.push('لم يُحدد موعد الخروج')
  }
  if (!cityName) {
    warnings.push('مدينة التسليم غير محددة')
  }
  if (!item.delivery.recipient_phone?.trim()) {
    warnings.push('هاتف المستلم غير موجود')
  }

  return warnings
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
  const phone = item.delivery.recipient_phone?.trim() || null
  const containers = item.cargo.containers ?? []
  const containerNumbers = containers.map((container) => container.container_number).filter(Boolean)
  const containerPreview = containerNumbers.slice(0, 2).join(' · ')
  const extraContainers = containerNumbers.length > 2 ? containerNumbers.length - 2 : 0
  const mode = modeLabel(item.shipment_mode)
  const cargoForm = cargoFormLabel(item.cargo_form)
  const warnings = collectWarnings(item, cityName)
  const clientName = workQueuePartyName(item.client)
  const subClientName = item.sub_client ? workQueuePartyName(item.sub_client) : null
  const portName = workQueuePortName(item.port_of_entry)

  return (
    <article
      className={cn(
        'card overflow-hidden border-r-4',
        isNew ? 'border-r-cyan-400' : 'border-r-[#1B4F9C]'
      )}
    >
      {warnings.length > 0 && (
        <div className="flex items-center gap-1.5 border-b border-amber-100 bg-amber-50/70 px-3 py-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <p className="min-w-0 truncate text-xs text-amber-800" title={warnings.join(' · ')}>
            {warnings.join(' · ')}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 px-3 py-2.5 md:grid-cols-[minmax(0,1fr)_minmax(220px,16rem)] md:items-start md:gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.25fr)_minmax(200px,0.95fr)] lg:px-3.5">
        <div className="min-w-0 space-y-1">
          <p className="text-base font-bold tracking-wide text-slate-900">
            <LtrValue>{item.transaction_number || `#${item.shipment_id}`}</LtrValue>
          </p>
          <p className="truncate text-sm text-slate-700">
            {clientName}
            {subClientName ? <span className="text-slate-500"> · {subClientName}</span> : null}
          </p>
          {(mode || cargoForm) && (
            <p className="text-xs text-slate-500">
              {[mode, cargoForm].filter(Boolean).join(' • ')}
            </p>
          )}
          <WorkQueueStatusChip status={item.transport_status} />
        </div>

        <div className="order-last min-w-0 space-y-1 text-sm md:col-span-2 lg:order-none lg:col-span-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-700">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className={cityName ? 'font-medium' : 'text-slate-400'}>
              {cityName || 'مدينة غير محددة'}
            </span>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-[#1B4F9C] hover:underline"
              >
                خرائط
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          {phone && (
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <LtrValue>{phone}</LtrValue>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
            {item.bl_number && (
              <span>
                <span className="text-slate-400">B/L </span>
                <LtrValue className="font-medium text-slate-700">{item.bl_number}</LtrValue>
              </span>
            )}
            {item.bayan_number && (
              <span>
                <span className="text-slate-400">بيان </span>
                <LtrValue className="font-medium text-slate-700">{item.bayan_number}</LtrValue>
              </span>
            )}
            {cargoSummary && <span>{cargoSummary}</span>}
          </div>
          {item.cargo.is_container_cargo && containerPreview && (
            <p className="text-xs text-slate-500">
              <LtrValue>
                {containerPreview}
                {extraContainers > 0 ? ` +${extraContainers}` : ''}
              </LtrValue>
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-2 md:border-s md:border-slate-100 md:ps-4">
          <ExpectedDepartureControl
            key={`${item.shipment_id}-${item.expected_departure_at ?? ''}`}
            shipmentId={item.shipment_id}
            value={item.expected_departure_at}
          />
          <WorkQueueItemActions
            item={item}
            isStarting={isStarting}
            onStartWorking={() => markWorking(item.shipment_id)}
          />
          <button
            type="button"
            className="inline-flex w-fit items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
            onClick={() => setExpanded((open) => !open)}
            aria-expanded={expanded}
          >
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')} />
            {expanded ? 'إخفاء التفاصيل' : 'المزيد من التفاصيل'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 px-3 pb-3 pt-2 lg:px-3.5">
          <div className="grid grid-cols-1 gap-3 rounded-lg bg-slate-50/80 p-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="اسم المستلم" value={item.delivery.recipient_name} />
            {portName && <DetailItem label="منفذ الدخول" value={portName} />}
            <DetailItem
              label="دخول النقل"
              value={
                item.readiness.entered_transport_at ? (
                  <>
                    {formatTransportDateTime(item.readiness.entered_transport_at)}
                    {item.readiness.waiting_hours != null && (
                      <span className="block text-xs text-slate-400">
                        منذ {item.readiness.waiting_hours.toLocaleString('ar-SA')} ساعة
                      </span>
                    )}
                  </>
                ) : null
              }
            />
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
                    item.cargo.packages_count != null ? formatQty(item.cargo.packages_count) : null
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
                  label="بداية الأرضيات"
                  value={
                    item.readiness.storage_start_date
                      ? formatTransportDate(item.readiness.storage_start_date)
                      : null
                  }
                />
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
                <p className="mb-1.5 text-[11px] text-slate-400">الحاويات</p>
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
                          <td className="py-1.5">
                            <LtrValue>{container.container_number || '—'}</LtrValue>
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
        </div>
      )}
    </article>
  )
}
