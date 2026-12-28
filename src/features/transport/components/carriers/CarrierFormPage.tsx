import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Building2, Phone, MapPin, Handshake } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { SupplierSelect } from '@/features/suppliers/components/SupplierSelect'
import {
  useTransportCarrier,
  useCreateTransportCarrier,
  useUpdateTransportCarrier,
} from '../../hooks/useTransportCarriers'
import {
  carrierFormSchema,
  type CarrierFormInput,
  type CarrierFormValues,
} from '../../schemas/carrier.schema'
import type { TransportCarrier } from '../../types/transportCarrier.types'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { toCarrierPayload } from '../../utils/transportCarrier.helpers'
import { FormSectionCard } from '../shared/FormSectionCard'
import { selectClassName } from '../shared/formUtils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

const CREATE_DEFAULTS: CarrierFormInput = {
  carrier_code: '',
  name_ar: '',
  name_en: '',
  contact_person_name: '',
  phone: '',
  email: '',
  cr_number: '',
  vat_number: '',
  city_id: null,
  is_active: true,
  supplier_mode: 'none',
  supplier_id: null,
}

function toFormValues(carrier: TransportCarrier): CarrierFormInput {
  return {
    carrier_code: carrier.carrier_code,
    name_ar: carrier.name_ar,
    name_en: carrier.name_en ?? '',
    contact_person_name: carrier.contact_person_name ?? '',
    phone: carrier.phone ?? '',
    email: carrier.email ?? '',
    cr_number: carrier.cr_number ?? '',
    vat_number: carrier.vat_number ?? '',
    city_id: carrier.city_id,
    is_active: carrier.is_active,
    supplier_mode: carrier.supplier_id ? 'existing' : 'none',
    supplier_id: carrier.supplier_id ?? null,
  }
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-red-500">{message}</p>
}

function fieldBoxClassName(className = '') {
  return `space-y-1.5 ${className}`.trim()
}

