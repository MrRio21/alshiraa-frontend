import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useShipment } from '../hooks/useShipments'
import { useFollowUp, useFollowUpDeliveryOrder } from '../hooks/useFollowUp'
import { FollowUpOperationalCard } from './follow-up/FollowUpOperationalCard'
import { FollowUpChargesCard } from './follow-up/FollowUpChargesCard'
import { FollowUpStorageCard } from './follow-up/FollowUpStorageCard'
import { FollowUpDeliveryCard } from './follow-up/FollowUpDeliveryCard'
import { FollowUpDocumentsCard } from './follow-up/FollowUpDocumentsCard'
import { FollowUpReadinessCard, type FollowUpWorkspaceTab } from './follow-up/FollowUpReadinessCard'
import { FollowUpTransportTab } from './follow-up/FollowUpTransportTab'
import { ShipmentActivityTimeline } from './activity/ShipmentActivityTimeline'
import { useTransportReadiness } from '../hooks/useClearanceWorkflow'
import { PaymentResponsibilityBadge } from './shared/PaymentResponsibilityBadge'
import { ColoredBadge } from './ColoredBadge'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage } from '@/lib/axios'
import {
  CARGO_FORM_LABELS,
  SHIPMENT_MODE_LABELS,
  STAGE_COLORS,
  STAGE_LABELS,
} from '../utils/shipmentLabels'
import { formatShipmentDateTime } from '../utils/shipmentTableConstants'
import { entityName, isHttpStatus } from '../utils/shipmentDetailPresentation'
import {
  FOLLOW_UP_DO_UPDATE_PERMISSION,
  FOLLOW_UP_UPDATE_PERMISSION,
  canEditFollowUpDeliveryOrder,
  canWriteFollowUpWorkspace,
  followUpReadOnlyReason,
  isFollowUpWorkspaceStage,
  latestFollowUpEta,
} from '../utils/followUpWorkspace'
import { isCurrentShipmentAssignee, isSeaContainer } from '../utils/shipmentWorkflow'

function parseTab(value: string | null): 'active' | 'transport' | 'completed' {
  if (value === 'transport' || value === 'completed') return value
  return 'active'
}

function isJeddahArrivalPort(port: { name_ar?: string; name_en?: string | null; name?: string; code?: string | null } | null | undefined): boolean {
  const haystack = `${port?.name_ar ?? ''} ${port?.name_en ?? ''} ${port?.name ?? ''} ${port?.code ?? ''}`.toLowerCase()
  return haystack.includes('جدة') || haystack.includes('jeddah') || /(^|[^a-z])jed([^a-z]|$)/i.test(haystack)
}

