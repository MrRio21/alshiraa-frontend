import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  getPodDeliveryStatusLabel,
  getTransportPodRecordStatusLabel,
} from '../../constants/transportPod.constants'
import type { TransportPod } from '../../types/transportPod.type'
import {
  countPodEvidence,
  isPodFinalized,
  podContainerNumber,
} from '../../utils/transportPod.helpers'

interface DetailRowProps {
  label: string
  value: string
  ltr?: boolean
}

function DetailRow({ label, value, ltr = false }: DetailRowProps) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800 text-left" dir={ltr ? 'ltr' : undefined}>
        {value}
      </span>
    </div>
  )
}

interface TransportPodDetailsProps {
  pod: TransportPod
  showContainer?: boolean
}

export function TransportPodDetails({ pod, showContainer = false }: TransportPodDetailsProps) {
  const evidenceCount = countPodEvidence(pod)
  const containerNumber = podContainerNumber(pod)
  const containerSizeType = [pod.container?.container_size, pod.container?.container_type]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <DetailRow label="رقم إثبات التسليم" value={pod.pod_number} ltr />
        {showContainer && (
          <>
            <DetailRow label="رقم الحاوية" value={containerNumber || '—'} ltr />
            {containerSizeType ? (
              <DetailRow label="حجم / نوع الحاوية" value={containerSizeType} />
            ) : null}
          </>
        )}
        <DetailRow
          label="حالة الإثبات"
          value={pod.status_label || getTransportPodRecordStatusLabel(pod.status)}
        />
        <DetailRow
          label="حالة التسليم"
          value={getPodDeliveryStatusLabel(pod.delivery_status, pod.delivery_status_label)}
        />
        <DetailRow label="اسم المستلم" value={pod.receiver_name || '—'} />
        <DetailRow label="هاتف المستلم" value={pod.receiver_phone || '—'} ltr />
        <DetailRow label="المسمى الوظيفي" value={pod.receiver_job_title || '—'} />
        <DetailRow
          label="وقت التسليم"
          value={formatTransportDateTime(pod.delivered_at)}
          ltr
        />
        <DetailRow
          label="الكمية المسلّمة"
          value={pod.delivered_quantity != null ? String(pod.delivered_quantity) : '—'}
          ltr
        />
        <DetailRow
          label="كمية النقص"
          value={pod.shortage_quantity != null ? String(pod.shortage_quantity) : '—'}
          ltr
        />
        <DetailRow
          label="الكمية التالفة"
          value={pod.damaged_quantity != null ? String(pod.damaged_quantity) : '—'}
          ltr
        />
        <DetailRow label="عدد الأدلة" value={String(evidenceCount)} />
        <DetailRow
          label="ملف PDF"
          value={pod.pdf_ready ? 'جاهز' : pod.pdf_generated ? 'تم التوليد' : 'غير متوفر'}
        />
      </div>

      {pod.notes && (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
          <p className="font-medium text-slate-700 mb-1">ملاحظات</p>
          <p className="text-slate-600 whitespace-pre-wrap">{pod.notes}</p>
        </div>
      )}

      <div className="text-xs text-slate-400 space-y-1">
        <p>أُنشئ: {formatTransportDateTime(pod.created_at)}</p>
        <p>آخر تحديث: {formatTransportDateTime(pod.updated_at)}</p>
        {isPodFinalized(pod) && pod.finalized_at && (
          <p>تاريخ الاعتماد: {formatTransportDateTime(pod.finalized_at)}</p>
        )}
        {pod.updated_by_user?.name && <p>آخر تعديل بواسطة: {pod.updated_by_user.name}</p>}
      </div>
    </div>
  )
}
