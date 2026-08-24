import { useState } from 'react'
import { Download, FileText, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { useDownloadPodPdf } from '../../hooks/useTransportPod'
import type { TransportPod } from '../../types/transportPod.type'
import { GeneratePodPdfDialog } from './GeneratePodPdfDialog'
import { RegeneratePodPdfDialog } from './RegeneratePodPdfDialog'

interface PodPdfActionsProps {
  pod: TransportPod
  tripId: number
  orderId?: number
}

export function PodPdfActions({ pod, tripId, orderId }: PodPdfActionsProps) {
  const [generateOpen, setGenerateOpen] = useState(false)
  const [regenerateOpen, setRegenerateOpen] = useState(false)
  const { mutate: downloadPdf, isPending: isDownloading } = useDownloadPodPdf()

  return (
    <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-medium text-slate-800 flex items-center gap-2">
            <FileText className="h-4 w-4 text-navy-700" />
            ملف PDF
          </h3>
          {!pod.pdf_generated && (
            <p className="text-sm text-slate-500 mt-1">لم يتم توليد ملف إثبات التسليم بعد.</p>
          )}
          {pod.pdf_generated && (
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <div className="flex items-center gap-2 flex-wrap">
                <StatusBadge variant="success" label="تم التوليد" />
                {pod.editable === false && (
                  <StatusBadge variant="neutral" label="مقفل" />
                )}
              </div>
              <p>تاريخ التوليد: {formatTransportDateTime(pod.pdf_generated_at)}</p>
              {pod.updated_by_user?.name && pod.pdf_generated && (
                <p>آخر تحديث PDF: {pod.updated_by_user.name}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Can permission={TRANSPORT_POD_PERMISSIONS.download}>
            {pod.pdf_ready && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDownloading}
                onClick={() => downloadPdf({ tripId, podNumber: pod.pod_number })}
              >
                {isDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                ) : (
                  <Download className="h-4 w-4 ml-2" />
                )}
                تحميل ملف POD
              </Button>
            )}
          </Can>

          <Can permission={TRANSPORT_POD_PERMISSIONS.generate}>
            {pod.editable && !pod.pdf_generated && (
              <Button type="button" size="sm" onClick={() => setGenerateOpen(true)}>
                <FileText className="h-4 w-4 ml-2" />
                توليد ملف PDF
              </Button>
            )}
            {pod.pdf_generated && (
              <Button type="button" variant="secondary" size="sm" onClick={() => setRegenerateOpen(true)}>
                <RefreshCw className="h-4 w-4 ml-2" />
                إعادة توليد ملف PDF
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
        tripId={tripId}
        orderId={orderId}
        open={generateOpen}
        onOpenChange={setGenerateOpen}
      />
      <RegeneratePodPdfDialog
        pod={pod}
        tripId={tripId}
        orderId={orderId}
        open={regenerateOpen}
        onOpenChange={setRegenerateOpen}
      />
    </div>
  )
}
