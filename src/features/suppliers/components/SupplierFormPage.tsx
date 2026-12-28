import { useEffect } from 'react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Building2 } from 'lucide-react'
import {
  useSupplier,
  useCreateSupplier,
  useNextSupplierCode,
  useUpdateSupplier,
} from '../hooks/useSuppliers'
import { supplierSchema, type SupplierFormInput } from '../schemas/supplier.schema'
import type { CreateSupplierInput, SupplierPageProps, UpdateSupplierInput } from '../types/supplier.type'
import { PartyIdentityCard } from '@/features/parties/components/PartyIdentityCard'
import { PartySidesField } from '@/features/parties/components/PartySidesField'
import { usePartyLookup } from '@/features/parties/hooks/useParties'
import { EMPTY_IDENTITY, identityFormValues, identityPayload } from '@/features/parties/utils/partyIdentity'
import { Field } from '@/features/yard-entries/components/form/Field'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getValidationErrors } from '@/lib/axios'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: SupplierFormInput = {
  code: '',
  ...EMPTY_IDENTITY,
  works_with_transport: true,
  works_with_yards: false,
  name_ar: '',
  name_en: '',
  phone: '',
  email: '',
  country_id: 0,
  is_active: true,
  credit_days: 0,
}

export function SupplierFormPage({ basePath = '/suppliers' }: SupplierPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const inYard = basePath === '/yard-suppliers'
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
    setValue,
    getFieldState,
    formState: { errors, isSubmitted },
  } = useForm<SupplierFormInput>({
    resolver: zodResolver(supplierSchema),
    defaultValues: { ...CREATE_DEFAULTS, ...(inYard && { works_with_transport: false, works_with_yards: true }) },
  })
  const [name, legalType, identityNumber, commercialRegistration, taxNumber] = useWatch({
    control,
    name: ['name_ar', 'legal_type', 'identity_number', 'commercial_registration', 'tax_number'],
  })
  const identity = { legal_type: legalType, identity_number: identityNumber, commercial_registration: commercialRegistration, tax_number: taxNumber }
  const identityErrors = {
    legal_type: errors.legal_type?.message,
    identity_number: errors.identity_number?.message,
    commercial_registration: errors.commercial_registration?.message,
    tax_number: errors.tax_number?.message,
  }
  const lookup = usePartyLookup('suppliers', identity, name ?? '', isEdit ? recordId : undefined)
  // A new supplier already recorded is added to this side, not typed again.
  const found = !isEdit && lookup.match !== null

  const { data: nextCode } = useNextSupplierCode(!isEdit)
  useEffect(() => {
    if (!isEdit && nextCode && !getFieldState('code').isDirty) setValue('code', nextCode)
  }, [isEdit, nextCode, setValue, getFieldState])

  useEffect(() => {
    if (record) {
      reset({
        code: record.code ?? '',
        ...identityFormValues(record),
        works_with_transport: record.works_with_transport,
        works_with_yards: record.works_with_yards,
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
    code: data.code || null,
    ...identityPayload(data),
    works_with_transport: data.works_with_transport,
    works_with_yards: data.works_with_yards,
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
        { onSuccess: () => navigate(`${basePath}/${recordId}`), onError: applyServerErrors }
      )
    } else {
      createItem(payload, {
        onSuccess: (created) => navigate(`${basePath}/${created.id}`),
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
    <div className="mx-auto max-w-4xl space-y-4 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to={basePath} className="hover:text-navy-700">
            
            {t('الموردون')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `${t('تعديل')}: ${record?.name_ar}` : t('إضافة مورد')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <PartyIdentityCard
          kind="suppliers"
          side={inYard ? 'yards' : 'transport'}
          basePath={basePath}
          editing={isEdit}
          values={identity}
          errors={identityErrors}
          onChange={(field, value) => setValue(field, value, { shouldDirty: true, shouldValidate: isSubmitted })}
          lookup={lookup}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('الاسم بالعربية')} htmlFor="supplier-name-ar" required error={errors.name_ar?.message && t(errors.name_ar.message)}>
              <Input id="supplier-name-ar" {...register('name_ar')} />
            </Field>
            <Field label={t('الاسم بالإنجليزية')} htmlFor="supplier-name-en">
              <Input id="supplier-name-en" {...register('name_en')} dir="ltr" />
            </Field>
          </div>
        </PartyIdentityCard>

        {found ? null : (
          <>
            <section className="card p-4 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
                <Building2 className="h-5 w-5 text-navy-700" aria-hidden />
                {t('التواصل والتعامل')}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={t('الهاتف')} htmlFor="supplier-phone" error={errors.phone?.message}>
                  <Input id="supplier-phone" {...register('phone')} dir="ltr" inputMode="tel" />
                </Field>
                <Field label={t('البريد')} htmlFor="supplier-email" error={errors.email?.message && t(errors.email.message)}>
                  <Input id="supplier-email" {...register('email')} dir="ltr" type="email" />
                </Field>
                <Field label={t('الدولة')} required error={errors.country_id?.message && t(errors.country_id.message)}>
                  <Controller
                    name="country_id"
                    control={control}
                    render={({ field }) => (
                      <CountrySelect value={field.value || null} onChange={(countryId) => field.onChange(countryId ?? 0)} allowEmpty />
                    )}
                  />
                </Field>
                <Field label={t('أيام الائتمان')} htmlFor="supplier-credit-days" error={errors.credit_days?.message && t(errors.credit_days.message)}>
                  <Input id="supplier-credit-days" type="number" min={0} dir="ltr" {...register('credit_days', { valueAsNumber: true })} />
                  <p className="text-xs text-slate-500">{t('فاتورة المشتريات الآجلة تستحق بعد هذا العدد من الأيام (0 = نفس اليوم)')}</p>
                </Field>
                <PartySidesField register={register} error={(errors.works_with_transport ?? errors.works_with_yards)?.message} />
                <Field label={t('الكود')} htmlFor="supplier-code" error={errors.code?.message}>
                  <Input id="supplier-code" {...register('code')} dir="ltr" className="font-mono" />
                </Field>
                <Field label={t('الحالة')} htmlFor="supplier-status">
                  <select id="supplier-status" className={selectClassName} {...register('is_active', { setValueAs: selectBoolean })}>
                    <option value="true">{t('نشط')}</option>
                    <option value="false">{t('غير نشط')}</option>
                  </select>
                </Field>
              </div>
            </section>
            <div className="flex justify-end gap-3 pb-8">
              <Link to={basePath}>
                <Button type="button" variant="outline">{t('إلغاء')}</Button>
              </Link>
              <Button type="submit" disabled={isPending || lookup.match !== null} className="min-w-[140px]">
                {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
                {isEdit ? t('حفظ') : t('إنشاء المورد')}
              </Button>
            </div>
          </>
        )}
      </form>
    </div>
  )
}