export function CarrierFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const carrierId = id ? parseInt(id, 10) : 0

  const { data: carrier, isLoading: isLoadingCarrier } = useTransportCarrier(
    isEdit ? carrierId : undefined
  )
  const { mutate: createCarrier, isPending: isCreating } = useCreateTransportCarrier()
  const { mutate: updateCarrier, isPending: isUpdating } = useUpdateTransportCarrier()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<CarrierFormInput, unknown, CarrierFormValues>({
    resolver: zodResolver(carrierFormSchema),
    defaultValues: CREATE_DEFAULTS,
  })
  const supplierMode = useWatch({ control, name: 'supplier_mode' })

  useEffect(() => {
    if (carrier) reset(toFormValues(carrier))
  }, [carrier, reset])

  const onInvalid = () => {
    toast.error(
      isEdit ? t('تعذر الحفظ — تحقق من الحقول المطلوبة') : t('تعذر الإنشاء — تحقق من الحقول المطلوبة')
    )
  }

  const onSubmit = (data: CarrierFormValues) => {
    const payload = toCarrierPayload(data, { unlinkSupplier: isEdit })
    const onError = (error: unknown) => {
      const validationErrors = getValidationErrors(error)
      if (!validationErrors) return
      const remapped = { ...validationErrors }
      if (remapped.create_supplier && !remapped.supplier_mode) {
        remapped.supplier_mode = remapped.create_supplier
        delete remapped.create_supplier
      }
      const mapped = applyServerValidationErrors(remapped, setError)
      if (!mapped) {
        toast.error(
          getErrorMessage(error, isEdit ? t('فشل تحديث مورد النقل') : t('فشل إنشاء مورد النقل'))
        )
      }
    }

    if (isEdit) {
      updateCarrier(
        { id: carrierId, data: payload },
        { onSuccess: () => navigate('/transport/carriers'), onError }
      )
    } else {
      createCarrier(payload, {
        onSuccess: () => navigate('/transport/carriers'),
        onError,
      })
    }
  }

  if (isEdit && isLoadingCarrier) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingCarrier && !carrier) {
    return <div className="p-8 text-center text-slate-500">{t('مورد النقل غير موجود')}</div>
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-slate-500">
            <Link to="/transport/carriers" className="transition-colors hover:text-navy-700">
              {t('موردين النقل')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${carrier?.name_ar}` : t('إضافة مورد نقل')}
          </h1>
        </div>
        <Link to="/transport/carriers">
          <Button variant="outline" size="sm">
            {t('العودة للقائمة')}
          </Button>
        </Link>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-3">
        {errors.root?.message ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errors.root.message}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <FormSectionCard
            compact
            icon={<Building2 className="h-4 w-4" />}
            title={t('المعلومات الأساسية')}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={fieldBoxClassName()}>
                <Label>
                  {t('رمز الشركة')} <span className="text-red-500">*</span>
                </Label>
                <Input {...register('carrier_code')} dir="ltr" placeholder="CAR-001" className="h-9" />
                <FieldError message={errors.carrier_code?.message} />
              </div>
              <div className={fieldBoxClassName()}>
                <Label>
                  {t('الاسم بالعربية')} <span className="text-red-500">*</span>
                </Label>
                <Input {...register('name_ar')} className="h-9" />
                <FieldError message={errors.name_ar?.message} />
              </div>
              <div className={fieldBoxClassName()}>
                <Label>{t('الاسم بالإنجليزية')}</Label>
                <Input {...register('name_en')} dir="ltr" className="h-9" />
              </div>
              <div className={fieldBoxClassName()}>
                <Label>{t('الحالة')}</Label>
                <Controller
                  name="is_active"
                  control={control}
                  render={({ field }) => (
                    <select
                      className={selectClassName}
                      value={field.value ? 'true' : 'false'}
                      onChange={(event) => field.onChange(event.target.value === 'true')}
                    >
                      <option value="true">{t('نشط')}</option>
                      <option value="false">{t('غير نشط')}</option>
                    </select>
                  )}
                />
              </div>
            </div>
          </FormSectionCard>

          <FormSectionCard compact icon={<Phone className="h-4 w-4" />} title={t('معلومات التواصل')}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={fieldBoxClassName()}>
                <Label>{t('اسم جهة الاتصال')}</Label>
                <Input {...register('contact_person_name')} className="h-9" />
              </div>
              <div className={fieldBoxClassName()}>
                <Label>{t('الهاتف')}</Label>
                <Input {...register('phone')} dir="ltr" className="h-9" />
              </div>
              <div className={fieldBoxClassName('sm:col-span-2')}>
                <Label>{t('البريد الإلكتروني')}</Label>
                <Input {...register('email')} dir="ltr" inputMode="email" autoComplete="email" className="h-9" />
                <FieldError message={errors.email?.message} />
              </div>
            </div>
          </FormSectionCard>

          <FormSectionCard
            compact
            icon={<MapPin className="h-4 w-4" />}
            title={t('البيانات القانونية والموقع')}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className={fieldBoxClassName()}>
                <Label>{t('رقم السجل التجاري')}</Label>
                <Input {...register('cr_number')} dir="ltr" className="h-9" />
              </div>
              <div className={fieldBoxClassName()}>
                <Label>{t('الرقم الضريبي')}</Label>
                <Input {...register('vat_number')} dir="ltr" className="h-9" />
              </div>
              <div className={fieldBoxClassName('sm:col-span-2')}>
                <Label>{t('المدينة')}</Label>
                <Controller
                  name="city_id"
                  control={control}
                  render={({ field }) => (
                    <CitySelect
                      value={field.value ?? null}
                      onChange={field.onChange}
                      allowEmpty
                      emptyLabel={t('— اختر المدينة —')}
                    />
                  )}
                />
              </div>
            </div>
          </FormSectionCard>

          <FormSectionCard compact icon={<Handshake className="h-4 w-4" />} title={t('المورد المرتبط')}>
            <p className="mb-2 text-xs text-slate-500">
              {t('يمكن ربط أكثر من شركة نقل بنفس المورد. الربط مطلوب قبل النقل الخارجي.')}
            </p>
            <div className="space-y-2.5">
              <div className={fieldBoxClassName()}>
                <Label>{t('طريقة الربط')}</Label>
                <select
                  {...register('supplier_mode')}
                  className={selectClassName}
                  data-testid="carrier-supplier-mode"
                >
                  <option value="none">{t('بدون ربط حالياً')}</option>
                  <option value="existing">{t('اختيار مورد موجود')}</option>
                  <option value="create">{t('إنشاء مورد من بيانات شركة النقل')}</option>
                </select>
                <FieldError message={errors.supplier_mode?.message} />
              </div>
              {supplierMode === 'existing' ? (
                <div className={fieldBoxClassName()}>
                  <Label>
                    {t('المورد')} <span className="text-red-500">*</span>
                  </Label>
                  <Controller
                    name="supplier_id"
                    control={control}
                    render={({ field }) => (
                      <SupplierSelect
                        value={field.value ?? null}
                        onChange={field.onChange}
                        allowEmpty
                        emptyLabel={t('— اختر المورد —')}
                      />
                    )}
                  />
                  <FieldError message={errors.supplier_id?.message} />
                </div>
              ) : null}
              {supplierMode === 'create' ? (
                <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  {t('سيتم إنشاء هوية مورد من اسم وبيانات شركة النقل الحالية. لن يتم إنشاء المورد من شاشة التجهيز.')}
                </p>
              ) : null}
            </div>
          </FormSectionCard>
        </div>

        <div className="flex items-center justify-end gap-2 pb-6">
          <Link to="/transport/carriers">
            <Button type="button" variant="outline" size="sm">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]" size="sm">
            {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء')}
          </Button>
        </div>
      </form>
    </div>
  )
}
