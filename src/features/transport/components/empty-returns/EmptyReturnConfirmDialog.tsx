import { useState } from 'react'
import { Loader2, Paperclip, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { PlaceSelect } from '@/features/places/components/PlaceSelect'
import { CarrierSelect } from '../shared/CarrierSelect'
import { TransportTripFleetAssignment } from '../trips/TransportTripFleetAssignment'
import {
  useConfirmEmptyReturn,
  useUndoEmptyReturn,
  useUpdateEmptyReturn,
} from '../../hooks/useTransportEmptyReturns'
import {
  EMPTY_RETURN_PROOF_ACCEPT,
  type TransportEmptyReturnRow,
} from '../../types/transportEmptyReturn.type'
import { t } from '@/i18n/t'

function todayInput(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function firstError(error: unknown): string | null {
  const errors = getValidationErrors(error)
  if (!errors) return null
  const first = Object.values(errors)[0]
  return Array.isArray(first) ? (first[0] ?? null) : null
}

/** Who moved the empty when the client does not pay for it (logged only). */
type MovedBy = 'other' | 'company' | 'carrier'

const SEGMENT =
  'flex-1 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors ring-1 ring-inset'
const SEGMENT_ON = 'bg-navy-700 text-white ring-navy-700'
const SEGMENT_OFF = 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'

interface EmptyReturnConfirmDialogProps {
  row: TransportEmptyReturnRow
  /** `confirm` — handed back without a trip of ours; `edit` — correct a recorded return. */
  mode: 'confirm' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EmptyReturnConfirmDialog({ row, mode, open, onOpenChange }: EmptyReturnConfirmDialogProps) {
  const today = todayInput()
  const [returnedOn, setReturnedOn] = useState(
    mode === 'edit' ? (row.confirmation?.returned_on ?? today) : today
  )
  const [notes, setNotes] = useState(mode === 'edit' ? (row.confirmation?.notes ?? '') : '')
  const [file, setFile] = useState<File | null>(null)
  const [movedBy, setMovedBy] = useState<MovedBy>('other')
  const [fromPlaceId, setFromPlaceId] = useState<number | null>(null)
  const [toPlaceId, setToPlaceId] = useState<number | null>(null)
  const [driverId, setDriverId] = useState<number | null>(null)
  const [vehicleId, setVehicleId] = useState<number | null>(null)
  const [carrierId, setCarrierId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const confirm = useConfirmEmptyReturn()
  const update = useUpdateEmptyReturn()
  const pending = confirm.isPending || update.isPending
  const minDate = row.delivered_at ? row.delivered_at.slice(0, 10) : undefined

  function submit() {
    if (!returnedOn) {
      setFormError(t('حدد تاريخ الإرجاع'))
      return
    }
    setFormError(null)
    const options = {
      onSuccess: () => onOpenChange(false),
      onError: (error: unknown) => setFormError(firstError(error)),
    }

    if (mode === 'edit') {
      update.mutate({ id: row.id, data: { returned_on: returnedOn, notes: notes.trim() || null } }, options)
      return
    }

    confirm.mutate(
      {
        id: row.id,
        data: {
          returned_on: returnedOn,
          notes: notes.trim() || null,
          proof_file: file,
          from_place_id: fromPlaceId,
          to_place_id: toPlaceId,
          driver_id: movedBy === 'company' ? driverId : null,
          vehicle_id: movedBy === 'company' ? vehicleId : null,
          carrier_id: movedBy === 'carrier' ? carrierId : null,
        },
      },
      options
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{mode === 'edit' ? t('تعديل بيانات الإرجاع') : t('تأكيد إرجاع الفارغ بدون رحلة')}</DialogTitle>
          <DialogDescription>
            {t('الحاوية')}{' '}
            <span dir="ltr" className="font-mono font-semibold text-slate-700">
              {row.container_number}
            </span>
            {mode === 'confirm'
              ? ` — ${t('عندما لا يكون نقل الفارغ على حساب العميل: لا تُنشأ رحلة ولا يُحتسب سعر، ويُسجَّل النقل للمعلومة فقط.')}`
              : null}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`returned-on-${row.id}`}>{t('تاريخ الإرجاع')}</Label>
            <Input
              id={`returned-on-${row.id}`}
              type="date"
              value={returnedOn}
              min={minDate}
              max={today}
              onChange={(event) => setReturnedOn(event.target.value)}
            />
          </div>

          {mode === 'confirm' ? (
            <div className="space-y-3 rounded-xl border border-slate-200 p-3">
              <p className="text-[12.5px] font-semibold text-slate-700">{t('من نقل الفارغ؟ (للتسجيل فقط)')}</p>
              <div className="flex gap-2">
                {(
                  [
                    ['other', t('العميل / جهة أخرى')],
                    ['company', t('سائق الشركة')],
                    ['carrier', t('ناقل خارجي')],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={cn(SEGMENT, movedBy === value ? SEGMENT_ON : SEGMENT_OFF)}
                    onClick={() => setMovedBy(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {movedBy === 'company' ? (
                <TransportTripFleetAssignment
                  driverId={driverId}
                  vehicleId={vehicleId}
                  onDriverChange={setDriverId}
                  onVehicleChange={setVehicleId}
                  standalone
                  dense
                />
              ) : null}
              {movedBy === 'carrier' ? <CarrierSelect value={carrierId} onChange={setCarrierId} /> : null}
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t('من (اختياري)')}</Label>
                  <PlaceSelect value={fromPlaceId} onChange={setFromPlaceId} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('إلى (اختياري)')}</Label>
                  <PlaceSelect value={toPlaceId} onChange={setToPlaceId} />
                </div>
              </div>
            </div>
          ) : null}

          {mode === 'confirm' ? (
            <div className="space-y-1.5">
              <Label>{t('إثبات الإرجاع (اختياري)')}</Label>
              {file ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[13px]">
                  <span className="truncate text-slate-700">{file.name}</span>
                  <button
                    type="button"
                    className="text-slate-400 hover:text-slate-600"
                    onClick={() => setFile(null)}
                    aria-label={t('إزالة الملف')}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2.5 text-[13px] text-slate-600 hover:bg-slate-50">
                  <Paperclip className="h-4 w-4" />
                  {t('إيميل الرجوع (.eml / .msg) أو PDF أو صورة')}
                  <input
                    type="file"
                    accept={EMPTY_RETURN_PROOF_ACCEPT}
                    className="hidden"
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  />
                </label>
              )}
              <p className="text-[11.5px] text-slate-500">{t('يمكن رفعه لاحقاً من صفحة الفوارغ.')}</p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={`return-notes-${row.id}`}>{t('ملاحظات')}</Label>
            <textarea
              id={`return-notes-${row.id}`}
              className="input min-h-[64px]"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t('اختياري')}
            />
          </div>

          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={submit} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === 'edit' ? t('حفظ') : t('تأكيد الإرجاع')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function EmptyReturnUndoDialog({
  row,
  open,
  onOpenChange,
}: {
  row: TransportEmptyReturnRow
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = useState('')
  const { mutate, isPending } = useUndoEmptyReturn()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{t('إلغاء تأكيد الإرجاع')}</DialogTitle>
          <DialogDescription>
            {t('ترجع الحاوية')}{' '}
            <span dir="ltr" className="font-mono font-semibold text-slate-700">
              {row.container_number}
            </span>{' '}
            {t('إلى "بانتظار الإرجاع" ويُحذف الإثبات المرفق. يُسجَّل الإلغاء في سجل التدقيق.')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor={`undo-reason-${row.id}`}>{t('السبب')}</Label>
          <textarea
            id={`undo-reason-${row.id}`}
            className="input min-h-[64px]"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            {t('رجوع')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() =>
              mutate({ id: row.id, reason: reason.trim() || null }, { onSuccess: () => onOpenChange(false) })
            }
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('إلغاء التأكيد')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
