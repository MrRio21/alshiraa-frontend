import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Warehouse } from 'lucide-react'
import { useCurrentYard } from '../hooks/useCurrentYard'
import { useCreateYard, useUpdateYard, useYard } from '../hooks/useYards'
import { yardSchema, type YardFormInput } from '../schemas/yard.schema'
import type { Yard, CreateYardInput, UpdateYardInput } from '../types/yard.type'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

interface FormSectionCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function FormSectionCard({ icon, title, children }: FormSectionCardProps) {
  return (
    <div className="card">
      <div className="rounded-t-2xl bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex items-center gap-2">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  )
}

const CREATE_DEFAULTS: YardFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  city_id: undefined as unknown as number,
  location: '',
  capacity: null,
  is_active: true,
  notes: '',
}

function toFormValues(yard: Yard): YardFormInput {
  return {
    code: yard.code,
    name_ar: yard.name_ar,
    name_en: yard.name_en ?? '',
    city_id: yard.city_id ?? (undefined as unknown as number),
    location: yard.location ?? '',
    capacity: yard.capacity,
    is_active: isEntityActive(yard),
    notes: yard.notes ?? '',
  }
}

function toPayload(data: YardFormInput): CreateYardInput {
  return {
    code: data.code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    city_id: data.city_id,
    location: data.location || null,
    capacity: data.capacity ?? null,
    is_active: data.is_active,
    notes: data.notes || null,
  }
}

export function YardFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const yardId = id ? parseInt(id, 10) : 0

  const { data: yard, isLoading: isLoadingYard } = useYard(isEdit ? yardId : undefined)
  const { mutate: createYard, isPending: isCreating } = useCreateYard()
  const { mutate: updateYard, isPending: isUpdating } = useUpdateYard()
  const isPending = isCreating || isUpdating
  const { hasChoice } = useCurrentYard()
  const backTo = hasChoice ? '/yards' : '/yards/dashboard'

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<YardFormInput>({
    resolver: zodResolver(yardSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (yard) {
      reset(toFormValues(yard))
    }
  }, [yard, reset])

  const onSubmit = (data: YardFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateYard(
        { id: yardId, data: payload as UpdateYardInput },
        { onSuccess: () => navigate(`/yards/${yardId}`) },
      )
    } else {
      createYard(payload, { onSuccess: (created) => navigate(`/yards/${created.id}`) })
    }
  }

  if (isEdit && isLoadingYard) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingYard && !yard) {
    return <div className="p-8 text-center text-slate-500">{t('الساحة غير موجودة')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to={backTo} className="hover:text-navy-700 transition-colors">
              
              {t('الساحات')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل ساحة') : t('إضافة ساحة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${yard?.name_ar}` : t('إضافة ساحة جديدة')}
          </h1>
        </div>
        <Link to={backTo}>
          <Button variant="outline">{t('العودة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<Warehouse className="h-5 w-5" />} title={t('بيانات الساحة')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                
                {t('الرمز')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('code')} placeholder="YARD-JED-01" dir="ltr" className="font-mono" />
              {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('الحالة')}</Label>
              <select
                className={selectClassName}
                {...register('is_active', {
                  setValueAs: selectBoolean,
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
              <Input {...register('name_ar')} placeholder={t('الساحة الرئيسية')} />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('الاسم بالإنجليزية')}</Label>
              <Input {...register('name_en')} placeholder="Main Yard" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('المدينة')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="city_id"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    value={field.value ?? null}
                    onChange={(id) => field.onChange(id)}
                    allowEmpty={false}
                    emptyLabel={t('— اختر المدينة —')}
                    selectedFallback={
                      yard?.city
                        ? { id: yard.city.id, name: yard.city.name_ar || yard.city.name }
                        : null
                    }
                  />
                )}
              />
              {errors.city_id && <p className="text-sm text-red-500">{errors.city_id.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>{t('الموقع')}</Label>
              <Input {...register('location')} placeholder={t('الوصف المختصر للموقع')} />
            </div>
            <div className="space-y-2">
              <Label>{t('السعة')}</Label>
              <Input
                type="number"
                min={0}
                {...register('capacity', {
                  setValueAs: (v) => (v === '' || v === null ? null : Number(v)),
                })}
                placeholder="200"
              />
              {errors.capacity && <p className="text-sm text-red-500">{errors.capacity.message}</p>}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('ملاحظات')}</Label>
              <textarea
                {...register('notes')}
                rows={3}
                className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex flex-wrap items-center justify-end gap-3 pb-8">
          <Link to={backTo} className="w-full sm:w-auto">
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="w-full min-w-0 sm:w-auto sm:min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء ساحة')}
          </Button>
        </div>
      </form>
    </div>
  )
}
