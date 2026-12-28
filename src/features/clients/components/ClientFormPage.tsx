import { useEffect } from 'react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  User,
  Building2,
  CreditCard,
  MapPin,
  FileText,
  Settings,
} from 'lucide-react'
import { useCreateClient } from '../hooks/useCreateClient'
import { useUpdateClient } from '../hooks/useUpdateClient'
import { useClient } from '../hooks/useClient'
import { useNextClientCode } from '../hooks/useNextClientCode'
import { clientSchema, type ClientFormInput } from '../schemas/client.schema'
import type { Client, CreateClientInput, UpdateClientInput } from '../types/client.type'
import type { ClientPageProps } from '../types/clientPage.type'
import { getClientPaymentType, parseCreditLimit, type ClientPaymentType } from '../utils/clientEnums'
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
  tax_number: '',
  commercial_registration: '',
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
    tax_number: client.tax_number ?? '',
    commercial_registration: client.commercial_registration ?? '',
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

function toPayload(data: ClientFormInput): CreateClientInput {
  return {
    code: data.code || null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    invoice_type: data.invoice_type,
    phone: data.phone || null,
    email: data.email || null,
    tax_number: data.tax_number || null,
    commercial_registration: data.commercial_registration || null,
    cr_expiry_date: data.cr_expiry_date || null,
    credit_limit: data.payment_type === 'cash' ? 0 : (data.credit_limit ?? 0),
    credit_days: data.payment_type === 'cash' ? 0 : (data.credit_days ?? 0),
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
      <div className="rounded-t-2xl bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

export function ClientFormPage({ basePath = '/clients' }: ClientPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const inYard = basePath === '/yard-clients'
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
    formState: { errors },
  } = useForm<ClientFormInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      ...CREATE_DEFAULTS,
      ...(inYard && { payment_type: 'cash' as const, works_with_transport: false, works_with_yards: true }),
    },
  })
  const paymentType = useWatch({ control, name: 'payment_type' })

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
    const payload = toPayload(data)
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
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to={basePath} className="hover:text-navy-700 transition-colors">
              
              {t('العملاء')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? t('تعديل عميل') : t('عميل جديد')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${client?.name || client?.name_ar}` : t('إضافة عميل جديد')}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isEdit ? t('تحديث بيانات العميل في النظام') : t('إدخال بيانات عميل جديد')}
          </p>
        </div>
        <Link to={basePath}>
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<User className="h-5 w-5" />} title={t('المعلومات الأساسية')}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('كود العميل')}</Label>
              <Input {...register('code')} placeholder="CLI-001" className="font-mono" dir="ltr" />
              {errors.code ? (
                <p className="text-sm text-red-500">{errors.code.message}</p>
              ) : (
                !isEdit && (
                  <p className="text-xs text-slate-500">
                    {t('يُنشأ تلقائياً ويمكنك تعديله')}
                  </p>
                )
              )}
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('الاسم بالعربية')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder={t('شركة العميل')} />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('الاسم بالإنجليزية')}</Label>
              <Input {...register('name_en')} placeholder="Client Company" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('الحالة')} <span className="text-red-500">*</span>
              </Label>
              <select
                className={selectClassName}
                {...register('is_active', {
                  setValueAs: selectBoolean,
                })}
              >
                <option value="true">{t('نشط')}</option>
                <option value="false">{t('غير نشط')}</option>
              </select>
              {errors.is_active && (
                <p className="text-sm text-red-500">{errors.is_active.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('نوع الفاتورة')}</Label>
              <select
                {...register('invoice_type', { valueAsNumber: true })}
                className={selectClassName}
              >
                <option value={InvoiceType.TaxInvoice}>{t('فاتورة ضريبية')}</option>
                <option value={InvoiceType.Simplified}>{t('مبسطة')}</option>
                <option value={InvoiceType.Proforma}>{t('بروفورما')}</option>
              </select>
              {errors.invoice_type && (
                <p className="text-sm text-red-500">{errors.invoice_type.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('بداية التعامل')}</Label>
              <Input type="date" {...register('relationship_started_at')} />
            </div>
            <div className="space-y-2">
              <Label>
                {t('يتعامل مع')} <span className="text-red-500">*</span>
              </Label>
              <div className="flex h-10 items-center gap-5 text-sm text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    {...register('works_with_transport')}
                    className="h-5 w-5 rounded border-slate-300"
                  />
                  {t('النقل')}
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    {...register('works_with_yards')}
                    className="h-5 w-5 rounded border-slate-300"
                  />
                  {t('الساحات')}
                </label>
              </div>
              {(errors.works_with_transport ?? errors.works_with_yards) && (
                <p className="text-sm text-red-500">
                  {t((errors.works_with_transport ?? errors.works_with_yards)?.message ?? '')}
                </p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Building2 className="h-5 w-5" />} title={t('معلومات التواصل')}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('رقم الهاتف')}</Label>
              <Input {...register('phone')} placeholder="0501234567" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>{t('البريد الإلكتروني')}</Label>
              <Input {...register('email')} placeholder="client@example.com" dir="ltr" />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<CreditCard className="h-5 w-5" />} title={t('المعلومات المالية')}>
          {inYard && (
            <div className="mb-5 space-y-2">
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('الرقم الضريبي (VAT)')}</Label>
              <Input
                {...register('tax_number')}
                placeholder="300000000000003"
                dir="ltr"
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('السجل التجاري (CR)')}</Label>
              <Input
                {...register('commercial_registration')}
                placeholder="1234567890"
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('تاريخ انتهاء السجل')}</Label>
              <Input type="date" {...register('cr_expiry_date')} />
            </div>
            {paymentType !== 'cash' && (
              <>
                <div className="space-y-2">
                  <Label>{t('حد الائتمان (ر.س)')}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    {...register('credit_limit', nullableNumber)}
                    placeholder="50000"
                  />
                  {errors.credit_limit && (
                    <p className="text-sm text-red-500">{errors.credit_limit.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>
                    {t('أيام الائتمان')}
                    {paymentType === 'credit' && <span className="text-red-500"> *</span>}
                  </Label>
                  <Input
                    type="number"
                    {...register('credit_days', nullableNumber)}
                    placeholder="30"
                  />
                  {errors.credit_days && (
                    <p className="text-sm text-red-500">{errors.credit_days.message}</p>
                  )}
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label>{t('رقم الحساب')}</Label>
              <Input
                {...register('account_number')}
                placeholder={t('رقم الحساب')}
                dir="ltr"
              />
              {errors.account_number && (
                <p className="text-sm text-red-500">{errors.account_number.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<MapPin className="h-5 w-5" />} title={t('الموقع')}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('الدولة')}</Label>
              <Controller
                name="country_id"
                control={control}
                render={({ field }) => (
                  <CountrySelect
                    value={field.value ?? null}
                    onChange={field.onChange}
                    allowEmpty
                    emptyLabel={t('— اختر الدولة —')}
                    className={selectClassName}
                  />
                )}
              />
              {errors.country_id && (
                <p className="text-sm text-red-500">{errors.country_id.message}</p>
              )}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('العنوان')}</Label>
              <Input {...register('address')} placeholder={t('العنوان')} />
              {errors.address && (
                <p className="text-sm text-red-500">{errors.address.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Settings className="h-5 w-5" />} title={t('إعدادات إضافية')}>
          <div className="grid grid-cols-1 gap-4">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                {...register('show_in_all_branches')}
                className="h-5 w-5 rounded border-slate-300"
              />
              <div>
                <Label>{t('إظهار في جميع الفروع')}</Label>
                <p className="text-xs text-slate-500">{t('سيظهر هذا العميل في جميع فروع الشركة')}</p>
              </div>
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<FileText className="h-5 w-5" />} title={t('ملاحظات')}>
          <textarea
            {...register('notes')}
            className="w-full border rounded-md px-3 py-2 min-h-[100px] resize-none text-sm"
            placeholder={t('أي ملاحظات إضافية عن العميل...')}
          />
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to={basePath}>
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء العميل')}
          </Button>
        </div>
      </form>
    </div>
  )
}
