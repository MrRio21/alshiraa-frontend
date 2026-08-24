import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useShipment } from '../hooks/useShipments'
import { FollowUpDailyUpdateCard } from './follow-up/FollowUpDailyUpdateCard'
import { FollowUpChargesCard } from './follow-up/FollowUpChargesCard'
import { FollowUpDeliveryCard } from './follow-up/FollowUpDeliveryCard'
import { FollowUpDocumentsCard } from './follow-up/FollowUpDocumentsCard'
import { FollowUpReadinessCard } from './follow-up/FollowUpReadinessCard'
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
  canEditFollowUpDeliveryOrder,
  canWriteFollowUpWorkspace,
  followUpReadOnlyReason,
  isFollowUpWorkspaceStage,
  latestFollowUpEta,
} from '../utils/followUpWorkspace'
import { isCurrentShipmentAssignee } from '../utils/shipmentWorkflow'
import { useShipmentDailyUpdateHistory } from '@/features/daily-updates/hooks/useDailyUpdates'

function parseTab(value: string | null): 'active' | 'transport' | 'completed' {
  if (value === 'transport' || value === 'completed') return value
  return 'active'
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
  const { data: history } = useShipmentDailyUpdateHistory(shipmentId)

  const isAssignee = isCurrentShipmentAssignee(shipment, user)
  const readOnlyByTab = tab === 'transport' || tab === 'completed'
  const canWrite = canWriteFollowUpWorkspace({ shipment, user, readOnly: readOnlyByTab })
  const canWriteDo = canEditFollowUpDeliveryOrder({
    shipment,
    user,
    hasDoPermission: hasPermission(FOLLOW_UP_DO_UPDATE_PERMISSION),
    readOnly: readOnlyByTab || Boolean(shipment && shipment.current_stage !== 'follow_up'),
  })
  const reason = followUpReadOnlyReason({
    stage: shipment?.current_stage,
    isCurrentAssignee: isAssignee,
    listTab: tab,
  })
  const lastEta = latestFollowUpEta(shipment, history)
  const stageColor = shipment ? STAGE_COLORS[shipment.current_stage] : undefined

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
  const canSeeInternal = hasPermission('daily-updates.index') || hasPermission('daily-updates.show')

  const headerBits = useMemo(() => {
    if (!shipment) return []
    return [
      ['العميل', entityName(shipment.client, shipment.client_id)],
      ['B/L أو AWB', shipment.bl_number?.trim() || '—'],
      ['المسؤول الحالي', shipment.current_assignee?.name ?? '—'],
      ['موعد التعيين', formatShipmentDateTime(shipment.current_assignment_started_at)],
      ['موعد الوصول المتوقع', lastEta ? formatShipmentDateTime(lastEta) : '—'],
      ['رقم البيان', shipment.bayan_number?.trim() || 'لم يُسجّل'],
    ]
  }, [lastEta, shipment])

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
  const writeDaily = canWrite && (hasPermission('daily-updates.store') || hasPermission('daily-updates.update'))
  const canTransfer =
    canWrite && hasPermission('shipment-stages.transfer') && shipment.current_stage === 'follow_up'

  return (
    <div className="space-y-4 animate-slide-up">
      <header className="card space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link to={backHref} className="text-sm font-medium text-navy-700 hover:underline">
              العودة إلى معاملاتي
            </Link>
            <h1 className="mt-1 font-mono text-xl font-bold text-slate-800">{shipment.transaction_number}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${stageColor?.bg ?? 'bg-slate-100'} ${stageColor?.text ?? 'text-slate-700'}`}
              >
                {STAGE_LABELS[shipment.current_stage] ?? shipment.current_stage}
              </span>
              <PaymentResponsibilityBadge shipment={shipment} />
              <ColoredBadge
                bg="bg-slate-100"
                text="text-slate-700"
                label={`${SHIPMENT_MODE_LABELS[shipment.shipment_mode]} / ${CARGO_FORM_LABELS[shipment.cargo_form]}`}
              />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {headerBits.map(([label, value]) => (
            <p key={label}>
              <span className="text-slate-500">{label}: </span>
              <span className="font-medium text-slate-800">{value}</span>
            </p>
          ))}
        </div>
        {reason && (
          <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-sm text-amber-900">{reason}</p>
        )}
      </header>

      <FollowUpDailyUpdateCard
        shipment={shipment}
        canWriteFull={writeDaily}
        canWriteDo={canWriteDo}
        canSeeInternalNote={canSeeInternal}
      />

      <FollowUpChargesCard
        shipment={shipment}
        canWrite={canWrite}
        canStoreCharge={writeCharges}
        canUpdateCharge={updateCharges}
        canStorePaymentRequest={storePayment}
        canUpdatePaymentRequest={updatePayment}
      />

      <FollowUpDeliveryCard shipmentId={shipment.id} canWrite={writeDelivery} />
      <FollowUpDocumentsCard shipmentId={shipment.id} canWrite={writeDocs} />
      <FollowUpReadinessCard shipment={shipment} canTransfer={canTransfer} />
    </div>
  )
}
