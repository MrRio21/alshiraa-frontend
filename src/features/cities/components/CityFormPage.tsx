import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, MapPin } from 'lucide-react'
import { useCity, useCreateCity, useUpdateCity } from '../hooks/useCities'
import { citySchema, type CityFormInput } from '../schemas/city.schema'
import type { CreateCityInput, UpdateCityInput } from '../types/city.type'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: CityFormInput = {
  country_id: 0,
  code: '',
  name_ar: '',
  name_en: '',
  is_active: true,
}

export function CityFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const cityId = id ? parseInt(id, 10) : 0
  const { data: city, isLoading } = useCity(isEdit ? cityId : undefined)
  const { mutate: createCity, isPending: isCreating } = useCreateCity()
  const { mutate: updateCity, isPending: isUpdating } = useUpdateCity()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<CityFormInput>({
    resolver: zodResolver(citySchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (city) {
      reset({
        country_id: city.country_id,
        code: city.code ?? '',
        name_ar: city.name_ar,
        name_en: city.name_en ?? '',
        is_active: city.is_active,
      })
    }
  }, [city, reset])

  const toPayload = (data: CityFormInput): CreateCityInput => ({
    country_id: data.country_id,
    code: data.code || null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    is_active: data.is_active,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof CityFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: CityFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateCity(
        { id: cityId, data: payload as UpdateCityInput },
        { onSuccess: () => navigate('/cities'), onError: applyServerErrors }
      )
    } else {
      createCity(payload, {
        onSuccess: () => navigate('/cities'),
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
          <Link to="/cities" className="hover:text-navy-700">
            
            {t('المدن')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${city?.name_ar}` : t('إضافة مدينة')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <MapPin className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات المدينة')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>
              
              {t('الدولة')} <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="country_id"
              control={control}
              render={({ field }) => (
                <CountrySelect
                  value={field.value || null}
                  onChange={(id) => field.onChange(id ?? 0)}
                />
              )}
            />
            {errors.country_id && (
              <p className="text-sm text-red-500">{errors.country_id.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('الكود')}</Label>
            <Input {...register('code')} dir="ltr" placeholder="JED" />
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
            <Input {...register('name_ar')} />
            {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t('الاسم بالإنجليزية')}</Label>
            <Input {...register('name_en')} dir="ltr" />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/cities">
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
