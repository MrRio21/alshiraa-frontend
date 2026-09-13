import type { ReactNode } from 'react'
import { ExternalLink, MapPin } from 'lucide-react'
import {
  formatPlanningLocationName,
  formatTransportCityName,
  formatTransportDateTime,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import {
  getTransportExecutionTypeLabel,
  getTransportLocationTypeLabel,
  getTransportOrderSourceLabel,
  getTransportOrderStatusLabel,
} from '../../constants/transportOrder.constants'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import { CARGO_FORM_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm, Shipment } from '@/features/shipments/types/shipment.type'
import { TransportOrderCustomerPriceAction } from './EditTransportOrderCustomerPriceDialog'
import type { TransportOrder, TransportOrderPlanningPoint } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-h-[32px] items-baseline justify-between gap-3 border-b border-slate-100/90 py-1.5 text-sm last:border-0">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="min-w-0 break-words text-end font-medium text-slate-800">{value}</span>
    </div>
  )
}

function SectionCard({
  title,
  children,
  action,
  className = '',
}: {
  title: string
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <section
      className={`rounded-xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-slate-800">{title}</h2>
        {action}
      </div>
      <div className="space-y-0">{children}</div>
    </section>
  )
}

function cityFromPoint(
  point: TransportOrderPlanningPoint | null | undefined,
  fallbackCity: TransportOrder['pickup_city']
) {
  return formatTransportCityName(point?.city ?? fallbackCity) ?? '—'
}

function locationFromPoint(point: TransportOrderPlanningPoint | null | undefined) {
  const location = point?.location
  if (!location) return null
  const name = formatPlanningLocationName(location)
  const type = getTransportLocationTypeLabel(location.location_type, location.location_type_label)
  return type && type !== '—' && name ? `${name} — ${type}` : name
}

function MapsLink({ url }: { url?: string | null }) {
  const href = url?.trim()
  if (!href) return <span>—</span>
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-navy-700 hover:underline"
    >
      <MapPin className="h-3.5 w-3.5" />
      
      {t('فتح الخريطة')}
      <ExternalLink className="h-3 w-3 opacity-60" />
    </a>
  )
}

function cargoFormLabel(order: TransportOrder, shipment?: Shipment | null): string {
  const category = order.cargo_category as CargoCategory | undefined
  if (category && category in CARGO_CATEGORY_LABELS) {
    return t(CARGO_CATEGORY_LABELS[category])
  }
  const form = (shipment?.cargo_form ?? order.shipment?.cargo_form) as CargoForm | undefined
  if (form && form in CARGO_FORM_LABELS) return t(CARGO_FORM_LABELS[form])
  return order.shipment?.cargo_form || order.cargo_category || '—'
}

interface TransportOrderSummaryCardProps {
  order: TransportOrder
  shipment?: Shipment | null
}

export function TransportOrderSummaryCard({ order, shipment }: TransportOrderSummaryCardProps) {
  const pickup = order.pickup
  const delivery = order.delivery
  const pickupUrl = pickup?.location_url ?? order.pickup_location_url
  const deliveryUrl = delivery?.location_url ?? order.location_url
  const receiverName = delivery?.receiver_name ?? order.receiver_name
  const receiverPhone = delivery?.receiver_phone ?? order.receiver_phone
  const containers = order.containers ?? []
  const transactionNumber =
    shipment?.transaction_number ||
    order.shipment?.transaction_number ||
    order.shipment?.shipment_number ||
    (order.shipment_id ? `#${order.shipment_id}` : null)
  const blNumber = shipment?.bl_number?.trim() || order.shipment?.bl_number?.trim() || ''
  const bayanNumber = shipment?.bayan_number?.trim() || ''
  const executionLabel =
    order.execution_type_label ??
    (order.execution_type ? getTransportExecutionTypeLabel(order.execution_type) : '—')
  const statusLabel =
    order.status_label ?? getTransportOrderStatusLabel(order.status)

  return (
    <div className="space-y-4">
      {/*
        Desktop (RTL 2-col): [Shipment | Order] then [Pickup | Commercial]
        Mobile stack order matches acceptance: Shipment → Order → Pickup → Commercial
      */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SectionCard title={t('ملخص الشحنة')}>
          <DetailRow
            label={t('رقم المعاملة')}
            value={
              <span dir="ltr" className="font-mono">
                {transactionNumber ?? '—'}
              </span>
            }
          />
          <DetailRow label={t('العميل')} value={order.client?.name_ar ?? order.client?.name ?? '—'} />
          <DetailRow
            label={t('العميل الفرعي')}
            value={order.sub_client?.name_ar ?? order.sub_client?.name ?? '—'}
          />
          <DetailRow
            label={t('البوليصة')}
            value={
              blNumber ? (
                <span dir="ltr" className="font-mono">
                  {blNumber}
                </span>
              ) : (
                '—'
              )
            }
          />
          <DetailRow
            label={t('البيان')}
            value={
              bayanNumber ? (
                <span dir="ltr" className="font-mono">
                  {bayanNumber}
                </span>
              ) : (
                '—'
              )
            }
          />
          <DetailRow label={t('شكل البضاعة')} value={cargoFormLabel(order, shipment)} />
        </SectionCard>

        <SectionCard title={t('معلومات الأمر')}>
          <DetailRow
            label={t('رقم الأمر')}
            value={
              <span dir="ltr" className="font-mono">
                {order.order_number}
              </span>
            }
          />
          <DetailRow label={t('الحالة')} value={statusLabel} />
          <DetailRow
            label={t('مصدر الإنشاء')}
            value={getTransportOrderSourceLabel(order.creation_source)}
          />
          <DetailRow label={t('تاريخ الإنشاء')} value={formatTransportDateTime(order.created_at)} />
          <DetailRow label={t('آخر تحديث')} value={formatTransportDateTime(order.updated_at)} />
          <DetailRow label={t('نوع التنفيذ')} value={executionLabel} />
          {order.cancellation_reason ? (
            <DetailRow label={t('سبب الإلغاء')} value={order.cancellation_reason} />
          ) : null}
        </SectionCard>

        <SectionCard title={t('الاستلام والتسليم')}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-navy-700">{t('الاستلام')}</p>
              <DetailRow label={t('المدينة')} value={cityFromPoint(pickup, order.pickup_city)} />
              <DetailRow label={t('الموقع')} value={locationFromPoint(pickup) ?? '—'} />
              <DetailRow label={t('الخريطة')} value={<MapsLink url={pickupUrl} />} />
            </div>
            <div className="border-t border-slate-100 pt-3 sm:border-r sm:border-t-0 sm:pe-4 sm:pt-0">
              <p className="mb-1.5 text-xs font-semibold text-navy-700">{t('التسليم')}</p>
              <DetailRow label={t('المدينة')} value={cityFromPoint(delivery, order.delivery_city)} />
              <DetailRow label={t('الموقع')} value={locationFromPoint(delivery) ?? '—'} />
              <DetailRow label={t('الخريطة')} value={<MapsLink url={deliveryUrl} />} />
              <DetailRow label={t('اسم المستلم')} value={receiverName || '—'} />
              <DetailRow
                label={t('هاتف المستلم')}
                value={receiverPhone ? <span dir="ltr">{receiverPhone}</span> : '—'}
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard title={t('التجاري')}>
          <DetailRow
            label={t('سعر العميل')}
            value={
              <span className="inline-flex flex-wrap items-center justify-end gap-2">
                <span>{formatTransportMoney(order.customer_price, order.currency_code)}</span>
                <TransportOrderCustomerPriceAction order={order} compact />
              </span>
            }
          />
          <DetailRow
            label={t('حد العقد الأدنى')}
            value={
              order.contract_minimum_price != null && order.contract_minimum_price !== ''
                ? formatTransportMoney(order.contract_minimum_price, order.currency_code)
                : '—'
            }
          />
          <DetailRow label={t('نوع التنفيذ')} value={executionLabel} />
        </SectionCard>
      </div>

      <SectionCard title={t('الحاويات في الأمر')}>
        {containers.length === 0 ? (
          <p className="py-2 text-sm text-slate-500">{t('لا توجد حاويات مربوطة بهذا الأمر')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400">
                  <th className="pb-2 text-start font-medium">{t('رقم الحاوية')}</th>
                </tr>
              </thead>
              <tbody>
                {containers.map((container) => (
                  <tr key={container.id} className="border-t border-slate-100">
                    <td className="py-2 font-mono text-slate-800" dir="ltr">
                      {container.container_number || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  )
}
