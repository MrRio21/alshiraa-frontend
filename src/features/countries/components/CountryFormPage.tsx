import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Globe } from 'lucide-react'
import {
  useCountry,
  useCreateCountry,
  useUpdateCountry,
} from '../hooks/useCountries'
import { countrySchema, type CountryFormInput } from '../schemas/country.schema'
import type { CreateCountryInput, UpdateCountryInput } from '../types/country.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: CountryFormInput = {
  iso2: '',
  iso3: '',
  name_ar: '',
  name_en: '',
  phone_code: '',
  is_active: true,
}

export function CountryFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const countryId = id ? parseInt(id, 10) : 0
  const { data: country, isLoading } = useCountry(isEdit ? countryId : undefined)
  const { mutate: createCountry, isPending: isCreating } = useCreateCountry()
  const { mutate: updateCountry, isPending: isUpdating } = useUpdateCountry()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CountryFormInput>({
    resolver: zodResolver(countrySchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (country) {
      reset({
        iso2: country.iso2,
        iso3: country.iso3 ?? '',
        name_ar: country.name_ar,
        name_en: country.name_en ?? '',
        phone_code: country.phone_code ?? '',
        is_active: country.is_active,
      })
    }
  }, [country, reset])

  const toPayload = (data: CountryFormInput): CreateCountryInput => ({
    iso2: data.iso2.toUpperCase(),
    iso3: data.iso3 ? data.iso3.toUpperCase() : null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    phone_code: data.phone_code || null,
    is_active: data.is_active,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof CountryFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: CountryFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateCountry(
        { id: countryId, data: payload as UpdateCountryInput },
        { onSuccess: () => navigate('/countries'), onError: applyServerErrors }
      )
    } else {
      createCountry(payload, {
        onSuccess: () => navigate('/countries'),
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
          <Link to="/countries" className="hover:text-navy-700">
            
            {t('الدول')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${country?.name_ar}` : t('إضافة دولة')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Globe className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات الدولة')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>
              ISO2 <span className="text-red-500">*</span>
            </Label>
            <Input {...register('iso2')} maxLength={2} dir="ltr" placeholder="SA" />
            {errors.iso2 && <p className="text-sm text-red-500">{errors.iso2.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>ISO3</Label>
            <Input {...register('iso3')} maxLength={3} dir="ltr" placeholder="SAU" />
            {errors.iso3 && <p className="text-sm text-red-500">{errors.iso3.message}</p>}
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
          <div className="space-y-2">
            <Label>{t('رمز الهاتف')}</Label>
            <Input {...register('phone_code')} dir="ltr" placeholder="+966" />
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
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/countries">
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
