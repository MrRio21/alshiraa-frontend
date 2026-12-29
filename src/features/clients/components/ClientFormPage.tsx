import { useEffect } from 'react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, ChevronLeft, CreditCard, Loader2, Settings } from 'lucide-react'
import { useCreateClient } from '../hooks/useCreateClient'
import { useUpdateClient } from '../hooks/useUpdateClient'
import { useClient } from '../hooks/useClient'
import { useNextClientCode } from '../hooks/useNextClientCode'
import { clientSchema, type ClientFormInput } from '../schemas/client.schema'
import type { Client, CreateClientInput, UpdateClientInput } from '../types/client.type'
import type { ClientPageProps } from '../types/clientPage.type'
import { getClientPaymentType, parseCreditLimit, type ClientPaymentType } from '../utils/clientEnums'
import { PartyIdentityCard } from '@/features/parties/components/PartyIdentityCard'
import { PartySidesField } from '@/features/parties/components/PartySidesField'
import { usePartyLookup } from '@/features/parties/hooks/useParties'
import { EMPTY_IDENTITY, identityFormValues, identityPayload } from '@/features/parties/utils/partyIdentity'
import { Field } from '@/features/yard-entries/components/form/Field'
import { ChoiceGroup } from '@/features/yard-entries/components/form/ChoiceGroup'
import { toDateInputValue } from '../utils/clientAttachments'
import { InvoiceType } from '@/features/master-data/types'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'
import { useAuthStore } from '@/store/authStore'

const selectClassName = 'input w-full'



const nullableNumber = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return null
    return Number(value)
  },
}

const CREATE_DEFAULTS: ClientFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  is_active: true,
  invoice_type: InvoiceType.TaxInvoice,
  phone: '',
  email: '',
  ...EMPTY_IDENTITY,
  cr_expiry_date: '',
  credit_limit: null,
  credit_days: null,
  country_id: null,
  notes: '',
  account_number: '',
  address: '',
  relationship_started_at: '',
  show_in_all_branches: true,
  works_with_transport: true,
  works_with_yards: false,
}

function toFormValues(client: Client): ClientFormInput {
  return {
    code: client.code ?? '',
    name_ar: client.name_ar,
    name_en: client.name_en ?? '',
    is_active: client.is_active,
    invoice_type: client.invoice_type ?? InvoiceType.TaxInvoice,
    phone: client.phone ?? '',
    email: client.email ?? '',
    ...identityFormValues(client),
    cr_expiry_date: client.cr_expiry_date ?? '',
    credit_limit: parseCreditLimit(client.credit_limit),
    credit_days: client.credit_days ?? null,
    country_id: client.country_id ?? null,
    notes: client.notes ?? '',
    account_number: client.account_number ?? '',
    address: client.address ?? '',
    relationship_started_at: toDateInputValue(client.relationship_started_at),
    show_in_all_branches: client.show_in_all_branches ?? true,
    works_with_transport: client.works_with_transport ?? true,
    works_with_yards: client.works_with_yards ?? false,
  }
}

/** Without the permission the credit is left out: a new client is a cash one, a saved one keeps theirs. */
function toPayload(data: ClientFormInput, canSetCredit: boolean): CreateClientInput {
  return {
    code: data.code || null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    invoice_type: data.invoice_type,
    phone: data.phone || null,
    email: data.email || null,
    ...identityPayload(data),
    cr_expiry_date: data.legal_type === 'company' ? data.cr_expiry_date || null : null,
    ...(canSetCredit && {
      credit_limit: data.payment_type === 'cash' ? 0 : (data.credit_limit ?? 0),
      credit_days: data.payment_type === 'cash' ? 0 : (data.credit_days ?? 0),
    }),
    country_id: data.country_id ?? null,
    notes: data.notes || null,
    account_number: data.account_number || null,
    address: data.address || null,
    relationship_started_at: data.relationship_started_at || null,
    show_in_all_branches: data.show_in_all_branches,
    works_with_transport: data.works_with_transport,
    works_with_yards: data.works_with_yards,
    is_active: data.is_active,
  }
}

interface FormSectionCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function FormSectionCard({ icon, title, children }: FormSectionCardProps) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 px-4 pt-4 sm:px-6 sm:pt-6">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-4 sm:p-6 sm:pt-4">{children}</div>
    </div>
  )
}

