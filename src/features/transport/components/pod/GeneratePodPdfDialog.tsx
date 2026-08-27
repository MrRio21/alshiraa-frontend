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

interface GeneratePodPdfDialogProps {
  pod: TransportPod
  tripId: number
  orderId?: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GeneratePodPdfDialog({
  pod,
  tripId,
  orderId,
  open,
  onOpenChange,
}: GeneratePodPdfDialogProps) {
  const { mutate, isPending } = useGeneratePodPdf()

  const handleConfirm = () => {
    mutate(
      { tripId, orderId },
      {
        onSuccess: () => onOpenChange(false),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>إنشاء PDF</DialogTitle>
          <DialogDescription className="text-right leading-relaxed">
            سيتم توليد ملف PDF النهائي من الخادم وقفل إثبات التسليم. لن يمكن تعديل بياناته أو أدلته بعد ذلك.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          POD{' '}
          <span dir="ltr" className="font-mono">
            {pod.pod_number}
          </span>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            تراجع
          </Button>
          <Button type="button" disabled={isPending} onClick={handleConfirm}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
                جارٍ التوليد...
              </>
            ) : (
              'إنشاء PDF'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
