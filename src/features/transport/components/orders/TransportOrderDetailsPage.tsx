import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/transport/hooks/useShipments'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import { SHIPMENT_MODE_LABELS } from '@/features/transport/utils/shipmentLabels'
import type { ShipmentMode } from '@/features/transport/types/shipment.type'
import { HandShipmentToAccountsButton } from '@/features/transport/components/workflow/HandShipmentToAccountsButton'
import { t } from '@/i18n/t'
import {
  useTransportOrder,
  useTransportOrderBillingReadiness,
  useTransportOrderContainerProgress,
} from '../../hooks/useTransportOrders'
import {
  getTransportExecutionTypeLabel,
  getTransportOrderPriorityLabel,
  TRANSPORT_ORDER_CONTAINER_PERMISSIONS,
  TRANSPORT_ORDER_PERMISSIONS,
} from '../../constants/transportOrder.constants'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { formatTransportCityName, formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { formatWorkQueueDestinationView } from '../../utils/workQueueProgress.helpers'
import { formatWorkQueueShipmentType } from '../work-queue/workQueuePresentation'
import { TransportOrderTripsSection } from '../trips/TransportOrderTripsSection'
import { TransportOrderDetailsHeader, type OrderHeaderStat } from './TransportOrderDetailsHeader'
import { OrderNextStepPanel } from './OrderNextStepPanel'
import { TransportOrderSummaryCard } from './TransportOrderSummaryCard'
import {
  TransportOrderBillingReadinessCard,
  type TransportOrderBillingAction,
} from './TransportOrderBillingReadinessCard'
import { TransportOrderCostBillingCards } from './TransportOrderCostBillingCards'
import { TransportOrderFinanceExpensesPanel } from './TransportOrderFinanceExpensesPanel'
import { useCanSeePrices } from '@/hooks/useCanSeePrices'
import { TransportOrderContainersTab } from './TransportOrderContainersTab'

/** Three tabs: the operational list, the order's data, and money. */
type TabId = 'work' | 'details' | 'costs'

function formatRoute(order: {
  pickup?: { city?: { name_ar?: string | null; name_en?: string | null } | null } | null
  delivery?: { city?: { name_ar?: string | null; name_en?: string | null } | null } | null
  pickup_city?: { name_ar?: string | null; name_en?: string | null } | null
  delivery_city?: { name_ar?: string | null; name_en?: string | null } | null
}): string | null {
  const pickup = formatTransportCityName(order.pickup?.city ?? order.pickup_city)
  const delivery = formatTransportCityName(order.delivery?.city ?? order.delivery_city)
  if (!pickup && !delivery) return null
  return `${pickup || '—'} ← ${delivery || '—'}`
}

function formatCargoType(
  order: {
    cargo_category?: string | null
    shipment?: { shipment_mode?: string | null; cargo_form?: string | null } | null
  },
  shipment?: { shipment_mode?: string | null; cargo_form?: string | null } | null
): string | null {
  const mode = shipment?.shipment_mode ?? order.shipment?.shipment_mode
  const cargoForm = shipment?.cargo_form ?? order.shipment?.cargo_form
  const category = order.cargo_category as CargoCategory | undefined

  if (category && category in CARGO_CATEGORY_LABELS) {
    const modeLabel = mode ? (t(SHIPMENT_MODE_LABELS[mode as ShipmentMode]) ?? mode) : null
    const catLabel = t(CARGO_CATEGORY_LABELS[category])
    return modeLabel ? `${modeLabel} · ${catLabel}` : catLabel
  }

  const line = formatWorkQueueShipmentType(mode, cargoForm)
  return line && line !== '—' ? line : null
}

export function TransportOrderDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const orderId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('work')
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canSeePrices = useCanSeePrices()
  const { data: order, isLoading, isError } = useTransportOrder(orderId)
  const canShowLegacyShipment = hasPermission('shipments.show')
  const { data: shipment } = useShipment(canShowLegacyShipment ? order?.shipment_id ?? undefined : undefined)
  const canViewBilling = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const { data: billing } = useTransportOrderBillingReadiness(orderId, canViewBilling && orderId > 0)
  const canViewProgress = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.progressShow)
  const { data: containerProgress } = useTransportOrderContainerProgress(orderId, canViewProgress && orderId > 0)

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
    shipment?.transaction_number || order.shipment?.transaction_number || order.shipment?.shipment_number
  const seaContainer = isSeaContainerCargo(shipment, order)
  const containerCount = containerProgress?.summary?.total_containers || order.containers?.length || 0
  const destinationView = formatWorkQueueDestinationView(order.delivery_city, order.containers)
  const route = destinationView.mixed ? destinationView.label : formatRoute(order)
  const workspaceHref = seaContainer ? transportContainerWorkspacePath(order.id) : null
  const shipmentStage = shipment?.current_stage ?? order.shipment?.current_stage

  const workTabLabel = seaContainer
    ? `${t('الحاويات')}${containerCount ? ` (${containerCount})` : ''}`
    : `${t('الرحلات')}${order.trips_count != null ? ` (${order.trips_count})` : ''}`
  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'work', label: workTabLabel },
    { id: 'details', label: t('بيانات الأمر') },
    { id: 'costs', label: t('التكاليف والفوترة') },
  ]

  const priority = order.priority ?? 0
  const stats: OrderHeaderStat[] = [
    { label: t('العميل'), value: order.client?.name_ar ?? order.client?.name ?? '—' },
    { label: destinationView.mixed ? t('الوجهة') : t('المسار'), value: route ?? '—' },
    { label: t('نوع البضاعة'), value: formatCargoType(order, shipment) ?? '—' },
    seaContainer
      ? { label: t('الحاويات'), value: containerCount ? `${containerCount} ${t('حاوية')}` : '—' }
      : { label: t('الرحلات'), value: String(order.trips_count ?? 0) },
    {
      label: t('التنفيذ والأولوية'),
      value: `${order.execution_type ? getTransportExecutionTypeLabel(order.execution_type) : '—'} · ${getTransportOrderPriorityLabel(priority)}`,
      emphasis: priority >= 2 ? 'danger' : priority === 1 ? 'warning' : undefined,
    },
    {
      label: t('الاستلام المطلوب'),
      value: order.required_pickup_at ? formatTransportDateTime(order.required_pickup_at) : '—',
    },
  ]

  function handleBillingAction(action: TransportOrderBillingAction) {
    if (action === 'workspace') {
      if (workspaceHref) navigate(workspaceHref)
      else setTab('work')
      return
    }
    setTab(action === 'costs' ? 'costs' : 'work')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 animate-slide-up">
      <TransportOrderDetailsHeader
        order={order}
        transactionNumber={transactionNumber ?? null}
        stats={stats}
        seaContainer={seaContainer}
        billingReady={billing?.ready === true}
        canShowShipment={hasPermission('transport-work-queue.show')}
        shipmentStage={shipmentStage}
      />

      <OrderNextStepPanel order={order} seaContainer={seaContainer} containerSummary={containerProgress?.summary ?? null} />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
        <nav className="flex gap-1 overflow-x-auto" role="tablist" aria-label={t('أقسام أمر النقل')}>
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'flex-1 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors sm:flex-none',
                tab === item.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'work' ? (
        seaContainer ? (
          <div className="space-y-6">
            <Can
              permission="transport-order-containers.index"
              fallback={<Notice>{t('ليست لديك صلاحية عرض حاويات الأمر.')}</Notice>}
            >
              <TransportOrderContainersTab
                orderId={order.id}
                shipmentId={order.shipment_id}
                enabled
                showWorkspaceLink={false}
                currencyCode={order.currency_code}
              />
            </Can>
            {order.trips_count ? (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold text-slate-700">{t('رحلات الحاويات')}</h2>
                <TransportOrderTripsSection order={order} shipment={shipment} />
              </section>
            ) : null}
          </div>
        ) : (
          <TransportOrderTripsSection order={order} shipment={shipment} />
        )
      ) : null}

      {tab === 'details' ? <TransportOrderSummaryCard order={order} /> : null}

      {tab === 'costs' ? (
        <div className="space-y-4">
          <TransportOrderBillingReadinessCard
            orderId={order.id}
            enabled
            workspaceHref={workspaceHref}
            onOpenAction={handleBillingAction}
            handoffAction={
              <HandShipmentToAccountsButton
                shipmentId={order.shipment_id}
                currentStage={shipmentStage}
                orderStatus={order.status}
              />
            }
          />
          <Can
            permission={TRANSPORT_ORDER_PERMISSIONS.costSummary}
            fallback={<Notice>{t('ليست لديك صلاحية عرض ملخص التكلفة.')}</Notice>}
          >
            <TransportOrderCostBillingCards orderId={order.id} enabled currencyCode={order.currency_code} />
          </Can>
          {/* Trip expenses are amounts too: shown only with prices.view. */}
          {canSeePrices ? (
            <TransportOrderFinanceExpensesPanel orderId={order.id} currencyCode={order.currency_code} />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-500">{children}</div>
}
