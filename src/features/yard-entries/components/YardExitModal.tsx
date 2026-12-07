import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2, LogOut } from 'lucide-react'
import { yardExitSchema, type YardExitFormInput } from '../schemas/yardExit.schema'
import { useCreateYardExit } from '../hooks/useCreateYardExit'
import { useUpdateYardExit } from '../hooks/useUpdateYardExit'
import type { YardExit, CreateYardExitInput, UpdateYardExitInput } from '../types/yardExit.type'
import type { YardEntry } from '../types/yardEntry.type'
import { getEntryCargoLabel, getEntrySlot, getEntryYardName } from '../types/yardEntry.type'
import { emptyToNull, formatYardDateTime, formatYardStayDuration, localInputToIso, toDateTimeLocalValue } from '../utils/yardStay'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

interface YardExitModalProps {
  entryId: number
  yardId?: number
  entry?: YardEntry | null
  existingExit?: YardExit | null
  onClose: () => void
}

const CREATE_DEFAULTS: YardExitFormInput = {
  condition_on_exit: '',
  inspection_notes: '',
  services_amount: null,
  storage_amount: null,
}

function toFormValues(exit: YardExit): YardExitFormInput {
  return {
    exited_at: toDateTimeLocalValue(exit.exited_at),
    free_days_used: exit.free_days_used,
    storage_amount: exit.storage_amount,
    services_amount: exit.services_amount,
    extra_fees: exit.extra_fees,
    condition_on_exit: exit.condition_on_exit ?? '',
    inspection_notes: exit.inspection_notes ?? '',
    released_to_name: exit.released_to_name || exit.receiver_name || '',
    released_to_phone: exit.released_to_phone || exit.receiver_phone || '',
    notes: exit.notes ?? '',
  }
}

const toOptionalNum = (v: string) => (v === '' || v === null ? null : Number(v))

export function YardExitModal({ entryId, yardId, entry, existingExit, onClose }: YardExitModalProps) {
  const isEdit = !!existingExit
  const { mutate: createExit, isPending: isCreating } = useCreateYardExit(entryId, yardId)
  const { mutate: updateExit, isPending: isUpdating } = useUpdateYardExit(entryId)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<YardExitFormInput>({
    resolver: zodResolver(yardExitSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (existingExit) {
      reset(toFormValues(existingExit))
    } else {
      reset(CREATE_DEFAULTS)
    }
  }, [existingExit, reset])

  const onSubmit = (data: YardExitFormInput) => {
    const payload: CreateYardExitInput = {
      exited_at: localInputToIso(data.exited_at) ?? undefined,
      free_days_used: data.free_days_used ?? null,
      storage_amount: data.storage_amount ?? null,
      services_amount: data.services_amount ?? null,
      extra_fees: data.extra_fees ?? null,
      condition_on_exit: emptyToNull(data.condition_on_exit),
      inspection_notes: emptyToNull(data.inspection_notes),
      released_to_name: emptyToNull(data.released_to_name),
      released_to_phone: emptyToNull(data.released_to_phone),
      receiver_name: emptyToNull(data.released_to_name),
      receiver_phone: emptyToNull(data.released_to_phone),
      notes: emptyToNull(data.notes),
    }

    if (isEdit) {
      updateExit(payload as UpdateYardExitInput, { onSuccess: onClose })
    } else {
      createExit(payload, { onSuccess: onClose })
    }
  }

  const slot = entry ? getEntrySlot(entry) : undefined

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl mx-3 sm:mx-4 animate-slide-up max-h-[min(90vh,calc(100dvh-1.5rem))] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 border-b border-slate-100 sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800 text-base">
              {isEdit ? t('تعديل بيانات الخروج') : t('تسجيل خروج من الساحة')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4 sm:p-6">
          {entry && (
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-4 text-sm space-y-1.5">
              <p className="font-medium text-slate-800">{t('سياق السجل قبل الخروج')}</p>
              <p>{t('الساحة:')} {getEntryYardName(entry)}</p>
              <p>
                
                {t('رقم الدخول:')} <span dir="ltr">{entry.entry_number}</span>
              </p>
              <p>{t('وقت الدخول:')} {formatYardDateTime(entry.entered_at)}</p>
              <p>{t('المدة الحالية:')} {formatYardStayDuration(entry.entered_at)}</p>
              <p>{t('الحاوية / الحمولة:')} {getEntryCargoLabel(entry)}</p>
              <p>{t('الموقع:')} {slot?.slot_code ?? '—'}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t('وقت الخروج')}</Label>
              <Input type="datetime-local" {...register('exited_at')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('أيام مجانية مستخدمة')}</Label>
              <Input
                type="number"
                min={0}
                {...register('free_days_used', { setValueAs: toOptionalNum })}
                placeholder={t('يحسبه النظام إن تُرك فارغاً')}
              />
              {errors.free_days_used && (
                <p className="text-sm text-red-500">{errors.free_days_used.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>{t('رسوم التخزين')}</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('storage_amount', { setValueAs: toOptionalNum })}
                placeholder={t('تلقائي')}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('رسوم الخدمات')}</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('services_amount', { setValueAs: toOptionalNum })}
                placeholder={t('تلقائي')}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('رسوم إضافية')}</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('extra_fees', { setValueAs: toOptionalNum })}
                placeholder="0.00"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t('اترك رسوم التخزين والخدمات فارغة ليحسبها النظام: التخزين من سعر الإدخال أو سعر التخزين اليومي للساحة بعد الأيام المجانية، والخدمات من خدمات الإدخال مع رسوم المناولة. الإجمالي = التخزين + الخدمات + الرسوم الإضافية.')}
          </p>

          <div className="space-y-2">
            <Label>{t('حالة الحمولة عند الخروج')}</Label>
            <Input {...register('condition_on_exit')} placeholder={t('سليم / تالف...')} />
          </div>
          <div className="space-y-2">
            <Label>{t('ملاحظات المعاينة عند الخروج')}</Label>
            <textarea
              {...register('inspection_notes')}
              rows={2}
              className="w-full border rounded-md px-3 py-2 text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t('اسم المستلم')}</Label>
              <Input {...register('released_to_name')} />
            </div>
            <div className="space-y-2">
              <Label>{t('هاتف المستلم')}</Label>
              <Input {...register('released_to_phone')} dir="ltr" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('ملاحظات')}</Label>
            <textarea
              {...register('notes')}
              rows={2}
              className="w-full border rounded-md px-3 py-2 text-sm resize-none"
            />
          </div>

          <p className="text-xs text-slate-400">
            
            {t('القيم النهائية لأيام التخزين والمبالغ تأتي من استجابة النظام بعد الحفظ.')}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[140px]">
              {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              {isEdit ? t('حفظ التعديلات') : t('تسجيل الخروج')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
