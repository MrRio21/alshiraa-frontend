import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2, Lock } from 'lucide-react'
import { useCreateYardService, useUpdateYardService } from '../hooks/useYardServices'
import type { YardServiceItem } from '../types/yardService.type'
import {
  BILLING_UNITS,
  BILLING_UNIT_LABELS,
} from '@/features/yard-service-rates/types/yardServiceRate.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

const schema = z.object({
  code: z
    .string()
    .max(100)
    .regex(/^[a-z0-9_]*$/, 'حروف إنجليزية صغيرة وأرقام وشرطة سفلية فقط'),
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  billing_unit: z.enum(['fixed', 'day', 'unit', 'ton', 'hour']),
  price: z.number({ message: 'أدخل سعر الخدمة' }).min(0, 'أدخل سعر الخدمة').nullable(),
  description: z.string().max(2000).optional().or(z.literal('')),
  is_active: z.boolean(),
  is_system: z.boolean(),
}).refine((data) => data.is_system || data.price !== null, { path: ['price'], message: 'أدخل سعر الخدمة' })

type FormInput = z.infer<typeof schema>

const DEFAULTS: FormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  billing_unit: 'fixed',
  price: null,
  description: '',
  is_active: true,
  is_system: false,
}

interface YardServiceModalProps {
  service?: YardServiceItem | null
  onClose: () => void
  onCreated?: (service: YardServiceItem) => void
}

export function YardServiceModal({ service, onClose, onCreated }: YardServiceModalProps) {
  const isEdit = !!service
  const isSystem = !!service?.is_system
  const { mutate: create, isPending: isCreating } = useCreateYardService()
  const { mutate: update, isPending: isUpdating } = useUpdateYardService()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput>({ resolver: zodResolver(schema), defaultValues: DEFAULTS })

  useEffect(() => {
    reset(
      service
        ? {
            code: service.code,
            name_ar: service.name_ar,
            name_en: service.name_en ?? '',
            billing_unit: service.billing_unit,
            price: service.price == null ? null : Number(service.price),
            description: service.description ?? '',
            is_active: service.is_active,
            is_system: service.is_system,
          }
        : DEFAULTS
    )
  }, [service, reset])

  const onSubmit = (data: FormInput) => {
    const payload = {
      name_ar: data.name_ar,
      name_en: data.name_en || null,
      description: data.description || null,
      price: data.price,
      // Core services keep their code, unit and active state.
      ...(isSystem ? {} : { ...(data.code ? { code: data.code } : {}), billing_unit: data.billing_unit, is_active: data.is_active }),
    }

    if (service) {
      update({ id: service.id, data: payload }, { onSuccess: onClose })
    } else {
      create(
        { ...payload, billing_unit: data.billing_unit, is_active: data.is_active },
        {
          onSuccess: (created) => {
            onCreated?.(created)
            onClose()
          },
        }
      )
    }
  }

  // In a portal: it also opens from inside cards that clip and from other forms.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-3 sm:mx-4 animate-slide-up max-h-[min(90vh,calc(100dvh-1.5rem))] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-base">
            {isEdit ? t('تعديل خدمة') : t('إضافة خدمة للكتالوج')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.stopPropagation()
            void handleSubmit(onSubmit)(event)
          }}
          className="p-4 space-y-4 sm:p-6">
          {isSystem && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <Lock className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{t('خدمة أساسية يعتمد عليها حساب رسوم الخروج؛ يمكن تعديل اسمها وسعرها ووصفها فقط.')}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label>
              {t('اسم الخدمة بالعربية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_ar')} placeholder={t('تغليف')} />
            {errors.name_ar && <p className="text-sm text-red-500">{t(errors.name_ar.message ?? '')}</p>}
          </div>

          <div className="space-y-2">
            <Label>{t('اسم الخدمة بالإنجليزية')}</Label>
            <Input {...register('name_en')} placeholder="Wrapping" dir="ltr" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="service-price">
              {t('سعر الخدمة (ر.س)')} {!isSystem && <span className="text-red-500">*</span>}
            </Label>
            <Input
              id="service-price"
              type="number"
              step="0.01"
              min={0}
              {...register('price', { setValueAs: (value: unknown) => (value === '' || value == null ? null : Number(value)) })}
              placeholder="0.00"
            />
            {errors.price && <p className="text-sm text-red-500">{t(errors.price.message ?? '')}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t('كود الخدمة')}</Label>
              <Input {...register('code')} placeholder={t('تلقائي')} dir="ltr" disabled={isSystem} className="font-mono" />
              {errors.code && <p className="text-sm text-red-500">{t(errors.code.message ?? '')}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('وحدة الفوترة')}</Label>
              <select {...register('billing_unit')} className="input h-9 w-full" disabled={isSystem}>
                {BILLING_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {t(BILLING_UNIT_LABELS[unit])}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('الوصف')}</Label>
            <textarea
              {...register('description')}
              rows={2}
              className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              placeholder={t('متى تُستخدم هذه الخدمة (اختياري)')}
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
            <input type="checkbox" {...register('is_active')} className="rounded" disabled={isSystem} />
            <span>{t('الخدمة نشطة')}</span>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[120px]">
              {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              {isEdit ? t('حفظ التعديلات') : t('إضافة الخدمة')}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