export function MyFollowUpShipmentWorkspacePage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const shipmentId = id ? Number.parseInt(id, 10) : 0
  const { data: shipment, isLoading, error } = useShipment(shipmentId)
  const {
    data: followUp,
    isLoading: followUpLoading,
    error: followUpError,
  } = useFollowUp(shipmentId, Boolean(shipmentId))
  const {
    data: dedicatedDo,
    isSuccess: doFetchSuccess,
    error: doFetchError,
  } = useFollowUpDeliveryOrder(shipmentId, Boolean(shipmentId))

  const isAssignee = isCurrentShipmentAssignee(shipment, user)
  const readOnlyByTab = tab === 'transport' || tab === 'completed'
  const transportOnlyView =
    tab === 'transport' || tab === 'completed' || shipment?.current_stage === 'transport'
  const canWrite = canWriteFollowUpWorkspace({ shipment, user, readOnly: readOnlyByTab })
  const deliveryOrderApplicable =
    (doFetchSuccess && dedicatedDo != null) ||
    (isHttpStatus(doFetchError, 403) && isSeaContainer(shipment))
  const canWriteDo = canEditFollowUpDeliveryOrder({
    shipment,
    user,
    hasFollowUpUpdatePermission: hasPermission(FOLLOW_UP_UPDATE_PERMISSION),
    hasDoPermission: hasPermission(FOLLOW_UP_DO_UPDATE_PERMISSION),
    deliveryOrderApplicable,
    readOnly: readOnlyByTab || Boolean(shipment && shipment.current_stage !== 'follow_up'),
  })
  const reason = followUpReadOnlyReason({
    stage: shipment?.current_stage,
    isCurrentAssignee: isAssignee,
    listTab: tab,
  })
  const { data: readiness } = useTransportReadiness(shipmentId, Boolean(shipmentId))
  const [workspaceTab, setWorkspaceTab] = useState<FollowUpWorkspaceTab>('clearance')
  const lastEta = latestFollowUpEta(followUp, shipment)
  const stageColor = shipment ? STAGE_COLORS[shipment.current_stage] : undefined
  const bayanNumber = followUp?.bayan_number ?? shipment?.bayan_number
  const transportReady = Boolean(readiness?.ready ?? readiness?.is_ready_for_transport)

  useEffect(() => {
    if (!shipment) return
    if (shipment.current_stage === 'entry') {
      navigate(`/shipments/my/${shipment.id}?tab=${tab}`, { replace: true })
      return
    }
    if (!isFollowUpWorkspaceStage(shipment.current_stage)) {
      navigate(`/shipments/${shipment.id}`, { replace: true })
    }
  }, [navigate, shipment, tab])

  const backHref = `/shipments/my?tab=${tab}`
  const canSeeHistory = hasPermission('daily-updates.index') || hasPermission('daily-updates.show')

  const headerBits = useMemo(() => {
    if (!shipment) return []
    return [
      ['رقم المعاملة', shipment.transaction_number],
      ['B/L', shipment.bl_number?.trim() || '—'],
      ['العميل', entityName(shipment.client, shipment.client_id)],
      ['البيان', bayanNumber?.trim() || 'لم يُسجّل'],
      ['المرحلة الحالية', STAGE_LABELS[shipment.current_stage] ?? shipment.current_stage],
      ['تاريخ الوصول المتوقع', lastEta ? formatShipmentDateTime(lastEta) : '—'],
      ['جاهزية النقل', transportReady ? 'جاهزة' : 'غير جاهزة'],
    ]
  }, [bayanNumber, lastEta, shipment, transportReady])

  if (isLoading) {
    return (
      <div className="space-y-4 animate-slide-up">
        <div className="card h-28 p-4">
          <div className="h-5 w-48 rounded bg-slate-100" />
          <div className="mt-3 h-4 w-72 rounded bg-slate-100" />
        </div>
        <div className="card h-48 p-4">
          <div className="h-5 w-40 rounded bg-slate-100" />
          <div className="mt-3 h-24 w-full rounded bg-slate-100" />
        </div>
      </div>
    )
  }

  if (error && isHttpStatus(error, 404)) {
    return <div className="card p-6 text-center text-slate-600">المعاملة غير موجودة</div>
  }

  if (error && isHttpStatus(error, 403)) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">{getErrorMessage(error, 'ليست لديك صلاحية لعرض هذه المعاملة')}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">تعذر تحميل بيانات المعاملة</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  if (!shipment) {
    return <div className="card p-6 text-center text-slate-600">المعاملة غير موجودة</div>
  }

  const writeCharges = canWrite && hasPermission('shipment-charges.store')
  const updateCharges = canWrite && hasPermission('shipment-charges.update')
  const storePayment = canWrite && hasPermission('payment-requests.store')
  const updatePayment = canWrite && hasPermission('payment-requests.update')
  const writeDelivery =
    canWrite &&
    (hasPermission('shipment-delivery-details.store') || hasPermission('shipment-delivery-details.update'))
  const writeDocs = canWrite && hasPermission('documents.store')
  const writeOperational = canWrite && hasPermission(FOLLOW_UP_UPDATE_PERMISSION)
  const canTransfer =
    canWrite && hasPermission('shipment-stages.transfer') && shipment.current_stage === 'follow_up'

  return (
    <div className="space-y-3 animate-slide-up">
      <header className="card space-y-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <Link to={backHref} className="text-sm font-medium text-navy-700 hover:underline">
              العودة إلى معاملاتي
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-lg font-bold text-slate-800">{shipment.transaction_number}</h1>
              <ColoredBadge
                bg="bg-sky-50"
                text="text-sky-800"
                label={`ميناء الوصول: ${entityName(shipment.port_of_entry, shipment.port_of_entry_id)}`}
              />
              {isJeddahArrivalPort(shipment.port_of_entry) && (
                <ColoredBadge
                  bg="bg-cyan-50"
                  text="text-cyan-800"
                  label={`المحطة: ${entityName(shipment.terminal, shipment.terminal_id)}`}
                />
              )}
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${stageColor?.bg ?? 'bg-slate-100'} ${stageColor?.text ?? 'text-slate-700'}`}
              >
                {STAGE_LABELS[shipment.current_stage] ?? shipment.current_stage}
              </span>
              <PaymentResponsibilityBadge shipment={shipment} size="sm" />
              <ColoredBadge
                bg="bg-slate-100"
                text="text-slate-700"
                label={`${SHIPMENT_MODE_LABELS[shipment.shipment_mode]} / ${CARGO_FORM_LABELS[shipment.cargo_form]}`}
              />
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                  transportReady ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                }`}
              >
                {transportReady ? 'جاهزة للنقل' : 'غير جاهزة للنقل'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              المسؤول: {shipment.current_assignee?.name ?? '—'}
              {shipment.current_assignment_started_at
                ? ` · ${formatShipmentDateTime(shipment.current_assignment_started_at)}`
                : ''}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-sm sm:grid-cols-4 xl:grid-cols-7">
          {headerBits.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <p className="text-[11px] text-slate-500">{label}</p>
              <p className="truncate font-medium text-slate-800">{value}</p>
            </div>
          ))}
        </div>
        {reason && (
          <p className="rounded-md border border-amber-100 bg-amber-50 px-2 py-1.5 text-sm text-amber-900">{reason}</p>
        )}
      </header>

      {transportOnlyView ? (
        <FollowUpTransportTab shipment={shipment} />
      ) : (
        <>
          <FollowUpReadinessCard
            shipment={shipment}
            canTransfer={canTransfer}
            onNavigateToTab={setWorkspaceTab}
          />

          <Tabs
            value={workspaceTab}
            onValueChange={(value) => setWorkspaceTab(value as FollowUpWorkspaceTab)}
            dir="rtl"
            className="space-y-3"
          >
            <TabsList className="grid h-auto w-full grid-cols-3">
              <TabsTrigger value="clearance">متابعة التخليص</TabsTrigger>
              <TabsTrigger value="charges">الرسوم والسداد</TabsTrigger>
              <TabsTrigger value="delivery">التسليم والمستندات</TabsTrigger>
            </TabsList>

            <TabsContent value="clearance" className="mt-0 space-y-3">
              <FollowUpOperationalCard
                shipment={shipment}
                followUp={followUp}
                followUpLoading={followUpLoading}
                followUpError={followUpError}
                canWriteOperational={writeOperational}
                canWriteDo={canWriteDo}
                canSeeHistory={canSeeHistory}
              />
              <ShipmentActivityTimeline shipmentId={shipment.id} />
            </TabsContent>

            <TabsContent value="charges" className="mt-0 space-y-3">
              <FollowUpStorageCard
                shipment={shipment}
                followUp={followUp}
                canWriteOperational={writeOperational}
                canStoreCharge={writeCharges}
                canUpdateCharge={updateCharges}
                canStorePaymentRequest={storePayment}
              />
              <FollowUpChargesCard
                shipment={shipment}
                canWrite={canWrite}
                canStoreCharge={writeCharges}
                canUpdateCharge={updateCharges}
                canStorePaymentRequest={storePayment}
                canUpdatePaymentRequest={updatePayment}
              />
            </TabsContent>

            <TabsContent value="delivery" className="mt-0">
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                <FollowUpDeliveryCard shipmentId={shipment.id} canWrite={writeDelivery} />
                <FollowUpDocumentsCard shipmentId={shipment.id} canWrite={writeDocs} />
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
