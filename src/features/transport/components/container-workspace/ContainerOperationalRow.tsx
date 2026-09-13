import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { TRANSPORT_TRIP_PERMISSIONS, TRIP_MISSING_DELIVERY_PROOF_WARNING } from '../../constants/transportTrip.constants'
import {
  buildWorkspaceTrip,
  containerNumberLabel,
  containerSizeTypeLabel,
  getContainerOperationalStatusLabel,
  getContainerOperationalTone,
  workspaceDriverLabel,
  workspaceTripHasFleet,
  workspaceVehicleLabel,
  type ContainerOperationalTone,
  type ContainerWorkspaceRow,
} from '../../utils/containerWorkspace.helpers'
import { isTripAssignmentEditable } from '../../utils/transportTrip.helpers'
import { isPodFinalized } from '../../utils/transportPod.helpers'
import { ContainerExecutionControl } from './ContainerExecutionControl'
import type { TransportPod } from '../../types/transportPod.type'
import { ContainerPodCell } from './ContainerPodCell'
import { t } from '@/i18n/t'

interface ContainerOperationalRowProps {
  orderId: number
  row: ContainerWorkspaceRow
  pod: TransportPod | null
  onAssign: () => void
  onOpenPod: () => void
}

const TONE_DOT: Record<ContainerOperationalTone, string> = {
  unplanned: 'bg-amber-500',
  planned: 'bg-slate-400',
  heading: 'bg-[#1B4F9C]',
  transit: 'bg-amber-500',
  delivered: 'bg-emerald-600',
  completed: 'bg-emerald-700',
  cancelled: 'bg-red-500',
}

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block font-mono [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

export function ContainerOperationalRow({
  orderId,
  row,
  pod,
  onAssign,
  onOpenPod,
}: ContainerOperationalRowProps) {
  const trip = row.trip ? buildWorkspaceTrip(orderId, row.trip, row.listTrip) : null
  const unplanned = !trip || row.progressStatus === 'unplanned'
  const hasFleet = workspaceTripHasFleet(trip, row.trip)
  const assignmentEditable = trip ? isTripAssignmentEditable(trip.status) : false
  const needsFleet = Boolean(trip && assignmentEditable && !hasFleet)
  const statusLabel = getContainerOperationalStatusLabel(
    row.progressStatus,
    trip?.status ?? row.trip?.trip_status
  )
  const tone = getContainerOperationalTone(row.progressStatus, trip?.status ?? row.trip?.trip_status)
  const sizeType = containerSizeTypeLabel(row)
  const driverLabel = workspaceDriverLabel(trip, row.trip)
  const vehicleLabel = workspaceVehicleLabel(trip, row.trip)

  return (
    <article className="border-b border-slate-200 bg-white px-3 py-2.5 last:border-b-0 lg:px-4">
      <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(10.5rem,1.15fr)_minmax(11rem,1.2fr)_minmax(8.5rem,0.85fr)_minmax(7.5rem,0.8fr)_minmax(12rem,1.2fr)] lg:items-center lg:gap-x-4">
        <div className="order-1 min-w-0 lg:col-start-1 lg:row-start-1">
          <p
            className="break-all text-[15px] font-bold tracking-wide text-slate-900 sm:truncate"
            title={containerNumberLabel(row)}
          >
            <LtrValue>{containerNumberLabel(row)}</LtrValue>
          </p>
          {sizeType ? <p className="text-[11px] leading-4 text-slate-500">{sizeType}</p> : null}
          {tone === 'completed' && (!pod || !isPodFinalized(pod)) ? (
            <p className="mt-0.5 text-[10px] font-medium text-amber-700">
              {TRIP_MISSING_DELIVERY_PROOF_WARNING}
            </p>
          ) : null}
        </div>

        <div className="order-2 flex items-center gap-1.5 lg:col-start-3 lg:row-start-1">
          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TONE_DOT[tone])} />
          <span className="text-sm font-medium text-slate-800">{statusLabel}</span>
        </div>

        <div className="order-3 min-w-0 lg:col-start-2 lg:row-start-1">
          {unplanned ? (
            <p className="text-sm text-slate-500">{t('لم يتم تعيين سائق أو مركبة')}</p>
          ) : (
            <div className="flex flex-col gap-0.5">
              <p className="truncate text-sm text-slate-800">
                <span className="ms-1.5 text-[11px] text-slate-400">{t('السائق')}</span>
                {driverLabel}
              </p>
              <p className="truncate text-sm text-slate-800">
                <span className="ms-1.5 text-[11px] text-slate-400">{t('المركبة')}</span>
                <LtrValue className="font-sans font-medium">{vehicleLabel}</LtrValue>
              </p>
            </div>
          )}
        </div>

        <div className="order-4 min-w-0 lg:col-start-4 lg:row-start-1">
          <ContainerPodCell orderId={orderId} trip={trip} pod={pod} onOpen={onOpenPod} />
        </div>

        <div className="order-5 min-w-0 lg:col-start-5 lg:row-start-1 lg:justify-self-end">
          {unplanned ? (
            <Can permission={TRANSPORT_TRIP_PERMISSIONS.store}>
              <button type="button" className="btn-primary btn-sm w-full lg:w-auto" onClick={onAssign}>
                
                {t('تعيين النقل')}
              </button>
            </Can>
          ) : needsFleet ? (
            <Can permission={TRANSPORT_TRIP_PERMISSIONS.assign}>
              <button type="button" className="btn-primary btn-sm w-full lg:w-auto" onClick={onAssign}>
                
                {t('استكمال التعيين')}
              </button>
            </Can>
          ) : (
            <div className="flex flex-col items-stretch gap-1.5 lg:items-end">
              {trip ? <ContainerExecutionControl trip={trip} pod={pod} /> : null}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
                {trip && assignmentEditable && (
                  <Can permission={TRANSPORT_TRIP_PERMISSIONS.assign}>
                    <button
                      type="button"
                      className="font-medium text-slate-500 hover:text-navy-700 hover:underline"
                      onClick={onAssign}
                    >
                      
                      {t('تعديل التعيين')}
                    </button>
                  </Can>
                )}
                {trip ? (
                  <Can permission={TRANSPORT_TRIP_PERMISSIONS.show}>
                    <Link
                      to={`/transport/trips/${trip.id}`}
                      className="font-medium text-slate-400 hover:text-navy-700 hover:underline"
                    >
                      
                      {t('تفاصيل متقدمة')}
                    </Link>
                  </Can>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
