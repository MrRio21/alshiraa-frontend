import { useState } from 'react'
import { Download, Eye, FileText, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf, useViewPodPdf } from '../../hooks/useTransportPod'
import type { TransportPod } from '../../types/transportPod.type'
import { isPodFinalized } from '../../utils/transportPod.helpers'
import { tripAllowsPodFinalize } from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { GeneratePodPdfDialog } from './GeneratePodPdfDialog'
import { RegeneratePodPdfDialog } from './RegeneratePodPdfDialog'

interface PodPdfActionsProps {
  pod: TransportPod
  trip: TransportTrip
  orderId?: number
}

export function PodPdfActions({ pod, trip, orderId }: PodPdfActionsProps) {
  const [generateOpen, setGenerateOpen] = useState(false)
  const [regenerateOpen, setRegenerateOpen] = useState(false)
  const { mutate: downloadPdf, isPending: isDownloading } = useDownloadPodPdf()
  const { mutate: viewPdf, isPending: isViewing } = useViewPodPdf()

  const tripReady = tripAllowsPodFinalize(trip.status)
  const finalized = isPodFinalized(pod)
  const canGenerate = tripReady && finalized && !pod.pdf_generated
  const canRegenerate = tripReady && finalized && pod.pdf_generated
  const canOpen = pod.pdf_ready

  let blockedReason: string | null = null
  if (!finalized) {
    blockedReason = 'يتوفر ملف PDF النهائي بعد اعتماد إثبات التسليم.'
  } else if (!tripReady) {
    blockedReason = 'يتوفر ملف PDF النهائي بعد تسليم الرحلة أو إكمالها.'
  }

  return (
    <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-medium text-slate-800 flex items-center gap-2">
            <FileText className="h-4 w-4 text-navy-700" />
            ملف PDF النهائي
          </h3>
          {!pod.pdf_generated && (
            <p className="text-sm text-slate-500 mt-1">لم يتم توليد ملف إثبات التسليم بعد.</p>
          )}
          {pod.pdf_generated && (
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <div className="flex items-center gap-2 flex-wrap">
                <StatusBadge variant="success" label={pod.pdf_ready ? 'PDF جاهز' : 'تم التوليد'} />
                {pod.editable === false && <StatusBadge variant="neutral" label="مقفل" />}
              </div>
              <p>تاريخ التوليد: {formatTransportDateTime(pod.pdf_generated_at)}</p>
            </div>
          )}
          {blockedReason && !pod.pdf_ready && (
            <p className="text-sm text-amber-800 mt-2">{blockedReason}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
            {canOpen && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isViewing}
                  onClick={() => viewPdf({ tripId: trip.id, podNumber: pod.pod_number })}
                >
                  {isViewing ? (
                    <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  ) : (
                    <Eye className="h-4 w-4 ml-2" />
                  )}
                  عرض PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isDownloading}
                  onClick={() => downloadPdf({ tripId: trip.id, podNumber: pod.pod_number })}
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  ) : (
                    <Download className="h-4 w-4 ml-2" />
                  )}
                  تنزيل PDF
                </Button>
              </>
            )}
          </Can>

          <Can permission={TRANSPORT_POD_PERMISSIONS.generate}>
            {canGenerate && (
              <Button type="button" size="sm" onClick={() => setGenerateOpen(true)}>
                <FileText className="h-4 w-4 ml-2" />
                إنشاء PDF
              </Button>
            )}
            {canRegenerate && (
              <Button type="button" variant="secondary" size="sm" onClick={() => setRegenerateOpen(true)}>
                <RefreshCw className="h-4 w-4 ml-2" />
                إعادة توليد PDF
              </Button>
            )}
          </Can>
        </div>
      </div>

      {pod.pdf_generated && !pod.editable && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded px-3 py-2">
          تم قفل إثبات التسليم بعد توليد ملف PDF
        </p>
      )}

      <GeneratePodPdfDialog
        pod={pod}
        tripId={trip.id}
        orderId={orderId}
        open={generateOpen}
        onOpenChange={setGenerateOpen}
      />
      <RegeneratePodPdfDialog
        pod={pod}
        tripId={trip.id}
        orderId={orderId}
        open={regenerateOpen}
        onOpenChange={setRegenerateOpen}
      />
    </div>
  )
}
