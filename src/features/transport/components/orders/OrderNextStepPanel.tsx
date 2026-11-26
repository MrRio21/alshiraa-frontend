import { Link } from 'react-router-dom'
import { ArrowLeft, Check, CircleCheck, Loader2, Sparkles, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { ContainerProgressSummaryBar } from '../container-workspace/ContainerProgressSummaryBar'
import {
  ORDER_STAGE_LABELS,
  ORDER_STAGES,
  resolveContainerOrderNextStep,
  resolveTripOrderNextStep,
  type OrderNextAction,
  type OrderNextStep,
} from '../../utils/orderNextStep.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportContainerProgressSummary } from '../../types/transportTripContainer.type'

interface Props {
  order: TransportOrder
  seaContainer: boolean
  containerSummary?: TransportContainerProgressSummary | null
}

/**
 * Always-visible "where are we / what now" for a transport order: a stage bar
 * plus one clear next action.
 */
export function OrderNextStepPanel({ order, seaContainer, containerSummary }: Props) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canIndexTrips = hasPermission(TRANSPORT_TRIP_PERMISSIONS.index)
  const canCreateTrip = hasPermission(TRANSPORT_TRIP_PERMISSIONS.store)

  // Same query (and cache) as the trips tab.
  const tripsQuery = useTransportTrips(
    { transport_order_id: order.id, per_page: 50, sort_by: 'created_at', sort_dir: 'desc' },
    !seaContainer && canIndexTrips && order.id > 0
  )

  if (!seaContainer && canIndexTrips && tripsQuery.isLoading) {
    return (
      <div className="flex h-24 items-center justify-center rounded-2xl border border-slate-200/80 bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
      </div>
    )
  }

  const step: OrderNextStep = seaContainer
    ? resolveContainerOrderNextStep(order.status, containerSummary, order.containers?.length ?? 0)
    : resolveTripOrderNextStep(order.status, getPaginatedItems(tripsQuery.data), canCreateTrip)

  return (
    <section
      aria-label={t('الخطوة التالية')}
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
    >
      <StageBar step={step} />
      <NextStepBanner step={step} order={order} />
      {seaContainer && containerSummary && containerSummary.total_containers > 0 ? (
        <div className="border-t border-slate-100 px-4 py-2.5">
          <ContainerProgressSummaryBar total={containerSummary.total_containers} summary={containerSummary} />
        </div>
      ) : null}
    </section>
  )
}

function StageBar({ step }: { step: OrderNextStep }) {
  const currentIndex = ORDER_STAGES.indexOf(step.stage)
  return (
    <ol className="flex items-center gap-1 overflow-x-auto border-b border-slate-100 px-4 py-3" aria-label={t('مراحل أمر النقل')}>
      {ORDER_STAGES.map((stage, index) => {
        const done = !step.cancelled && (index < currentIndex || step.stage === 'completed')
        const current = !step.cancelled && index === currentIndex && step.stage !== 'completed'
        return (
          <li key={stage} className="flex min-w-0 flex-1 items-center gap-1" aria-current={current ? 'step' : undefined}>
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                done && 'bg-emerald-500 text-white',
                current && 'bg-navy-700 text-white ring-4 ring-navy-100',
                !done && !current && 'bg-slate-100 text-slate-400'
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <span
              className={cn(
                'whitespace-nowrap text-xs',
                current ? 'font-semibold text-navy-800' : done ? 'text-slate-700' : 'text-slate-400'
              )}
            >
              {t(ORDER_STAGE_LABELS[stage])}
            </span>
            {index < ORDER_STAGES.length - 1 ? (
              <span className={cn('mx-1 h-px min-w-3 flex-1', done ? 'bg-emerald-300' : 'bg-slate-200')} aria-hidden />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

function actionHref(action: OrderNextAction, order: TransportOrder): string {
  switch (action.kind) {
    case 'workspace':
      return transportContainerWorkspacePath(order.id)
    case 'create_trip':
      return `/transport/orders/${order.id}/trips/create`
    case 'open_trip':
      return `/transport/trips/${action.tripId}`
  }
}

function NextStepBanner({ step, order }: { step: OrderNextStep; order: TransportOrder }) {
  const Icon = step.cancelled ? XCircle : step.tone === 'done' ? CircleCheck : Sparkles
  return (
    <div
      className={cn(
        'flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between',
        step.tone === 'action' && 'bg-navy-50/60',
        step.tone === 'done' && 'bg-emerald-50/60',
        step.tone === 'muted' && 'bg-slate-50'
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
            step.tone === 'done'
              ? 'bg-emerald-100 text-emerald-700'
              : step.tone === 'muted'
                ? 'bg-slate-200 text-slate-500'
                : 'bg-navy-700 text-white'
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">{step.title}</p>
          <p className="mt-0.5 text-xs leading-5 text-slate-600">{step.description}</p>
        </div>
      </div>
      {step.action ? (
        <Link
          to={actionHref(step.action, order)}
          className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 sm:min-w-[160px]"
        >
          {step.action.label}
          <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
        </Link>
      ) : null}
    </div>
  )
}
