import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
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
  YardPricingBasis,
  CreateYardServiceRateInput,
  UpdateYardServiceRateInput,
} from '../types/yardServiceRate.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface YardServiceRateModalProps {
  rate?: YardServiceRate | null
  onClose: () => void
}

const CREATE_DEFAULTS: YardServiceRateFormInput = {
  service_key: '',
  name_ar: '',
  name_en: '',
  amount: 0,
  pricing_basis: null,
  is_active: true,
}

function toFormValues(rate: YardServiceRate): YardServiceRateFormInput {
  return {
    service_key: rate.service_key,
    name_ar: rate.name_ar,
    name_en: rate.name_en ?? '',
    amount: rate.amount,
    pricing_basis: rate.pricing_basis,
    is_active: rate.is_active,
  }
}

function toPayload(data: YardServiceRateFormInput): CreateYardServiceRateInput {
  return {
    service_key: data.service_key,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    amount: data.amount,
    pricing_basis: (data.pricing_basis ?? null) as YardPricingBasis | null,
    is_active: data.is_active ?? true,
  }
}

const toOptionalInt = (v: string) => (v === '' ? null : Number(v))
const toRequiredNum = (v: string) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v))

export function YardServiceRateModal({ rate, onClose }: YardServiceRateModalProps) {
  const isEdit = !!rate
  const { mutate: createRate, isPending: isCreating } = useCreateYardServiceRate()
  const { mutate: updateRate, isPending: isUpdating } = useUpdateYardServiceRate()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<YardServiceRateFormInput>({
    resolver: zodResolver(yardServiceRateSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (rate) {
      reset(toFormValues(rate))
    } else {
      reset(CREATE_DEFAULTS)
    }
  }, [rate, reset])

  const onSubmit = (data: YardServiceRateFormInput) => {
    const payload = toPayload(data)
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" dir="rtl">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 animate-slide-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-base">
            {isEdit ? 'تعديل خدمة تسعير' : 'إضافة خدمة تسعير جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="space-y-2">
            <Label>
              مفتاح الخدمة (service_key) <span className="text-red-500">*</span>
            </Label>
            <Input {...register('service_key')} placeholder="daily_storage" dir="ltr" />
            {errors.service_key && (
              <p className="text-sm text-red-500">{errors.service_key.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>
              اسم الخدمة (عربي) <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_ar')} placeholder="رسوم التخزين اليومي" />
            {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>اسم الخدمة (إنجليزي)</Label>
            <Input {...register('name_en')} placeholder="Daily Storage" dir="ltr" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>
                السعر <span className="text-red-500">*</span>
              </Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('amount', { setValueAs: toRequiredNum })}
                placeholder="0.00"
              />
              {errors.amount && <p className="text-sm text-red-500">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>أساس التسعير</Label>
              <select
                {...register('pricing_basis', { setValueAs: toOptionalInt })}
                className="w-full border rounded-md px-3 py-2 text-sm bg-background h-9"
              >
                <option value="">— بدون —</option>
                <option value="0">يومي</option>
                <option value="1">ساعي</option>
                <option value="2">مقطوع</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
            <input type="checkbox" {...register('is_active')} className="rounded" />
            <span>الخدمة نشطة</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-[120px]">
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEdit ? 'حفظ التعديلات' : 'إضافة الخدمة'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
