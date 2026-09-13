import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { useGeneratePodPdf } from '../../hooks/useTransportPod'
import type { TransportPod } from '../../types/transportPod.type'
import { podContainerNumber } from '../../utils/transportPod.helpers'
import { t } from '@/i18n/t'

interface GeneratePodPdfDialogProps {
  pod: TransportPod
  tripId: number
  orderId?: number
  shipmentContainerId?: number | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GeneratePodPdfDialog({
  pod,
  tripId,
  orderId,
  shipmentContainerId,
  open,
  onOpenChange,
}: GeneratePodPdfDialogProps) {
  const { mutate, isPending } = useGeneratePodPdf()
  const containerNumber = podContainerNumber(pod)

  const handleConfirm = () => {
    mutate(
      {
        tripId,
        orderId,
        shipmentContainerId: shipmentContainerId ?? pod.shipment_container_id,
      },
      {
        onSuccess: () => onOpenChange(false),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('تنزيل POD')}</DialogTitle>
          <DialogDescription className="text-start leading-relaxed">
            
            {t('سيتم تجهيز ملف PDF من أحدث بيانات إثبات التسليم. يمكن تعديل الإثبات بعد التنزيل وإعادة التنزيل لاحقاً.')}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm space-y-1">
          <p>
            POD{' '}
            <span dir="ltr" className="font-mono">
              {pod.pod_number}
            </span>
          </p>
          {containerNumber ? (
            <p>
              
              {t('الحاوية')}{' '}
              <span dir="ltr" className="font-mono">
                {containerNumber}
              </span>
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            
            {t('تراجع')}
          </Button>
          <Button type="button" disabled={isPending} onClick={handleConfirm}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin ms-2" />
                
                {t('جارٍ التجهيز...')}
              </>
            ) : (
              t('تنزيل POD')
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
