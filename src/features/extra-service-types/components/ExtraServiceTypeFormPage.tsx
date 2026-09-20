import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Briefcase } from 'lucide-react'
import {
  useCreateExtraServiceType,
  useExtraServiceType,
  useUpdateExtraServiceType,
} from '../hooks/useExtraServiceTypes'
import {
  extraServiceTypeSchema,
  type ExtraServiceTypeFormInput,
} from '../schemas/extraServiceType.schema'
import type {
  CreateExtraServiceTypeInput,
  UpdateExtraServiceTypeInput,
} from '../types/extraServiceType.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'

const CREATE_DEFAULTS: ExtraServiceTypeFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  is_active: true,
}

export function ExtraServiceTypeFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const recordId = id ? parseInt(id, 10) : 0
  const { data: record, isLoading } = useExtraServiceType(isEdit ? recordId : undefined)
  const { mutate: createItem, isPending: isCreating } = useCreateExtraServiceType()
  const { mutate: updateItem, isPending: isUpdating } = useUpdateExtraServiceType()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ExtraServiceTypeFormInput>({
    resolver: zodResolver(extraServiceTypeSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (record) {
      reset({
        code: record.code,
        name_ar: record.name_ar,
        name_en: record.name_en ?? '',
        is_active: record.is_active,
      })
    }
  }, [record, reset])

  const toPayload = (data: ExtraServiceTypeFormInput): CreateExtraServiceTypeInput => ({
    code: data.code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    is_active: data.is_active,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ExtraServiceTypeFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: ExtraServiceTypeFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateItem(
        { id: recordId, data: payload as UpdateExtraServiceTypeInput },
        { onSuccess: () => navigate('/extra-service-types'), onError: applyServerErrors }
      )
    } else {
      createItem(payload, {
        onSuccess: () => navigate('/extra-service-types'),
        onError: applyServerErrors,
      })
    }
  }

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/extra-service-types" className="hover:text-navy-700">
            {t('أنواع الخدمات الإضافية')}
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${record?.name_ar}` : t('إضافة نوع خدمة')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Briefcase className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات نوع الخدمة')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>
              {t('الكود')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('code')} dir="ltr" className="font-mono" />
            {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t('الحالة')}</Label>
            <select
              className="input w-full"
              {...register('is_active', {
                setValueAs: (v: string) => v === 'true',
              })}
            >
              <option value="true">{t('نشط')}</option>
              <option value="false">{t('غير نشط')}</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>
              {t('الاسم بالعربية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_ar')} />
            {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              {t('الاسم بالإنجليزية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_en')} dir="ltr" />
            {errors.name_en && <p className="text-sm text-red-500">{errors.name_en.message}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/extra-service-types">
            <Button type="button" variant="outline">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]">
            {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
            {isEdit ? t('حفظ') : t('إنشاء')}
          </Button>
        </div>
      </form>
    </div>
  )
}
