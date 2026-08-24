import { useState, type ReactNode } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useTransferShipmentStage } from '../../hooks/useClearanceWorkflow'
import type { OperationToEntryTransferInput } from '../../types/clearanceWorkflow.type'
import { formatShipmentNumber } from '../../utils/shipmentLabels'
import { hasBlNumber } from '../../utils/shipmentDetailPresentation'
import { usesContainers, isCurrentShipmentAssignee } from '../../utils/shipmentWorkflow'
import type { Shipment } from '../../types/shipment.type'
import { useAuthStore } from '@/store/authStore'

interface OperationToEntryTransferProps {
  shipment: Shipment
  enabled?: boolean
}

function ChecklistItem({
  complete,
  children,
}: {
  complete?: boolean
  children: ReactNode
}) {
  return (
    <li className="flex items-start gap-2 text-sm text-slate-700">
      <span
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
          complete
            ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
            : 'border-slate-300 bg-white text-transparent'
        }`}
        aria-hidden
      >
        <Check className="h-3 w-3" />
      </span>
      <span>{children}</span>
    </li>
  )
}

export function OperationToEntryTransfer({
  shipment,
  enabled = true,
}: OperationToEntryTransferProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const user = useAuthStore((state) => state.user)
  const isAssignee = isCurrentShipmentAssignee(shipment, user)

  const containerShipment = usesContainers(shipment.cargo_form)
  const hasBl = hasBlNumber(shipment)
  const hasContainers = (shipment.containers_count ?? 0) > 0

  const { mutate: transfer, isPending } = useTransferShipmentStage(shipment.id, {
    getSuccessMessage: (updated) => {
      const name = updated.current_assignee?.name?.trim()
      if (name) {
        return `تم إنهاء مرحلة العمليات وتحويل الشحنة إلى قسم الإدخال وتعيينها إلى ${name}`
      }
      return 'تم إنهاء مرحلة العمليات وتحويل الشحنة إلى قسم الإدخال بنجاح'
    },
  })

  if (!enabled || shipment.current_stage !== 'operation' || !isAssignee) {
    return null
  }

  const openConfirm = () => {
    if (isPending) return
    setConfirmOpen(true)
  }

  const submitTransfer = () => {
    if (isPending) return
    const payload: OperationToEntryTransferInput = { to_stage: 'entry' }
    transfer(payload, {
      onSuccess: () => setConfirmOpen(false),
    })
  }

  return (
    <Can permission="shipment-stages.transfer">
      <div className="space-y-4">
        <div>
          <h2 className="font-semibold text-slate-800">إنهاء مرحلة العمليات</h2>
          <p className="mt-2 text-sm text-slate-600">
            بعد التأكد من اكتمال بيانات الشحنة، سيقوم النظام بتحويلها إلى قسم الإدخال
            وتعيينها تلقائيًا إلى الموظف الأقل في عدد المعاملات الحالية.
          </p>
        </div>

        <ul className="space-y-2">
          <ChecklistItem complete>تم حفظ بيانات الشحنة</ChecklistItem>
          <ChecklistItem complete={hasBl}>
            تمت مراجعة بيانات البوليصة
            {!hasBl && (
              <span className="block text-amber-800 mt-1">رقم البوليصة غير موجود.</span>
            )}
          </ChecklistItem>
          {containerShipment && (
            <ChecklistItem complete={hasContainers}>
              تمت مراجعة الحاويات عند الانطباق
              {!hasContainers && (
                <span className="block text-slate-600 mt-1">
                  لا توجد حاويات مسجّلة حالياً — راجع الحاويات قبل التحويل.
                </span>
              )}
            </ChecklistItem>
          )}
          <ChecklistItem>المستندات الاختيارية لا تمنع التحويل</ChecklistItem>
        </ul>

        <Button
          type="button"
          className="btn-primary"
          disabled={isPending}
          onClick={openConfirm}
        >
          إنهاء العمليات وتحويل إلى الإدخال
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={(open) => !isPending && setConfirmOpen(open)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد إنهاء العمليات والتحويل إلى الإدخال</DialogTitle>
            <DialogDescription>
              سيتم تحويل الشحنة إلى قسم الإدخال، وسيقوم النظام تلقائيًا بتعيين الموظف
              الأقل في عدد المعاملات الحالية.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-slate-500">رقم المعاملة: </span>
              <span className="font-mono font-medium">{formatShipmentNumber(shipment)}</span>
            </p>
            <p>
              <span className="text-slate-500">المرحلة الحالية: </span>
              <span className="font-medium">العمليات</span>
            </p>
            <p>
              <span className="text-slate-500">الوجهة: </span>
              <span className="font-medium">الإدخال</span>
            </p>
            <p>
              <span className="text-slate-500">التعيين: </span>
              <span className="font-medium">تلقائي</span>
            </p>
            <p className="text-amber-800 bg-amber-50 border border-amber-100 rounded-md p-2">
              بعد التحويل تصبح بيانات التشغيل الأساسية والحاويات للقراءة فقط.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setConfirmOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              className="btn-primary"
              disabled={isPending}
              onClick={submitTransfer}
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جارٍ التحويل والتعيين...
                </>
              ) : (
                'تأكيد الإنهاء والتحويل'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Can>
  )
}
