import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Building2 } from 'lucide-react'
import {
  useSupplier,
  useCreateSupplier,
  useUpdateSupplier,
} from '../hooks/useSuppliers'
import { supplierSchema, type SupplierFormInput } from '../schemas/supplier.schema'
import type { CreateSupplierInput, UpdateSupplierInput } from '../types/supplier.type'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: SupplierFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  phone: '',
  email: '',
  country_id: 0,
  is_active: true,
  credit_days: 0,
}

export function SupplierFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const recordId = id ? parseInt(id, 10) : 0
  const { data: record, isLoading } = useSupplier(isEdit ? recordId : undefined)
  const { mutate: createItem, isPending: isCreating } = useCreateSupplier()
  const { mutate: updateItem, isPending: isUpdating } = useUpdateSupplier()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<SupplierFormInput>({
    resolver: zodResolver(supplierSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (record) {
      reset({
        code: record.code,
        name_ar: record.name_ar,
        name_en: record.name_en ?? '',
        phone: record.phone ?? '',
        email: record.email ?? '',
        country_id: record.country_id ?? 0,
        is_active: isEntityActive(record),
        credit_days: record.credit_days ?? 0,
      })
    }
  }, [record, reset])

  const toPayload = (data: SupplierFormInput): CreateSupplierInput => ({
    code: data.code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    phone: data.phone || null,
    email: data.email || null,
    country_id: data.country_id,
    is_active: data.is_active,
    credit_days: data.credit_days,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof SupplierFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: SupplierFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateItem(
        { id: recordId, data: payload as UpdateSupplierInput },
        { onSuccess: () => navigate('/suppliers'), onError: applyServerErrors }
      )
    } else {
      createItem(payload, {
        onSuccess: () => navigate('/suppliers'),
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
          <Link to="/suppliers" className="hover:text-navy-700">
            
            {t('الموردون')}
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${record?.name_ar}` : t('إضافة مورد')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Building2 className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات المورد')}</h2>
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
            {errors.name_ar && (
              <p className="text-sm text-red-500">{errors.name_ar.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('الاسم بالإنجليزية')}</Label>
            <Input {...register('name_en')} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label>{t('الهاتف')}</Label>
            <Input {...register('phone')} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label>{t('البريد')}</Label>
            <Input {...register('email')} dir="ltr" type="email" />
            {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="supplier-credit-days">{t('أيام الائتمان')}</Label>
            <Input id="supplier-credit-days" type="number" min={0} dir="ltr" {...register('credit_days', { valueAsNumber: true })} />
            <p className="text-xs text-slate-500">{t('فاتورة المشتريات الآجلة تستحق بعد هذا العدد من الأيام (0 = نفس اليوم)')}</p>
            {errors.credit_days && <p className="text-sm text-red-500">{errors.credit_days.message}</p>}
          </div>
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
                  onChange={(countryId) => field.onChange(countryId ?? 0)}
                  allowEmpty
                />
              )}
            />
            {errors.country_id && (
              <p className="text-sm text-red-500">{errors.country_id.message}</p>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/suppliers">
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
