import type { ReactNode } from 'react'
import { ClipboardList, Container, Package } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CargoForm, OperationType, ShipmentMode } from '@/features/shipments/types/shipment.type'
import {
  CARGO_FORM_LABELS,
  OPERATION_TYPE_LABELS,
  SHIPMENT_MODE_LABELS,
} from '@/features/shipments/utils/shipmentLabels'
import { formatTransportDate, formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { containerPickupLabel, nameOf } from '../../utils/orderShipmentSummary.helpers'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import { t } from '@/i18n/t'

/** Card shell shared by the create / edit transport order pages. */
export function OrderCard({
  icon,
  title,
  description,
  action,
  children,
}: {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
            {icon}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
          </div>
        </div>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  )
}

export function OrderSegmented({
  name,
  options,
  value,
  onChange,
  disabled,
  tone,
}: {
  name: string
  options: Array<{ value: string; label: string }>
  value: string | undefined
  onChange: (value: string) => void
  disabled?: boolean
  tone?: (value: string) => 'default' | 'warning' | 'danger'
}) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex w-full max-w-md rounded-xl bg-slate-100 p-1">
      {options.map((option) => {
        const active = value === option.value
        const kind = tone?.(option.value) ?? 'default'
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-lg px-3 py-1.5 text-sm transition-colors',
              active
                ? cn(
                    'bg-white font-semibold shadow-sm',
                    kind === 'danger' ? 'text-red-700' : kind === 'warning' ? 'text-amber-700' : 'text-navy-800'
                  )
                : 'text-slate-500 hover:text-slate-700'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function DataRow({ label, ltr, children }: { label: string; ltr?: boolean; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-xs text-slate-500">{label}</dt>
      <dd className="min-w-0 text-end text-sm font-medium text-slate-800">
        {ltr ? (
          <span dir="ltr" className="break-all font-mono [unicode-bidi:isolate]">
            {children}
          </span>
        ) : (
          children
        )}
      </dd>
    </div>
  )
}

/** Everything registered on the shipment header, read-only. */
export function ShipmentDataCard({ item }: { item: TransportWorkQueueItem }) {
  const operationLabel = item.operation_type
    ? t(OPERATION_TYPE_LABELS[item.operation_type as OperationType] ?? String(item.operation_type))
    : '—'
  const modeLabel = [
    item.shipment_mode ? t(SHIPMENT_MODE_LABELS[item.shipment_mode as ShipmentMode] ?? String(item.shipment_mode)) : null,
    item.cargo_form ? t(CARGO_FORM_LABELS[item.cargo_form as CargoForm] ?? String(item.cargo_form)) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <OrderCard icon={<ClipboardList className="h-4 w-4" />} title={t('بيانات الشحنة')}>
      <dl className="space-y-2.5" data-testid="create-order-shipment-data">
        <DataRow label={t('العميل')}>{nameOf(item.client) ?? '—'}</DataRow>
        {item.sub_client ? <DataRow label={t('العميل الفرعي')}>{nameOf(item.sub_client) ?? '—'}</DataRow> : null}
        <DataRow label="REF NO." ltr>{item.client_reference_number || '—'}</DataRow>
        <DataRow label={t('نوع العملية')}>{operationLabel}</DataRow>
        <DataRow label={t('النوع')}>{modeLabel || '—'}</DataRow>
        <DataRow label="B/L" ltr>{item.bl_number || '—'}</DataRow>
        <DataRow label={t('رقم البيان')} ltr>{item.bayan_number || '—'}</DataRow>
        {item.bayan_date_hijri ? <DataRow label={t('تاريخ البيان')}>{item.bayan_date_hijri}</DataRow> : null}
        <DataRow label={t('الميناء')}>{nameOf(item.port_of_entry) ?? '—'}</DataRow>
        {item.terminal ? <DataRow label={t('المحطة')}>{nameOf(item.terminal) ?? '—'}</DataRow> : null}
        <DataRow label={t('الخط الملاحي')}>{nameOf(item.shipping_line) ?? '—'}</DataRow>
        {item.cargo.discharged_at ? (
          <DataRow label={t('تاريخ التفريغ')}>{formatTransportDateTime(item.cargo.discharged_at)}</DataRow>
        ) : null}
      </dl>
      {item.notes?.trim() ? (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{item.notes}</p>
      ) : null}
    </OrderCard>
  )
}

export function ShipmentCargoCard({ item }: { item: TransportWorkQueueItem }) {
  return (
    <OrderCard icon={<Package className="h-4 w-4" />} title={t('البضاعة')}>
      <dl className="space-y-2.5">
        <DataRow label={t('الوصف')}>{item.cargo.cargo_description?.trim() || '—'}</DataRow>
        <DataRow label={t('عدد الطرود')}>{item.cargo.packages_count ?? '—'}</DataRow>
        <DataRow label={t('الوزن القائم')}>{item.cargo.gross_weight ?? '—'}</DataRow>
        <DataRow label={t('الوزن الصافي')}>{item.cargo.net_weight ?? '—'}</DataRow>
        <DataRow label={t('الحجم (CBM)')}>{item.cargo.volume_cbm ?? '—'}</DataRow>
      </dl>
    </OrderCard>
  )
}

/** The shipment's containers with their intake data and any own pickup / delivery. */
export function ShipmentContainersCard({ item }: { item: TransportWorkQueueItem }) {
  const containers = item.cargo.containers ?? []
  if (containers.length === 0) return null

  return (
    <OrderCard icon={<Container className="h-4 w-4" />} title={`${t('الحاويات')} (${containers.length})`}>
      <div className="-mx-4 -my-4 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm" data-testid="create-order-containers">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] text-slate-500">
              <th className="px-4 py-2 text-start font-medium">{t('رقم الحاوية')}</th>
              <th className="px-3 py-2 text-start font-medium">{t('الحجم / النوع')}</th>
              <th className="px-3 py-2 text-start font-medium">{t('الختم')}</th>
              <th className="px-3 py-2 text-start font-medium">{t('الوزن')}</th>
              <th className="px-3 py-2 text-start font-medium">{t('آخر يوم مجاني')}</th>
              <th className="px-3 py-2 text-start font-medium">{t('موعد الرجوع')}</th>
              <th className="px-3 py-2 text-start font-medium">{t('موعد فسح')}</th>
              <th className="px-4 py-2 text-start font-medium">{t('استلام / تسليم خاص')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {containers.map((container) => (
              <tr key={container.id} className="align-top">
                <td className="px-4 py-2">
                  <span dir="ltr" className="font-mono font-semibold text-navy-900 [unicode-bidi:isolate]">
                    {container.container_number || `#${container.id}`}
                  </span>
                </td>
                <td className="px-3 py-2 text-slate-700">
                  {[container.container_size, container.container_type].filter(Boolean).join(' / ') || '—'}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-slate-700">{container.seal_number || '—'}</td>
                <td className="px-3 py-2 text-slate-700">{container.gross_weight ?? '—'}</td>
                <td className="px-3 py-2 text-slate-700">
                  {container.last_free_day ? formatTransportDate(container.last_free_day) : '—'}
                  {container.free_days != null ? (
                    <span className="block text-[11px] text-slate-400">
                      {container.free_days} {t('يوم مجاني')}
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-2 text-slate-700">
                  {container.return_due_at ? formatTransportDate(container.return_due_at) : '—'}
                </td>
                <td className="px-3 py-2 text-slate-700">
                  {container.fasah_appointment_at ? formatTransportDateTime(container.fasah_appointment_at) : '—'}
                </td>
                <td className="px-4 py-2 text-xs text-slate-700" data-testid={`create-order-container-places-${container.id}`}>
                  {container.uses_shipment_pickup === false ? (
                    <span className="block">
                      {t('استلام:')} {containerPickupLabel(container)}
                    </span>
                  ) : null}
                  {container.uses_shipment_delivery === false ? (
                    <span className="block">
                      {t('تسليم:')} {nameOf(container.delivery_city) ?? '—'}
                      {container.recipient_name?.trim() ? ` · ${container.recipient_name}` : ''}
                    </span>
                  ) : null}
                  {container.uses_shipment_pickup !== false && container.uses_shipment_delivery !== false ? (
                    <span className="text-slate-400">{t('مثل الشحنة')}</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </OrderCard>
  )
}
