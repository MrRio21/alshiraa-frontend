import type { ReactNode } from 'react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  getPodDeliveryStatusLabel,
  getPodPdfStatusLabel,
  getTransportPodRecordStatusLabel,
  getTransportPodRecordStatusVariant,
} from '../../constants/transportPod.constants'
import { getTransportTripStatusLabel } from '../../constants/transportTrip.constants'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { countPodEvidence, isPodDraft, isPodFinalized } from '../../utils/transportPod.helpers'
import { tripPodRecordStatus } from '../../utils/transportTrip.helpers'

interface TransportPodSummaryCardProps {
  trip: TransportTrip
  pod?: TransportPod | null
  compact?: boolean
  onOpenWorkspace?: () => void
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm font-semibold text-slate-900 break-words">{value}</div>
    </div>
  )
}

export function TransportPodSummaryCard({
  trip,
  pod,
  compact = false,
  onOpenWorkspace,
}: TransportPodSummaryCardProps) {
  const recordStatus = pod
    ? isPodFinalized(pod)
      ? 'finalized'
      : isPodDraft(pod)
        ? 'draft'
        : tripPodRecordStatus(trip)
    : tripPodRecordStatus(trip)
  const statusLabel = pod?.status_label || getTransportPodRecordStatusLabel(recordStatus)
  const evidenceCount = pod ? countPodEvidence(pod) : null

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-semibold text-slate-800">إثبات التسليم</h2>
          <StatusBadge
            variant={getTransportPodRecordStatusVariant(recordStatus)}
            label={statusLabel}
          />
          {pod?.pdf_ready && <StatusBadge variant="info" label="PDF جاهز" />}
        </div>
        {onOpenWorkspace && (
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="text-sm text-navy-700 hover:underline"
          >
            فتح مساحة العمل
          </button>
        )}
      </div>

      <div
        className={`grid grid-cols-2 gap-3 p-4 ${compact ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-3'}`}
      >
        <Fact label="حالة الإثبات" value={statusLabel} />
        <Fact label="المستلم" value={pod?.receiver_name?.trim() || '—'} />
        <Fact
          label="حالة التسليم"
          value={
            pod
              ? getPodDeliveryStatusLabel(pod.delivery_status, pod.delivery_status_label)
              : '—'
          }
        />
        <Fact label="وقت التسليم" value={formatTransportDateTime(pod?.delivered_at)} />
        <Fact
          label="الأدلة"
          value={evidenceCount == null ? '—' : `${evidenceCount} مرفق`}
        />
        <Fact
          label="ملف PDF"
          value={pod ? getPodPdfStatusLabel(pod.pdf_ready, pod.pdf_generated) : 'لا يوجد PDF'}
        />
      </div>

      {recordStatus === 'draft' && (
        <p className="px-4 pb-3 text-xs text-amber-800">
          المسودة لا تعني أن الرحلة أو الشحنة تم تسليمها. حالة الرحلة الحالية:{' '}
          {trip.status_label || getTransportTripStatusLabel(trip.status)}.
        </p>
      )}
    </section>
  )
}
