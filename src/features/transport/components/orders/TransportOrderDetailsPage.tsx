import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Box, Loader2, MapPin, Package, Route, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import { SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentMode } from '@/features/shipments/types/shipment.type'
import { useTransportOrder, useTransportOrderBillingReadiness } from '../../hooks/useTransportOrders'
import { TransportOrderSummaryCard } from './TransportOrderSummaryCard'
import { TransportOrderBillingReadinessCard } from './TransportOrderBillingReadinessCard'
import { TransportOrderCostBillingCards } from './TransportOrderCostBillingCards'
import { TransportOrderContainersTab } from './TransportOrderContainersTab'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { TransportOrderTripsSection } from '../trips/TransportOrderTripsSection'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import {
  formatTransportCityName,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import { formatWorkQueueShipmentType } from '../work-queue/workQueuePresentation'
import { OrderPodDownloadButton } from '../pod/OrderPodDownloadButton'
import { TransportOrderCustomerPriceAction } from './EditTransportOrderCustomerPriceDialog'
import { t } from '@/i18n/t'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'trips', label: 'الرحلات' },
  { id: 'containers', label: 'الحاويات' },
  { id: 'costs', label: 'التكاليف' },
] as const

type TabId = (typeof TABS)[number]['id']

function Ltr({ children }: { children: ReactNode }) {
  return (
    <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
      {children}
    </span>
  )
}

function formatRoute(order: {
  pickup?: { city?: { name_ar?: string | null; name_en?: string | null } | null } | null
  delivery?: { city?: { name_ar?: string | null; name_en?: string | null } | null } | null
  pickup_city?: { name_ar?: string | null; name_en?: string | null } | null
  delivery_city?: { name_ar?: string | null; name_en?: string | null } | null
}): string {
  const pickup = formatTransportCityName(order.pickup?.city ?? order.pickup_city)
  const delivery = formatTransportCityName(order.delivery?.city ?? order.delivery_city)
  if (!pickup && !delivery) return '—'
  return `${pickup || '—'} ← ${delivery || '—'}`
}

function formatCargoType(
  order: {
    cargo_category?: string | null
    shipment?: { shipment_mode?: string | null; cargo_form?: string | null } | null
  },
  shipment?: { shipment_mode?: string | null; cargo_form?: string | null } | null
): string {
  const mode = shipment?.shipment_mode ?? order.shipment?.shipment_mode
  const cargoForm = shipment?.cargo_form ?? order.shipment?.cargo_form
  const category = order.cargo_category as CargoCategory | undefined

  if (category && category in CARGO_CATEGORY_LABELS) {
    const modeLabel = mode ? (t(SHIPMENT_MODE_LABELS[mode as ShipmentMode]) ?? mode) : null
    const catLabel = t(CARGO_CATEGORY_LABELS[category])
    return modeLabel ? `${modeLabel} · ${catLabel}` : catLabel
  }

  const line = formatWorkQueueShipmentType(mode, cargoForm)
  return line && line !== '—' ? line : '—'
}

function KpiTile({
  label,
  value,
  icon,
  action,
}: {
  label: string
  value: ReactNode
  icon: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-[76px] items-center gap-3 rounded-xl border border-slate-200/70 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-navy-700">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-slate-500">{label}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <p className="break-words text-sm font-semibold text-slate-900">{value}</p>
          {action}
        </div>
      </div>
    </div>
  )
}