export function ClientFormPage({ basePath = '/clients' }: ClientPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const inYard = basePath === '/yard-clients'
  const canSetCredit = useAuthStore((state) => state.hasPermission('clients.set-credit'))
  const clientId = id ? parseInt(id, 10) : 0

  const { data: client, isLoading: isLoadingClient } = useClient(isEdit ? clientId : undefined)
  const { mutate: createClient, isPending: isCreating } = useCreateClient()
  const { mutate: updateClient, isPending: isUpdating } = useUpdateClient()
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
  } = useForm<ClientFormInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      ...CREATE_DEFAULTS,
      ...(inYard && { payment_type: 'cash' as const, works_with_transport: false, works_with_yards: true }),
    },
  })
  const [paymentType, name, legalType, identityNumber, commercialRegistration, taxNumber] = useWatch({
    control,
    name: ['payment_type', 'name_ar', 'legal_type', 'identity_number', 'commercial_registration', 'tax_number'],
  })
  const identity = { legal_type: legalType, identity_number: identityNumber, commercial_registration: commercialRegistration, tax_number: taxNumber }
  const identityErrors = {
    legal_type: errors.legal_type?.message,
    identity_number: errors.identity_number?.message,
    commercial_registration: errors.commercial_registration?.message,
    tax_number: errors.tax_number?.message,
  }
  const lookup = usePartyLookup('clients', identity, name ?? '', isEdit ? clientId : undefined)
  // A new client already recorded is added to this side, not typed again.
  const found = !isEdit && lookup.match !== null
  const hasExtraErrors = Boolean(errors.cr_expiry_date ?? errors.account_number ?? errors.country_id ?? errors.address)

  useEffect(() => {
    if (client) {
      reset({ ...toFormValues(client), payment_type: inYard ? getClientPaymentType(client) : undefined })
    }
  }, [client, reset, inYard])

  // New client: pre-fill the suggested code, unless the user already typed one.
  const { data: nextCode } = useNextClientCode(!isEdit)
  useEffect(() => {
    if (!isEdit && nextCode && !getFieldState('code').isDirty) {
      setValue('code', nextCode)
    }
  }, [isEdit, nextCode, setValue, getFieldState])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ClientFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (data: ClientFormInput) => {
    const payload = toPayload(data, canSetCredit)
    if (isEdit) {
      updateClient(
        { id: clientId, data: payload as UpdateClientInput },
        {
          onSuccess: () => navigate(`${basePath}/${clientId}`),
          onError: applyServerErrors,
        }
      )
    } else {
      createClient(payload, {
        onSuccess: (created) => navigate(`${basePath}/${created.id}`),
        onError: applyServerErrors,
      })
    }
  }

  if (isEdit && isLoadingClient) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingClient && !client) {
    return <div className="p-8 text-center text-slate-500">{t('العميل غير موجود')}</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to={basePath} className="hover:text-navy-700 transition-colors">
              
              {t('العملاء')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل عميل') : t('عميل جديد')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `${t('تعديل')}: ${client?.name || client?.name_ar}` : t('إضافة عميل جديد')}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isEdit ? t('تحديث بيانات العميل في النظام') : t('إدخال بيانات عميل جديد')}
          </p>
        </div>
        <Link to={basePath}>
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <PartyIdentityCard
          kind="clients"
          side={inYard ? 'yards' : 'transport'}
          basePath={basePath}
          editing={isEdit}
          values={identity}
          errors={identityErrors}
          onChange={(field, value) => setValue(field, value, { shouldDirty: true, shouldValidate: isSubmitted })}
          lookup={lookup}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('الاسم بالعربية')} htmlFor="client-name-ar" required error={errors.name_ar?.message && t(errors.name_ar.message)}>
              <Input id="client-name-ar" {...register('name_ar')} placeholder={identity.legal_type === 'person' ? t('الاسم الكامل') : t('شركة العميل')} />
            </Field>
            <Field label={t('الاسم بالإنجليزية')} htmlFor="client-name-en">
              <Input id="client-name-en" {...register('name_en')} dir="ltr" />
            </Field>
          </div>
        </PartyIdentityCard>

        {found ? null : (
          <>
            <FormSectionCard icon={<CreditCard className="h-5 w-5" />} title={t('التواصل والتعامل')}>
              {inYard && !canSetCredit && !isEdit && (
                <p className="mb-4 text-sm text-slate-500">{t('يُسجَّل العميل نقديًا، ويحدد المدير التعامل الآجل.')}</p>
              )}
              {inYard && canSetCredit && (
                <div className="mb-4 space-y-1.5">
                  <Label>{t('طريقة الدفع')}</Label>
                  <Controller
                    name="payment_type"
                    control={control}
                    render={({ field }) => (
                      <ChoiceGroup<ClientPaymentType>
                        label={t('طريقة الدفع')}
                        value={field.value ?? null}
                        onChange={field.onChange}
                        options={[
                          { value: 'cash', label: t('نقدي') },
                          { value: 'credit', label: t('آجل') },
                        ]}
                      />
                    )}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={t('رقم الهاتف')} htmlFor="client-phone" error={errors.phone?.message}>
                  <Input id="client-phone" {...register('phone')} placeholder="0501234567" dir="ltr" inputMode="tel" />
                </Field>
                <Field label={t('البريد الإلكتروني')} htmlFor="client-email" error={errors.email?.message && t(errors.email.message)}>
                  <Input id="client-email" {...register('email')} placeholder="client@example.com" dir="ltr" />
                </Field>
                <Field label={t('كود العميل')} htmlFor="client-code" error={errors.code?.message}>
                  <Input id="client-code" {...register('code')} placeholder="CLI-001" className="font-mono" dir="ltr" />
                </Field>
                {canSetCredit && paymentType !== 'cash' && (
                  <>
                    <Field label={t('حد الائتمان (ر.س)')} htmlFor="client-credit-limit" error={errors.credit_limit?.message}>
                      <Input id="client-credit-limit" type="number" step="0.01" {...register('credit_limit', nullableNumber)} placeholder="50000" />
                    </Field>
                    <Field label={t('أيام الائتمان')} htmlFor="client-credit-days" required={paymentType === 'credit'} error={errors.credit_days?.message && t(errors.credit_days.message)}>
                      <Input id="client-credit-days" type="number" {...register('credit_days', nullableNumber)} placeholder="30" />
                    </Field>
                  </>
                )}
                <Field label={t('نوع الفاتورة')} htmlFor="client-invoice-type" error={errors.invoice_type?.message}>
                  <select id="client-invoice-type" {...register('invoice_type', { valueAsNumber: true })} className={selectClassName}>
                    <option value={InvoiceType.TaxInvoice}>{t('فاتورة ضريبية')}</option>
                    <option value={InvoiceType.Simplified}>{t('مبسطة')}</option>
                    <option value={InvoiceType.Proforma}>{t('بروفورما')}</option>
                  </select>
                </Field>
                <PartySidesField register={register} error={(errors.works_with_transport ?? errors.works_with_yards)?.message} />
                <Field label={t('الحالة')} htmlFor="client-status" error={errors.is_active?.message}>
                  <select id="client-status" className={selectClassName} {...register('is_active', { setValueAs: selectBoolean })}>
                    <option value="true">{t('نشط')}</option>
                    <option value="false">{t('غير نشط')}</option>
                  </select>
                </Field>
              </div>
            </FormSectionCard>

            <details className="card group" open={isEdit || hasExtraErrors || undefined}>
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-4 font-semibold text-slate-800 sm:px-6 [&::-webkit-details-marker]:hidden">
                <Settings className="h-5 w-5 text-navy-700" aria-hidden />
                {t('بيانات إضافية')}
                <span className="text-xs font-normal text-slate-500">({t('اختياري')})</span>
                <ChevronDown className="ms-auto h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="grid grid-cols-1 gap-4 px-4 pb-4 sm:grid-cols-2 sm:px-6 sm:pb-6 lg:grid-cols-3">
                {identity.legal_type === 'company' && (
                  <Field label={t('تاريخ انتهاء السجل')} htmlFor="client-cr-expiry" error={errors.cr_expiry_date?.message}>
                    <Input id="client-cr-expiry" type="date" {...register('cr_expiry_date')} />
                  </Field>
                )}
                <Field label={t('بداية التعامل')} htmlFor="client-since" error={errors.relationship_started_at?.message}>
                  <Input id="client-since" type="date" {...register('relationship_started_at')} />
                </Field>
                <Field label={t('رقم الحساب')} htmlFor="client-account" error={errors.account_number?.message}>
                  <Input id="client-account" {...register('account_number')} dir="ltr" />
                </Field>
                <Field label={t('الدولة')} error={errors.country_id?.message}>
                  <Controller
                    name="country_id"
                    control={control}
                    render={({ field }) => (
                      <CountrySelect value={field.value ?? null} onChange={field.onChange} allowEmpty emptyLabel={t('— اختر الدولة —')} className={selectClassName} />
                    )}
                  />
                </Field>
                <Field label={t('العنوان')} htmlFor="client-address" className="sm:col-span-2" error={errors.address?.message}>
                  <Input id="client-address" {...register('address')} />
                </Field>
                <Field label={t('ملاحظات')} htmlFor="client-notes" className="col-span-full">
                  <textarea id="client-notes" {...register('notes')} className="input min-h-20 resize-y" placeholder={t('أي ملاحظات إضافية عن العميل...')} />
                </Field>
                <label className="col-span-full flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" {...register('show_in_all_branches')} className="h-5 w-5 rounded border-slate-300" />
                  {t('إظهار في جميع الفروع')}
                </label>
              </div>
            </details>

            <div className="flex items-center justify-end gap-3 pb-8">
              <Link to={basePath}>
                <Button type="button" variant="outline">{t('إلغاء')}</Button>
              </Link>
              <Button type="submit" disabled={isPending || lookup.match !== null} className="min-w-[150px]">
                {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
                {isEdit ? t('حفظ التعديلات') : t('إنشاء العميل')}
              </Button>
            </div>
          </>
        )}
      </form>
    </div>
  )
}
