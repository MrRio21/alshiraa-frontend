import { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { useConfirmExtension } from '../hooks/useContainerExtensions'
import type { ContainerExtensionRequest } from '../types/containerExtension.type'
import { formatCalendarDate, resolveReturnDueDate } from '../utils/dates'
import { pendingRequestItems } from '../utils/presentation'

export function ConfirmExtensionDialog({
  open,
  onOpenChange,
  shipmentId,
  request,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: number
  request: ContainerExtensionRequest
}) {
  const pending = useMemo(() => pendingRequestItems(request), [request])
  const [selected, setSelected] = useState<number[]>(() =>
    pending.map((item) => item.shipment_container_id)
  )
  const [confirmedUntil, setConfirmedUntil] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useConfirmExtension(shipmentId)

  const toggle = (id: number) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    )
  }

  const submit = () => {
    setFormError(null)
    if (selected.length === 0) {
      setFormError(t('اختر الحاويات التي شملها التأكيد'))
      return
    }
    if (!confirmedUntil) {
      setFormError(t('أدخل التاريخ الجديد المعتمد'))
      return
    }
    if (!file) {
      setFormError(t('أرفق ملف أو صورة تأكيد الوكيل'))
      return
    }
    mutate(
      {
        requestId: request.id,
        payload: {
          confirmed_until: confirmedUntil,
          container_ids: selected,
          confirmation_file: file,
        },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const fields = getValidationErrors(error)
          const first = fields ? Object.values(fields)[0]?.[0] : null
          setFormError(first || getErrorMessage(error, t('تعذر تأكيد التمديد')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('تأكيد التمديد')}</DialogTitle>
          <DialogDescription>
            {t('التاريخ المعتمد من الوكيل مستقل عن التاريخ المطلوب، ويُحدّث فقط للحاويات المحددة.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>{t('الحاويات التي شملها التأكيد')}</Label>
            <div className="mt-2 space-y-1.5">
              {pending.length === 0 ? (
                <p className="text-sm text-slate-500">{t('لا توجد حاويات بانتظار التأكيد في هذا الطلب.')}</p>
              ) : (
                pending.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selected.includes(item.shipment_container_id)}
                      onChange={() => toggle(item.shipment_container_id)}
                    />
                    <span>
                      <span className="font-mono font-semibold">
                        {item.container_number || `#${item.shipment_container_id}`}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {t('موعد الرجوع الحالي:')} {formatCalendarDate(resolveReturnDueDate(item))}
                      </span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <Label>{t('التاريخ الجديد المعتمد')}</Label>
            <input
              type="date"
              className="input mt-1 w-full py-2"
              value={confirmedUntil}
              onChange={(event) => setConfirmedUntil(event.target.value)}
            />
          </div>

          <div>
            <Label>{t('ملف / صورة تأكيد الوكيل')}</Label>
            <input
              type="file"
              accept="application/pdf,image/*"
              className="input mt-1 w-full py-2"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>

          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={submit} disabled={isPending || pending.length === 0}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('حفظ التأكيد')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
