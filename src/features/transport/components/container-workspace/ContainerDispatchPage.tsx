import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useAuthStore } from '@/store/authStore'
import {
  TRANSPORT_ORDER_CONTAINER_PERMISSIONS,
} from '../../constants/transportOrder.constants'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { useTransportCarriers } from '../../hooks/useTransportCarriers'
import {
  useCreateTransportContainerMovement,
  useTransportOrder,
  useTransportOrderContainerMovements,
  useTransportOrderContainerProgress,
  useTransportOrderContainers,
} from '../../hooks/useTransportOrders'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import {
  buildContainerWorkspaceRows,
  buildWorkspaceTrip,
  containerNumberLabel,
  getContainerOperationalStatusLabel,
  getContainerOperationalTone,
  orderClientName,
  transportContainerWorkspacePath,
  type ContainerOperationalTone,
} from '../../utils/containerWorkspace.helpers'
import { canOpenContainerDispatch, movementHistoryOrdered } from '../../utils/transportMovement.helpers'
import {
  formatContainerDestination,
} from '../../utils/transportOrderContainer.helpers'
import { isTripTerminal } from '../../utils/transportTrip.helpers'
import { ContainerDispatchForm, type ContainerDispatchSubmitValue } from './ContainerDispatchForm'
import { ContainerDispatchDocuments } from './ContainerDispatchDocuments'
import { ContainerPortAppointmentCard } from './ContainerPortAppointmentCard'
import { t } from '@/i18n/t'

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block font-mono [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function MetaItem({
  label,
  value,
  ltr,
}: {
  label: string
  value: string
  ltr?: boolean
}) {
  return (
    <div className="min-w-0 bg-white px-5 py-2.5">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-semibold text-slate-800" title={value}>
        {ltr ? <LtrValue>{value}</LtrValue> : value}
      </dd>
    </div>
  )
}

function operationalStatusVariant(tone: ContainerOperationalTone) {
  if (tone === 'completed' || tone === 'delivered') return 'success' as const
  if (tone === 'cancelled') return 'danger' as const
  if (tone === 'unplanned' || tone === 'at_yard') return 'warning' as const
  if (tone === 'heading' || tone === 'transit') return 'info' as const
  return 'navy' as const
}

export function ContainerDispatchPage() {
  const { orderId: orderIdParam, containerId: containerIdParam } = useParams()
  const orderId = orderIdParam ? Number.parseInt(orderIdParam, 10) : 0
  const containerId = containerIdParam ? Number.parseInt(containerIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canCreateMovement = hasPermission(TRANSPORT_TRIP_PERMISSIONS.store)
  const canViewContainers = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.index)
  const canViewProgress = hasPermission(TRANSPORT_ORDER_CONTAINER_PERMISSIONS.progressShow)
  const canViewTrips = hasPermission(TRANSPORT_TRIP_PERMISSIONS.index)
  const workspacePath = transportContainerWorkspacePath(orderId)

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const orderQuery = useTransportOrder(orderId)
  const containersQuery = useTransportOrderContainers(orderId, canViewContainers && orderId > 0)
  const progressQuery = useTransportOrderContainerProgress(
    orderId,
    canViewProgress && orderId > 0
  )
  const tripsQuery = useTransportTrips(
    { transport_order_id: orderId, per_page: 100, sort_by: 'created_at', sort_dir: 'desc' },
    canViewTrips && orderId > 0
  )
  const movementsQuery = useTransportOrderContainerMovements(
    orderId,
    containerId,
    orderId > 0 && containerId > 0
  )
  const { data: carriersPage } = useTransportCarriers({ per_page: 200, status: 'active' })
  const carriers = getPaginatedItems(carriersPage)
  const { mutateAsync: createMovement } = useCreateTransportContainerMovement()

  const order = orderQuery.data
  const containers = useMemo(() => containersQuery.data ?? [], [containersQuery.data])
  const trips = useMemo(() => getPaginatedItems(tripsQuery.data), [tripsQuery.data])
  const rows = useMemo(
    () => buildContainerWorkspaceRows(containers, progressQuery.data, trips),
    [containers, progressQuery.data, trips]
  )
  const row = rows.find((item) => item.id === containerId) ?? null
  const container = row?.container ?? containers.find((item) => item.id === containerId) ?? null
  const trip = row?.trip ? buildWorkspaceTrip(orderId, row.trip, row.listTrip) : row?.listTrip ?? null
  const orderedMovements = movementHistoryOrdered(movementsQuery.data ?? [])
  const lastMovement = orderedMovements[orderedMovements.length - 1] ?? null
  const previousMovement = lastMovement ?? trip
  const progressStatus = row?.progressStatus ?? container?.operational_status ?? null
  const atYard = progressStatus === 'at_yard' || trip?.status === 'at_yard'
  const yardReadyForNext = Boolean(atYard && (!trip || isTripTerminal(trip.status)))
  const needsFirstMovement = !trip && !atYard
  const canDispatchNow = needsFirstMovement || yardReadyForNext
  const missingPlanning = container ? !canOpenContainerDispatch(container) : false
  const transactionNumber =
    order?.shipment?.transaction_number?.trim() ||
    order?.shipment?.shipment_number?.trim() ||
    null

  const handleCancel = () => {
    navigate(workspacePath)
  }

  const handleSubmit = async (value: ContainerDispatchSubmitValue) => {
    if (submitting || !container) return
    setSubmitError(null)
    setSubmitting(true)
    try {
      await createMovement({
        orderId,
        containerId: container.id,
        data: value.payload,
      })
      navigate(workspacePath, { replace: true })
    } catch (error) {
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      setSubmitError(firstField ?? getErrorMessage(error, t('فشل تجهيز النقل')))
    } finally {
      setSubmitting(false)
    }
  }

  if (!canCreateMovement) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-6" data-testid="container-dispatch-page">
        <p className="text-sm text-slate-600">{t('ليست لديك صلاحية تجهيز حركة النقل.')}</p>
        <Link to={workspacePath} className="text-sm font-medium text-navy-700 hover:underline">
          {t('العودة إلى تشغيل الحاويات')}
        </Link>
      </div>
    )
  }

  if (orderQuery.isLoading || containersQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (orderQuery.isError || !order) {
    return <div className="p-8 text-center text-slate-500">{t('أمر النقل غير موجود')}</div>
  }

  if (!container) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-6" data-testid="container-dispatch-page">
        <p className="text-sm text-slate-600">{t('الحاوية غير موجودة في أمر النقل.')}</p>
        <Link to={workspacePath} className="text-sm font-medium text-navy-700 hover:underline">
          {t('العودة إلى تشغيل الحاويات')}
        </Link>
      </div>
    )
  }

  const titleNumber = containerNumberLabel({
    container_number: container.container_number ?? container.shipment_container?.container_number,
    shipment_container_id: container.shipment_container_id,
  })
  const statusLabel = getContainerOperationalStatusLabel(progressStatus ?? 'unplanned', trip?.status)
  const statusTone = getContainerOperationalTone(progressStatus ?? 'unplanned', trip?.status)
  const pageTitle = yardReadyForNext ? t('متابعة النقل') : t('تجهيز النقل')
  const receiverPhone = container.receiver_phone?.trim() || null
  const documents = (
    <ContainerDispatchDocuments
      shipmentId={order.shipment_id ?? order.shipment?.id}
      shipmentContainerId={container.shipment_container_id}
    />
  )

  return (
    <div className="mx-auto max-w-7xl space-y-4 animate-slide-up" data-testid="container-dispatch-page">
      <header className="overflow-hidden rounded-xl border border-slate-200/80 border-t-[3px] border-t-navy-700 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4">
          <div className="min-w-0">
            <Link
              to={workspacePath}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-navy-700"
              data-testid="dispatch-back-link"
            >
              <ArrowRight className="h-3 w-3" />
              {t('العودة إلى تشغيل الحاويات')}
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-base font-semibold text-navy-800">{pageTitle}</h1>
              <StatusBadge variant={operationalStatusVariant(statusTone)} label={statusLabel} />
            </div>
            <p className="mt-1 break-all font-mono text-2xl font-bold leading-tight tracking-wide text-navy-900">
              <LtrValue>{titleNumber}</LtrValue>
            </p>
          </div>
          <p className="rounded-lg bg-navy-50 px-3 py-1.5 text-[11px] text-slate-500">
            {t('أمر النقل')}{' '}
            <LtrValue className="font-semibold text-navy-800">{order.order_number || '—'}</LtrValue>
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100 sm:grid-cols-4">
          <MetaItem label={t('رقم المعاملة')} value={transactionNumber || '—'} ltr />
          <MetaItem label={t('العميل')} value={orderClientName(order)} />
          <MetaItem label={t('الوجهة')} value={formatContainerDestination(container)} />
          <MetaItem label={t('هاتف المستلم')} value={receiverPhone || '—'} ltr={Boolean(receiverPhone)} />
        </dl>
      </header>

      <ContainerPortAppointmentCard
        shipmentId={order.shipment_id ?? order.shipment?.id}
        shipmentContainerId={container.shipment_container_id}
        appointmentAt={container.shipment_container?.fasah_appointment_at}
      />

      {submitError ? (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
          data-testid="dispatch-submit-error"
        >
          {submitError}
        </p>
      ) : null}

      {missingPlanning ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {t('استكمل بيانات الاستلام والتسليم قبل تشغيل الحركة.')}
        </div>
      ) : null}

      {!canDispatchNow ? (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {t('يوجد حركة نشطة لهذه الحاوية. لا يمكن تجهيز حركة جديدة الآن.')}
          </div>
          {documents}
        </div>
      ) : (
        <ContainerDispatchForm
          container={container}
          carriers={carriers}
          previousMovement={previousMovement}
          progressStatus={progressStatus}
          submitting={submitting}
          extra={documents}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      )}
    </div>
  )
}
