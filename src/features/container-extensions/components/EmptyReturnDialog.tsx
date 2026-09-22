import { useState } from 'react'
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
import { useConfirmEmptyReturn } from '../hooks/useContainerExtensions'
import { todayDateOnly } from '../utils/dates'

export function EmptyReturnDialog({
  open,
  onOpenChange,
  shipmentId,
  containerId,
  containerNumber,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: number
  containerId: number
  containerNumber?: string | null
}) {
  const [returnedOn, setReturnedOn] = useState(todayDateOnly())
  const [file, setFile] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useConfirmEmptyReturn(shipmentId)

  const submit = () => {
    setFormError(null)
    if (!returnedOn) {
      setFormError(t('أدخل تاريخ الرجوع الفعلي'))
      return
    }
    mutate(
      {
        containerId,
        payload: {
          returned_on: returnedOn,
          confirmation_file: file,
          notes: notes.trim() || null,
        },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const fields = getValidationErrors(error)
          const first = fields ? Object.values(fields)[0]?.[0] : null
          setFormError(first || getErrorMessage(error, t('تعذر تأكيد رجوع الحاوية')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('تأكيد رجوع الحاوية')}</DialogTitle>
          <DialogDescription>
            {containerNumber
              ? `${t('الحاوية')} ${containerNumber}`
              : t('هذا تأكيد رجوع الحاوية الفارغة، وليس تسليم العميل.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="empty-return-date">{t('تاريخ الرجوع الفعلي')}</Label>
            <input
              id="empty-return-date"
              type="date"
              className="input mt-1 w-full py-2"
              value={returnedOn}
              max={todayDateOnly()}
              onChange={(event) => setReturnedOn(event.target.value)}
            />
          </div>
          <div>
            <Label>{t('إثبات الرجوع')}</Label>
            <input
              type="file"
              accept="application/pdf,image/*"
              className="input mt-1 w-full py-2"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <p className="mt-1 text-[11px] text-slate-500">{t('اختياري')}</p>
          </div>
          <div>
            <Label>{t('ملاحظات')}</Label>
            <textarea
              className="input mt-1 min-h-[64px] w-full py-2"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={submit} disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('تأكيد الرجوع')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
