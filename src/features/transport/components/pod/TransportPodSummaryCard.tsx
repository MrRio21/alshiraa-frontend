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
import {
  countPodEvidence,
  isPodDraft,
  isPodFinalized,
  podContainerNumber,
} from '../../utils/transportPod.helpers'
import { tripPodRecordStatus } from '../../utils/transportTrip.helpers'
import { t } from '@/i18n/t'

interface TransportPodSummaryCardProps {
  trip: TransportTrip
  pod?: TransportPod | null
  pods?: TransportPod[] | null
  seaContainer?: boolean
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
  pods,
  seaContainer = false,
  compact = false,
  onOpenWorkspace,
}: TransportPodSummaryCardProps) {
  if (seaContainer) {
    return (
      <SeaPodSummaryCard
        trip={trip}
        pods={pods ?? (pod ? [pod] : [])}
        compact={compact}
        onOpenWorkspace={onOpenWorkspace}
      />
    )
  }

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
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-semibold text-slate-800">{t('إثبات التسليم')}</h2>
          <StatusBadge
            variant={getTransportPodRecordStatusVariant(recordStatus)}
            label={statusLabel}
          />
          {pod?.pdf_ready && <StatusBadge variant="info" label={t('PDF جاهز')} />}
        </div>
        {onOpenWorkspace && (
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="text-sm text-navy-700 hover:underline"
          >
            
            {t('فتح مساحة العمل')}
          </button>
        )}
      </div>

      <div
        className={`grid grid-cols-2 gap-3 p-4 ${compact ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-3'}`}
      >
        <Fact label={t('حالة الإثبات')} value={statusLabel} />
        <Fact label={t('المستلم')} value={pod?.receiver_name?.trim() || '—'} />
        <Fact
          label={t('حالة التسليم')}
          value={
            pod
              ? getPodDeliveryStatusLabel(pod.delivery_status, pod.delivery_status_label)
              : '—'
          }
        />
        <Fact label={t('وقت التسليم')} value={formatTransportDateTime(pod?.delivered_at)} />
        <Fact
          label={t('الأدلة')}
          value={evidenceCount == null ? '—' : `${evidenceCount} مرفق`}
        />
        <Fact
          label={t('ملف PDF')}
          value={pod ? getPodPdfStatusLabel(pod.pdf_ready, pod.pdf_generated) : t('لا يوجد PDF')}
        />
      </div>

      {recordStatus === 'draft' && (
        <p className="px-4 pb-3 text-xs text-amber-800">
          
          {t('المسودة لا تعني أن الرحلة أو الشحنة تم تسليمها. حالة الرحلة الحالية:')}{' '}
          {trip.status_label || getTransportTripStatusLabel(trip.status)}.
        </p>
      )}
    </section>
  )
}

function SeaPodSummaryCard({
  trip,
  pods,
  compact,
  onOpenWorkspace,
}: {
  trip: TransportTrip
  pods: TransportPod[]
  compact: boolean
  onOpenWorkspace?: () => void
}) {
  const containerCount = trip.containers_count ?? trip.containers?.length ?? 0
  const containerPods = pods.filter((row) => row.shipment_container_id != null)
  const created = containerPods.length
  const finalized = containerPods.filter(isPodFinalized).length
  const pdfReady = containerPods.filter((row) => row.pdf_ready).length
  const missing = Math.max(containerCount - created, 0)
  const statusLabel =
    containerCount === 0
      ? t('لا توجد حاويات')
      : missing === 0 && finalized === containerCount
        ? t('معتمد لكل الحاويات')
        : created === 0
          ? t('لا يوجد إثبات تسليم')
          : t('قيد التوثيق')

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-semibold text-slate-800">{t('إثبات التسليم حسب الحاوية')}</h2>
          <StatusBadge
            variant={
              missing === 0 && finalized === containerCount && containerCount > 0
                ? 'success'
                : created > 0
                  ? 'warning'
                  : 'neutral'
            }
            label={statusLabel}
          />
        </div>
        {onOpenWorkspace && (
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="text-sm text-navy-700 hover:underline"
          >
            
            {t('فتح مساحة العمل')}
          </button>
        )}
      </div>

      <div
        className={`grid grid-cols-2 gap-3 p-4 ${compact ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-3'}`}
      >
        <Fact label={t('الحاويات')} value={String(containerCount || '—')} />
        <Fact label={t('إثباتات منشأة')} value={`${created} من ${containerCount || created}`} />
        <Fact label={t('معتمدة للفوترة')} value={String(finalized)} />
        <Fact label={t('ملفات PDF')} value={String(pdfReady)} />
      </div>

      {containerPods.length > 0 && (
        <ul className="px-4 pb-4 space-y-1 text-xs text-slate-600">
          {containerPods.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-2">
              <span className="font-mono" dir="ltr">
                {podContainerNumber(row) || `#${row.shipment_container_id}`}
              </span>
              <span>{row.status_label || getTransportPodRecordStatusLabel(row.status)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
