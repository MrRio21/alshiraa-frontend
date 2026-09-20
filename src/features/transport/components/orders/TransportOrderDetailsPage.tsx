import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import { SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentMode } from '@/features/shipments/types/shipment.type'
import { useTransportOrder, useTransportOrderBillingReadiness, useTransportOrderContainerProgress } from '../../hooks/useTransportOrders'
import { TransportOrderDetailsHeader } from './TransportOrderDetailsHeader'
import { HandShipmentToAccountsButton } from '@/features/shipments/components/workflow/HandShipmentToAccountsButton'
import { TransportOrderSummaryCard } from './TransportOrderSummaryCard'
import {
  TransportOrderBillingReadinessCard,
  type TransportOrderBillingAction,
} from './TransportOrderBillingReadinessCard'
import { TransportOrderCostBillingCards } from './TransportOrderCostBillingCards'
import { TransportOrderContainersTab } from './TransportOrderContainersTab'
import { TransportOrderTripsSection } from '../trips/TransportOrderTripsSection'
import { TRANSPORT_ORDER_CONTAINER_PERMISSIONS, TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { formatTransportCityName } from '../../utils/transportOrder.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { ContainerProgressSummaryBar } from '../container-workspace/ContainerProgressSummaryBar'
import { formatWorkQueueDestinationView } from '../../utils/workQueueProgress.helpers'
import { formatWorkQueueShipmentType } from '../work-queue/workQueuePresentation'
import { t } from '@/i18n/t'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'trips', label: 'الرحلات' },
  { id: 'containers', label: 'الحاويات' },
  { id: 'costs', label: 'التكاليف' },
] as const

type TabId = (typeof TABS)[number]['id']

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

function tabCountLabel(label: string, count?: number | null) {
  if (count == null) return t(label)
  return `${t(label)} (${count})`
}

export function TransportOrderDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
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
  const canViewProgress = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.progressShow)
  const { data: containerProgress } = useTransportOrderContainerProgress(
    orderId,
    canViewProgress && orderId > 0
  )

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
  const destinationView = formatWorkQueueDestinationView(order.delivery_city, order.containers)
  const routeValue = destinationView.mixed ? destinationView.label : formatRoute(order)
  const clientName = order.client?.name_ar ?? order.client?.name ?? '—'
  const workspaceHref = seaContainer ? transportContainerWorkspacePath(order.id) : null

  const containerLabel: ReactNode =
    seaContainer && containerProgress?.summary ? (
      <span className="text-[13px] font-semibold">
        {containerProgress.summary.total_containers || containerCount} {t('حاوية')}
      </span>
    ) : (
      String(containerCount)
    )

  function handleBillingAction(action: TransportOrderBillingAction) {
    if (action === 'workspace') {
      if (workspaceHref) navigate(workspaceHref)
      else setTab('containers')
      return
    }
    setTab(action)
  }

  return (
    <div className="space-y-4 animate-slide-up">
      <TransportOrderDetailsHeader
        order={order}
        transactionNumber={transactionNumber ?? null}
        clientName={clientName}
        routeLabel={destinationView.mixed ? t('الوجهة') : t('المسار الافتراضي')}
        routeValue={routeValue}
        cargoType={formatCargoType(order, shipment)}
        tripsCount={order.trips_count != null ? String(order.trips_count) : '—'}
        containerLabel={containerLabel}
        seaContainer={seaContainer}
        billingReady={billingReady}
        canShowShipment={canShowShipment}
        shipmentStage={shipment?.current_stage ?? order.shipment?.current_stage}
      />

      {seaContainer && containerProgress?.summary ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
          <ContainerProgressSummaryBar
            total={containerProgress.summary.total_containers || containerCount}
            summary={containerProgress.summary}
          />
        </div>
      ) : null}

      <TransportOrderBillingReadinessCard
        orderId={order.id}
        enabled
        workspaceHref={workspaceHref}
        onOpenAction={handleBillingAction}
        handoffAction={
          <HandShipmentToAccountsButton
            shipmentId={order.shipment_id}
            currentStage={shipment?.current_stage ?? order.shipment?.current_stage}
            orderStatus={order.status}
          />
        }
      />

      <div className="sticky top-14 z-10 -mx-1 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] backdrop-blur-sm">
        <div className="flex min-w-max gap-1">
          {TABS.map((tabItem) => {
            const count =
              tabItem.id === 'trips'
                ? order.trips_count
                : tabItem.id === 'containers'
                  ? containerCount
                  : null
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setTab(tabItem.id)}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                  tab === tabItem.id
                    ? 'bg-[#1a3460] text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {tabCountLabel(tabItem.label, count)}
              </button>
            )
          })}
        </div>
      </div>

      {tab === 'overview' && <TransportOrderSummaryCard order={order} />}

      {tab === 'trips' && <TransportOrderTripsSection order={order} shipment={shipment} />}

      {tab === 'containers' && (
        <Can
          permission="transport-order-containers.index"
          fallback={
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-500">
              {t('ليست لديك صلاحية عرض حاويات الأمر.')}
            </div>
          }
        >
          <TransportOrderContainersTab
            orderId={order.id}
            shipmentId={order.shipment_id}
            enabled
            showWorkspaceLink={false}
            currencyCode={order.currency_code}
          />
        </Can>
      )}

      {tab === 'costs' && (
        <Can
          permission={TRANSPORT_ORDER_PERMISSIONS.costSummary}
          fallback={
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-500">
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
