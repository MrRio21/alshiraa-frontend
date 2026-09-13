import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2 } from 'lucide-react'
import {
  yardServiceRateSchema,
  type YardServiceRateFormInput,
} from '../schemas/yardServiceRate.schema'
import { useCreateYardServiceRate } from '../hooks/useCreateYardServiceRate'
import { useUpdateYardServiceRate } from '../hooks/useUpdateYardServiceRate'
import type {
  YardServiceRate,
  YardBillingUnit,
  CreateYardServiceRateInput,
  UpdateYardServiceRateInput,
} from '../types/yardServiceRate.type'
import { BILLING_UNIT_LABELS, getServiceRateName } from '../types/yardServiceRate.type'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

interface YardServiceRateModalProps {
  yardId?: number
  rate?: YardServiceRate | null
  mode?: 'create' | 'edit' | 'view'
  onClose: () => void
}

const billingUnits = Object.keys(BILLING_UNIT_LABELS) as YardBillingUnit[]

function createDefaults(yardId?: number): YardServiceRateFormInput {
  return {
    yard_id: yardId ?? 0,
    service_code: '',
    service_name_ar: '',
    service_name_en: '',
    billing_unit: 'day',
    rate: 0,
    is_active: true,
  }
}

function toFormValues(rate: YardServiceRate): YardServiceRateFormInput {
  return {
    yard_id: rate.yard_id,
    service_code: rate.service_code,
    service_name_ar: rate.service_name_ar,
    service_name_en: rate.service_name_en ?? '',
    billing_unit: rate.billing_unit,
    rate: rate.rate,
    currency_code: rate.currency_code,
    is_active: rate.is_active,
  }
}

function toPayload(data: YardServiceRateFormInput): CreateYardServiceRateInput {
  return {
    yard_id: data.yard_id,
    service_code: data.service_code,
    service_name_ar: data.service_name_ar,
    service_name_en: data.service_name_en || null,
    billing_unit: data.billing_unit,
    rate: data.rate,
    currency_code: data.currency_code || undefined,
    is_active: data.is_active ?? true,
  }
}

const toRequiredNum = (v: string) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v))

export function YardServiceRateModal({
  yardId,
  rate,
  mode = 'create',
  onClose,
}: YardServiceRateModalProps) {
  const isView = mode === 'view'
  const isEdit = mode === 'edit' && !!rate
  const { mutate: createRate, isPending: isCreating } = useCreateYardServiceRate()
  const { mutate: updateRate, isPending: isUpdating } = useUpdateYardServiceRate()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<YardServiceRateFormInput>({
    resolver: zodResolver(yardServiceRateSchema),
    defaultValues: createDefaults(yardId),
  })

  useEffect(() => {
    if (rate) {
      reset(toFormValues(rate))
    } else {
      reset(createDefaults(yardId))
    }
  }, [rate, yardId, reset])

  const onSubmit = (data: YardServiceRateFormInput) => {
    if (isView) return
    const payload = toPayload({ ...data, yard_id: yardId ?? data.yard_id })
    if (isEdit && rate) {
      updateRate(
        { id: rate.id, data: payload as UpdateYardServiceRateInput },
        { onSuccess: onClose }
      )
    } else {
      createRate(payload, { onSuccess: onClose })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-3 sm:mx-4 animate-slide-up max-h-[min(90vh,calc(100dvh-1.5rem))] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-base">
            {isView
              ? `تفاصيل: ${rate ? getServiceRateName(rate) : t('خدمة')}`
              : isEdit
                ? t('تعديل سعر خدمة')
                : t('إضافة سعر خدمة')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4 sm:p-6">
          <div className="space-y-2">
            <Label>
              
              {t('الساحة')} <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="yard_id"
              control={control}
              render={({ field }) => (
                <YardSelect
                  value={field.value || null}
                  onChange={(id) => field.onChange(id ?? 0)}
                  allowEmpty
                  disabled={isView || !!yardId}
                  activeOnly={false}
                />
              )}
            />
            {errors.yard_id && <p className="text-sm text-red-500">{errors.yard_id.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>
              
              {t('رمز الخدمة')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('service_code')} placeholder="daily_storage" dir="ltr" disabled={isView} />
            {errors.service_code && (
              <p className="text-sm text-red-500">{errors.service_code.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>
              
              {t('اسم الخدمة بالعربية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('service_name_ar')} placeholder={t('تخزين يومي')} disabled={isView} />
            {errors.service_name_ar && (
              <p className="text-sm text-red-500">{errors.service_name_ar.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t('اسم الخدمة بالإنجليزية')}</Label>
            <Input {...register('service_name_en')} placeholder="Daily Storage" dir="ltr" disabled={isView} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>
                
                {t('السعر')} <span className="text-red-500">*</span>
              </Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('rate', { setValueAs: toRequiredNum })}
                disabled={isView}
              />
              {errors.rate && <p className="text-sm text-red-500">{errors.rate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('وحدة الفوترة')}</Label>
              <select
                {...register('billing_unit')}
                className="w-full border rounded-md px-3 py-2 text-sm bg-background h-9"
                disabled={isView}
              >
                {billingUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {t(BILLING_UNIT_LABELS[unit])}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
            <input type="checkbox" {...register('is_active')} className="rounded" disabled={isView} />
            <span>{t('الخدمة نشطة')}</span>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              {isView ? t('إغلاق') : t('إلغاء')}
            </Button>
            {!isView && (
              <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[120px]">
                {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
                {isEdit ? t('حفظ التعديلات') : t('إضافة الخدمة')}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