export function TransportOrderDetailsPage() {
  const { id } = useParams()
  const orderId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('overview')
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const { data: order, isLoading, isError } = useTransportOrder(orderId)
  const canShowShipment = hasPermission('shipments.show')
  const { data: shipment } = useShipment(
    canShowShipment ? order?.shipment_id ?? undefined : undefined
  )
  const canViewBilling = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const { data: billing } = useTransportOrderBillingReadiness(orderId, canViewBilling && orderId > 0)

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !order) {
    return <div className="p-8 text-center text-slate-500">{t('أمر النقل غير موجود')}</div>
  }

  const transactionNumber =
    shipment?.transaction_number ||
    order.shipment?.transaction_number ||
    order.shipment?.shipment_number
  const seaContainer = isSeaContainerCargo(shipment, order)
  const containerCount = order.containers?.length ?? 0
  const billingReady = billing?.ready === true

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <Link to="/transport" className="hover:text-navy-700">
              
              {t('النقل')}
            </Link>
            <span className="text-slate-300">›</span>
            <Link to="/transport/orders" className="hover:text-navy-700">
              
              {t('أوامر النقل')}
            </Link>
            <span className="text-slate-300">›</span>
            <Link to="/transport/orders" className="hover:text-navy-700">
              
              {t('سجل أوامر النقل')}
            </Link>
            <span className="text-slate-300">›</span>
            <span className="text-slate-600">{t('تفاصيل أمر النقل')}</span>
          </nav>

          <h1 className="text-lg font-bold text-slate-800">{t('تفاصيل أمر النقل')}</h1>
          <p className="mt-1 break-all font-mono text-xl font-bold tracking-wide text-slate-900">
            <Ltr>{order.order_number}</Ltr>
          </p>
          <p className="mt-1 text-sm text-slate-600">
            
            {t('رقم المعاملة:')}{' '}
            <span className="font-mono text-[15px] font-semibold text-slate-900">
              <Ltr>
                {transactionNumber ?? (order.shipment_id ? `#${order.shipment_id}` : '—')}
              </Ltr>
            </span>
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <TransportOrderStatusBadge status={order.status} label={order.status_label} />
            {billingReady ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200/80">
                
                {t('جاهز للفوترة')}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!seaContainer ? (
            <OrderPodDownloadButton orderId={order.id} size="sm" variant="outline" />
          ) : null}
          <Link to="/transport/work-queue">
            <Button variant="outline" size="sm">
              
              {t('العودة إلى قائمة العمل')}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        <KpiTile label={t('المسار')} value={formatRoute(order)} icon={<MapPin className="h-4 w-4" />} />
        <KpiTile
          label={t('نوع البضاعة')}
          value={formatCargoType(order, shipment)}
          icon={<Package className="h-4 w-4" />}
        />
        <KpiTile
          label={t('عدد الرحلات')}
          value={order.trips_count != null ? String(order.trips_count) : '—'}
          icon={<Route className="h-4 w-4" />}
        />
        <KpiTile
          label={t('عدد الحاويات')}
          value={String(containerCount)}
          icon={<Box className="h-4 w-4" />}
        />
        <KpiTile
          label={t('سعر العميل')}
          value={formatTransportMoney(order.customer_price, order.currency_code)}
          icon={<Wallet className="h-4 w-4" />}
          action={<TransportOrderCustomerPriceAction order={order} compact />}
        />
      </div>

      <TransportOrderBillingReadinessCard orderId={order.id} enabled />

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            onClick={() => setTab(tabItem.id)}
            className={`-mb-px border-b-2 px-3.5 py-2 text-sm font-medium transition-colors ${
              tab === tabItem.id
                ? 'border-navy-700 text-navy-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t(tabItem.label)}
          </button>
        ))}
      </div>

      {tab === 'overview' && <TransportOrderSummaryCard order={order} shipment={shipment} />}

      {tab === 'trips' && <TransportOrderTripsSection order={order} shipment={shipment} />}

      {tab === 'containers' && (
        <Can
          permission="transport-order-containers.index"
          fallback={
            <div className="rounded-xl border border-slate-200/70 bg-white p-5 text-sm text-slate-500">
              
              {t('ليست لديك صلاحية عرض حاويات الأمر.')}
            </div>
          }
        >
          <TransportOrderContainersTab
            orderId={order.id}
            shipmentId={order.shipment_id}
            enabled
            showWorkspaceLink={seaContainer}
          />
        </Can>
      )}

      {tab === 'costs' && (
        <Can
          permission={TRANSPORT_ORDER_PERMISSIONS.costSummary}
          fallback={
            <div className="rounded-xl border border-slate-200/70 bg-white p-5 text-sm text-slate-500">
              
              {t('ليست لديك صلاحية عرض ملخص التكلفة.')}
            </div>
          }
        >
          <TransportOrderCostBillingCards
            orderId={order.id}
            enabled
            currencyCode={order.currency_code}
          />
        </Can>
      )}
    </div>
  )
}
