import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2 } from 'lucide-react'
import { yardSlotSchema, type YardSlotFormInput } from '../schemas/yard.schema'
import { useCreateYardSlot } from '../hooks/useCreateYardSlot'
import { useUpdateYardSlot } from '../hooks/useUpdateYardSlot'
import type { YardSlot, CreateYardSlotInput, UpdateYardSlotInput } from '../types/yardSlot.type'
import {
  YARD_SLOT_STATUSES,
  YARD_SLOT_STATUS_LABELS,
  getSlotLayoutLabel,
} from '../types/yardSlot.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

interface YardSlotModalProps {
  yardId: number
  slot?: YardSlot | null
  mode?: 'create' | 'edit' | 'view'
  onClose: () => void
}

const CREATE_DEFAULTS: YardSlotFormInput = {
  slot_code: '',
  slot_type: '',
  zone: '',
  row: '',
  column: '',
  slot_number: '',
  capacity_units: 1,
  status: 'available',
  notes: '',
}

function toFormValues(slot: YardSlot): YardSlotFormInput {
  return {
    slot_code: slot.slot_code,
    slot_type: slot.slot_type ?? '',
    zone: slot.zone ?? '',
    row: slot.row ?? '',
    column: slot.column ?? '',
    slot_number: slot.slot_number ?? '',
    capacity_units: slot.capacity_units,
    status: slot.status,
    notes: slot.notes ?? '',
  }
}

function toPayload(data: YardSlotFormInput): CreateYardSlotInput {
  return {
    slot_code: data.slot_code,
    slot_type: data.slot_type || null,
    zone: data.zone || null,
    row: data.row || null,
    column: data.column || null,
    slot_number: data.slot_number || null,
    capacity_units: data.capacity_units ?? null,
    status: data.status,
    notes: data.notes || null,
  }
}

export function YardSlotModal({ yardId, slot, mode = 'create', onClose }: YardSlotModalProps) {
  const isView = mode === 'view'
  const isEdit = mode === 'edit' && !!slot
  const { mutate: createSlot, isPending: isCreating } = useCreateYardSlot(yardId)
  const { mutate: updateSlot, isPending: isUpdating } = useUpdateYardSlot(yardId)
  const isPending = isCreating || isUpdating
  // The zone sets these; the server refuses to change the code here.
  const fromZone = slot?.yard_zone_id != null

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<YardSlotFormInput>({
    resolver: zodResolver(yardSlotSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (slot) {
      reset(toFormValues(slot))
    } else {
      reset(CREATE_DEFAULTS)
    }
  }, [slot, reset])

  const onSubmit = (data: YardSlotFormInput) => {
    if (isView) return
    const payload = toPayload(data)
    if (isEdit && slot) {
      updateSlot(
        { id: slot.id, data: payload as UpdateYardSlotInput },
        { onSuccess: onClose },
      )
    } else {
      createSlot(payload, { onSuccess: onClose })
    }
  }

  const title = isView ? t('تفاصيل الموقع') : isEdit ? t('تعديل موقع تخزين') : t('إضافة موقع تخزين')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-3 sm:mx-4 animate-slide-up max-h-[min(90vh,calc(100dvh-1.5rem))] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 border-b border-slate-100 sticky top-0 bg-white">
          <h2 className="font-semibold text-slate-800 text-base">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>
                
                {t('رمز الموقع')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('slot_code')} placeholder="A-01" dir="ltr" disabled={isView} readOnly={fromZone} />
              {fromZone && <p className="text-xs text-slate-500">{t('الكود تابع للمنطقة ويتغير من تعديل المنطقة.')}</p>}
              {errors.slot_code && (
                <p className="text-sm text-red-500">{errors.slot_code.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>{t('نوع الموقع')}</Label>
              <Input {...register('slot_type')} placeholder={t('حاوية / بضاعة')} disabled={isView} />
            </div>
            <div className="space-y-2">
              <Label>{t('المنطقة')}</Label>
              <Input {...register('zone')} placeholder="A" dir="ltr" disabled={isView} readOnly={fromZone} />
            </div>
            <div className="space-y-2">
              <Label>{t('الصف')}</Label>
              <Input {...register('row')} placeholder="1" dir="ltr" disabled={isView} />
            </div>
            <div className="space-y-2">
              <Label>{t('العمود')}</Label>
              <Input {...register('column')} placeholder="1" dir="ltr" disabled={isView} />
            </div>
            <div className="space-y-2">
              <Label>{t('رقم الموقع')}</Label>
              <Input {...register('slot_number')} placeholder="A-1-1" dir="ltr" disabled={isView} readOnly={fromZone} />
            </div>
            <div className="space-y-2">
              <Label>{t('سعة الوحدات')}</Label>
              <Input
                type="number"
                min={1}
                {...register('capacity_units', {
                  setValueAs: (v) => (v === '' || v === null ? null : Number(v)),
                })}
                placeholder="1"
                disabled={isView}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>{t('الحالة')}</Label>
              <select
                {...register('status')}
                className="input w-full"
                disabled={isView}
              >
                {YARD_SLOT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(YARD_SLOT_STATUS_LABELS[status])}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>{t('ملاحظات')}</Label>
              <Input {...register('notes')} disabled={isView} />
            </div>
          </div>

          {isView && slot && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500 space-y-1">
              {getSlotLayoutLabel(slot) && <p>{t('التخطيط:')} {getSlotLayoutLabel(slot)}</p>}
              {slot.active_entry_id != null && (
                <p>{t('مرتبط حالياً بسجل دخول نشط (مرجع داخلي للعرض فقط)')}</p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              {isView ? t('إغلاق') : t('إلغاء')}
            </Button>
            {!isView && (
              <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[120px]">
                {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
                {isEdit ? t('حفظ التعديلات') : t('إضافة موقع')}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
