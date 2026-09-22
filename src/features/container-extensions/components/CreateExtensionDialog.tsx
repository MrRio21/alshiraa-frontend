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
import { useCreateExtensionRequest } from '../hooks/useContainerExtensions'
import type { ContainerExtensionContainer } from '../types/containerExtension.type'
import { formatCalendarDate, resolveReturnDueDate } from '../utils/dates'
import { isContainerEligibleForExtension } from '../utils/presentation'

export function CreateExtensionDialog({
  open,
  onOpenChange,
  shipmentId,
  containers,
  initialSelectedIds,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: number
  containers: ContainerExtensionContainer[]
  initialSelectedIds: number[]
}) {
  const eligible = useMemo(
    () => containers.filter(isContainerEligibleForExtension),
    [containers]
  )
  const [selected, setSelected] = useState<number[]>(initialSelectedIds)
  const [requestedUntil, setRequestedUntil] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useCreateExtensionRequest(shipmentId)

  const toggle = (id: number) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    )
  }

  const submit = () => {
    setFormError(null)
    if (selected.length === 0) {
      setFormError(t('اختر حاوية واحدة على الأقل'))
      return
    }
    if (!requestedUntil) {
      setFormError(t('أدخل التمديد المطلوب حتى'))
      return
    }
    mutate(
      {
        container_ids: selected,
        requested_until: requestedUntil,
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const fields = getValidationErrors(error)
          const first = fields ? Object.values(fields)[0]?.[0] : null
          setFormError(first || getErrorMessage(error, t('تعذر إنشاء طلب التمديد')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('طلب تمديد')}</DialogTitle>
          <DialogDescription>
            {t('التاريخ المطلوب يُرسل للوكيل ولا يغيّر موعد الرجوع المعتمد حتى يتم التأكيد.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>{t('الحاويات المحددة')}</Label>
            <div className="mt-2 space-y-1.5">
              {eligible.length === 0 ? (
                <p className="text-sm text-slate-500">{t('لا توجد حاويات مؤهلة لطلب التمديد.')}</p>
              ) : (
                eligible.map((container) => (
                  <label
                    key={container.id}
                    className="flex items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selected.includes(container.id)}
                      onChange={() => toggle(container.id)}
                    />
                    <span>
                      <span className="font-mono font-semibold">{container.container_number || `#${container.id}`}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {t('موعد الرجوع المعتمد:')} {formatCalendarDate(resolveReturnDueDate(container))}
                      </span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="extension-requested-until">{t('التمديد المطلوب حتى')}</Label>
            <input
              id="extension-requested-until"
              type="date"
              className="input mt-1 w-full py-2"
              value={requestedUntil}
              onChange={(event) => setRequestedUntil(event.target.value)}
            />
          </div>

          <div>
            <Label>{t('ملاحظات')}</Label>
            <textarea
              className="input mt-1 min-h-[72px] w-full py-2"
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
          <Button type="button" onClick={submit} disabled={isPending || eligible.length === 0}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('إرسال الطلب')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
