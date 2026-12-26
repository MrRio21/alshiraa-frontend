import { useEffect, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2 } from 'lucide-react'
import {
  yardServiceRateSchema,
  type YardServiceRateFormInput,
} from '../schemas/yardServiceRate.schema'
import { useCreateYardServiceRate } from '../hooks/useCreateYardServiceRate'
import { useUpdateYardServiceRate } from '../hooks/useUpdateYardServiceRate'
import type { YardServiceRate } from '../types/yardServiceRate.type'
import { getBillingUnitLabel, getServiceRateName } from '../types/yardServiceRate.type'
import { useYardServiceOptions } from '@/features/yard-services/hooks/useYardServices'
import { YardServiceModal } from '@/features/yard-services/components/YardServiceModal'
import { Can } from '@/components/shared/Can'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useCurrentYard } from '@/features/yards/hooks/useCurrentYard'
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

function createDefaults(yardId?: number): YardServiceRateFormInput {
  return { yard_id: yardId ?? 0, yard_service_id: 0, rate: 0, is_active: true }
}

function toFormValues(rate: YardServiceRate): YardServiceRateFormInput {
  return {
    yard_id: rate.yard_id,
    yard_service_id: rate.yard_service_id ?? 0,
    rate: Number(rate.rate),
    currency_code: rate.currency_code,
    is_active: rate.is_active,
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
  const { data: services = [], isLoading: servicesLoading } = useYardServiceOptions(!isView && !isEdit)
  const isPending = isCreating || isUpdating
  const { hasChoice } = useCurrentYard()
  const [creatingService, setCreatingService] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<YardServiceRateFormInput>({
    resolver: zodResolver(yardServiceRateSchema),
    defaultValues: createDefaults(yardId),
  })

  useEffect(() => {
    reset(rate ? toFormValues(rate) : createDefaults(yardId))
  }, [rate, yardId, reset])

  const selectedServiceId = useWatch({ control, name: 'yard_service_id' })
  const selectedService = services.find((s) => s.id === selectedServiceId)
  const unitLabel = rate
    ? getBillingUnitLabel(rate.service?.billing_unit ?? rate.billing_unit)
    : getBillingUnitLabel(selectedService?.billing_unit)

  const onSubmit = (data: YardServiceRateFormInput) => {
    if (isView) return
    const priceFields = {
      rate: data.rate,
      currency_code: data.currency_code || undefined,
      is_active: data.is_active ?? true,
    }

    if (isEdit && rate) {
      updateRate({ id: rate.id, data: priceFields }, { onSuccess: onClose })
    } else {
      createRate(
        { yard_id: yardId ?? data.yard_id, yard_service_id: data.yard_service_id, ...priceFields },
        { onSuccess: onClose }
      )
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
          {hasChoice && (
            <div className="space-y-2">
              <Label>
                {t('الساحة')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="yard_id"
                control={control}
                render={({ field }) => (
                  <YardSelect
                    label={t('الساحة')}
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                    disabled={isView || isEdit || !!yardId}
                    savedName={rate?.yard?.name || rate?.yard?.name_ar}
                  />
                )}
              />
              {errors.yard_id && <p className="text-sm text-red-500">{t(errors.yard_id.message ?? '')}</p>}
            </div>
          )}

          <div className="space-y-2">
            <Label>
              {t('الخدمة')} <span className="text-red-500">*</span>
            </Label>
            {isView || isEdit ? (
              <Input value={rate ? getServiceRateName(rate) : ''} disabled />
            ) : (
              <Controller
                name="yard_service_id"
                control={control}
                render={({ field }) => (
                  <select
                    ref={field.ref}
                    value={field.value}
                    onChange={(event) => field.onChange(Number(event.target.value) || 0)}
                    onBlur={field.onBlur}
                    className="input h-9 w-full"
                    disabled={servicesLoading}
                  >
                    <option value={0}>{servicesLoading ? t('جارٍ التحميل...') : t('اختر خدمة من الكتالوج')}</option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name} ({service.code})
                      </option>
                    ))}
                  </select>
                )}
              />
            )}
            {errors.yard_service_id && (
              <p className="text-sm text-red-500">{t(errors.yard_service_id.message ?? '')}</p>
            )}
            {!isView && !isEdit && (
              <Can permission="yard-services.store">
                <button
                  type="button"
                  onClick={() => setCreatingService(true)}
                  className="text-xs font-medium text-navy-700 hover:underline"
                >
                  {t('الخدمة غير موجودة؟ أضفها بسعرها هنا')}
                </button>
              </Can>
            )}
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
              {errors.rate && <p className="text-sm text-red-500">{t(errors.rate.message ?? '')}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('وحدة الفوترة')}</Label>
              <Input value={unitLabel} disabled />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
            <input type="checkbox" {...register('is_active')} className="rounded" disabled={isView} />
            <span>{t('السعر نشط')}</span>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              {isView ? t('إغلاق') : t('إلغاء')}
            </Button>
            {!isView && (
              <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[120px]">
                {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
                {isEdit ? t('حفظ التعديلات') : t('إضافة السعر')}
              </Button>
            )}
          </div>
        </form>
      </div>

      {creatingService && (
        <YardServiceModal
          onClose={() => setCreatingService(false)}
          onCreated={(service) => {
            if (service.is_active) setValue('yard_service_id', service.id, { shouldValidate: true })
            setValue('rate', Number(service.price ?? 0))
          }}
        />
      )}
    </div>
  )
}
