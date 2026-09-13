import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  CARGO_FORM_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
} from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm, Shipment, ShipmentMode } from '@/features/shipments/types/shipment.type'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import { formatTransportCityName, formatTransportMoney } from '../../utils/transportOrder.helpers'
import { TransportOrderCustomerPriceBlock } from '../orders/EditTransportOrderCustomerPriceDialog'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface TransportTripPlanningContextProps {
  order: TransportOrder
  shipment?: Shipment | null
}

function modeLabel(mode?: string | null): string | null {
  if (!mode) return null
  return t(SHIPMENT_MODE_LABELS[mode as ShipmentMode]) ?? mode
}

function cargoFormLabel(form?: string | null, category?: string | null): string | null {
  if (form) return t(CARGO_FORM_LABELS[form as CargoForm]) ?? form
  if (category && category in CARGO_CATEGORY_LABELS) {
    return t(CARGO_CATEGORY_LABELS[category as CargoCategory])
  }
  return category || null
}

function Ltr({ children }: { children: ReactNode }) {
  return (
    <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
      {children}
    </span>
  )
}

function Identity({
  label,
  children,
  emphasize = false,
}: {
  label: string
  children: ReactNode
  emphasize?: boolean
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium leading-none text-navy-700">{label}</p>
      <div
        className={`mt-1 break-all font-bold leading-tight text-slate-900 sm:truncate ${
          emphasize ? 'font-mono text-xl tracking-wide' : 'font-mono text-base'
        }`}
      >
        {children}
      </div>
    </div>
  )
}

function Meta({ label, value }: { label: string; value: string | null }) {
  if (!value) return null
  return (
    <span className="inline-flex min-w-0 max-w-full flex-wrap items-baseline gap-1 text-sm text-slate-600">
      <span>{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </span>
  )
}

export function TransportTripPlanningContext({
  order,
  shipment,
}: TransportTripPlanningContextProps) {
  const transactionNumber =
    shipment?.transaction_number ||
    order.shipment?.transaction_number ||
    order.shipment?.shipment_number
  const cargoForm = shipment?.cargo_form ?? order.shipment?.cargo_form
  const shipmentMode = shipment?.shipment_mode ?? order.shipment?.shipment_mode
  const deliveryCity = formatTransportCityName(order.delivery?.city ?? order.delivery_city)
  const blNumber = shipment?.bl_number?.trim() || order.shipment?.bl_number?.trim() || ''
  const bayanNumber = shipment?.bayan_number?.trim() || ''
  const isContainer = cargoForm === 'container'
  const containerCount =
    shipment?.containers_count ??
    order.containers?.length ??
    (Array.isArray(shipment?.containers) ? shipment.containers.length : null)
  const quantity =
    order.quantity != null && order.quantity !== '' ? formatQty(order.quantity) : null
  const weight =
    order.weight_kg != null && order.weight_kg !== ''
      ? `${formatQty(order.weight_kg)} كجم`
      : shipment?.gross_weight != null && shipment.gross_weight !== ''
        ? `${formatQty(shipment.gross_weight)} كجم`
        : null
  const cargoVolume = !isContainer
    ? [quantity ? `${quantity} كمية` : null, weight].filter(Boolean).join(' · ')
    : null

  return (
    <section
      className="rounded-xl border border-navy-700/20 bg-[#1B4F9C]/[0.06] px-4 py-3"
      aria-label={t('ملخص الشحنة وأمر النقل')}
    >
      <div className="flex flex-wrap items-end gap-x-7 gap-y-2.5">
        <Identity label={t('رقم المعاملة')} emphasize>
          <Ltr>
            {transactionNumber || (order.shipment_id ? `#${order.shipment_id}` : '—')}
          </Ltr>
        </Identity>
        <Identity label={t('رقم أمر النقل')} emphasize>
          <Link
            to={`/transport/orders/${order.id}`}
            className="text-navy-800 hover:underline"
          >
            <Ltr>{order.order_number}</Ltr>
          </Link>
        </Identity>
        {blNumber ? (
          <Identity label={t('البوليصة')}>
            <Ltr>{blNumber}</Ltr>
          </Identity>
        ) : null}
        {bayanNumber ? (
          <Identity label={t('البيان')}>
            <Ltr>{bayanNumber}</Ltr>
          </Identity>
        ) : null}
        {isContainer ? (
          <Identity label={t('عدد الحاويات')}>
            {(containerCount ?? 0).toLocaleString(getDateLocale())}
          </Identity>
        ) : cargoVolume ? (
          <Identity label={t('الوزن / الكمية')}>{cargoVolume}</Identity>
        ) : null}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-navy-700/10 pt-2">
        <Meta label={t('العميل')} value={order.client?.name_ar ?? order.client?.name ?? null} />
        <Meta label={t('الوسيلة')} value={modeLabel(shipmentMode)} />
        <Meta label={t('شكل البضاعة')} value={cargoFormLabel(cargoForm, order.cargo_category)} />
        <Meta label={t('مدينة التسليم')} value={deliveryCity} />
        <span className="inline-flex min-w-0 flex-wrap items-baseline gap-1.5 text-sm text-slate-600">
          <span>{t('سعر العميل')}</span>
          <TransportOrderCustomerPriceBlock order={order} />
        </span>
        {order.contract_minimum_price != null && order.contract_minimum_price !== '' ? (
          <Meta
            label={t('الحد الأدنى للعقد')}
            value={formatTransportMoney(order.contract_minimum_price, order.currency_code)}
          />
        ) : null}
      </div>
    </section>
  )
}
