import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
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
import { clientSchema, type ClientFormInput } from '../schemas/client.schema'
import type { Client, CreateClientInput, UpdateClientInput } from '../types/client.type'
import { parseCreditLimit } from '../utils/clientEnums'
import { toDateInputValue } from '../utils/clientAttachments'
import { InvoiceType, PaymentResponsibility } from '@/features/master-data/types'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { useUsers } from '@/features/users/hooks/useUsers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { ClientAttachmentsSection } from './ClientAttachmentsSection'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const nullableIdField = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return null
    return Number(value)
  },
}

const requiredIdField = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return 0
    return Number(value)
  },
}

const nullableNumber = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return null
    return Number(value)
  },
}

const CREATE_DEFAULTS: ClientFormInput = {
  code: '',
  user_id: null,
  name_ar: '',
  name_en: '',
  group_type: '',
  is_active: true,
  invoice_type: InvoiceType.TaxInvoice,
  phone: '',
  email: '',
  tax_number: '',
  commercial_registration: '',
  cr_expiry_date: '',
  received_via: '',
  credit_limit: null,
  credit_days: null,
  country_id: null,
  default_payment_responsibility: PaymentResponsibility.Client,
  default_agent_id: null,
  default_follow_up_user_id: 0,
  notes: '',
  account_number: '',
  address: '',
  relationship_started_at: '',
  show_in_all_branches: true,
}

function toFormValues(client: Client): ClientFormInput {
  return {
    code: client.code ?? '',
    user_id: client.user_id ?? null,
    name_ar: client.name_ar,
    name_en: client.name_en ?? '',
    group_type: client.group_type ?? '',
    is_active: client.is_active,
    invoice_type: client.invoice_type ?? InvoiceType.TaxInvoice,
    phone: client.phone ?? '',
    email: client.email ?? '',
    tax_number: client.tax_number ?? '',
    commercial_registration: client.commercial_registration ?? '',
    cr_expiry_date: client.cr_expiry_date ?? '',
    received_via: client.received_via ?? '',
    credit_limit: parseCreditLimit(client.credit_limit),
    credit_days: client.credit_days ?? null,
    country_id: client.country_id ?? null,
    default_payment_responsibility:
      client.default_payment_responsibility ?? PaymentResponsibility.Client,
    default_agent_id: client.default_agent_id ?? null,
    default_follow_up_user_id: client.default_follow_up_user_id ?? 0,
    notes: client.notes ?? '',
    account_number: client.account_number ?? '',
    address: client.address ?? '',
    relationship_started_at: toDateInputValue(client.relationship_started_at),
    show_in_all_branches: client.show_in_all_branches ?? true,
  }
}

function toPayload(data: ClientFormInput): CreateClientInput {
  return {
    code: data.code || null,
    user_id: data.user_id ?? null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    group_type: data.group_type || null,
    invoice_type: data.invoice_type,
    phone: data.phone || null,
    email: data.email || null,
    tax_number: data.tax_number || null,
    commercial_registration: data.commercial_registration || null,
    cr_expiry_date: data.cr_expiry_date || null,
    received_via: data.received_via || null,
    credit_limit: data.credit_limit ?? 0,
    credit_days: data.credit_days ?? 0,
    country_id: data.country_id ?? null,
    default_payment_responsibility: data.default_payment_responsibility,
    default_agent_id: data.default_agent_id ?? null,
    default_follow_up_user_id: data.default_follow_up_user_id,
    notes: data.notes || null,
    account_number: data.account_number || null,
    address: data.address || null,
    relationship_started_at: data.relationship_started_at || null,
    show_in_all_branches: data.show_in_all_branches,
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
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

export function ClientFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const clientId = id ? parseInt(id, 10) : 0

  const { data: client, isLoading: isLoadingClient } = useClient(isEdit ? clientId : undefined)
  const { mutate: createClient, isPending: isCreating } = useCreateClient()
  const { mutate: updateClient, isPending: isUpdating } = useUpdateClient()
  const { data: officersData } = useUsers({
    user_type: 'employee',
    status: 'active',
    per_page: 100,
  })
  const { data: portalUsersData } = useUsers({
    user_type: 'client',
    status: 'active',
    per_page: 100,
  })
  const officers = getPaginatedItems(officersData)
  const portalUsers = getPaginatedItems(portalUsersData)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<ClientFormInput>({
    resolver: zodResolver(clientSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (client) {
      reset(toFormValues(client))
    }
  }, [client, reset])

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
          onSuccess: () => navigate(`/clients/${clientId}`),
          onError: applyServerErrors,
        }
      )
    } else {
      createClient(payload, {
        onSuccess: (created) => navigate(`/clients/${created.id}`),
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
            <Link to="/clients" className="hover:text-navy-700 transition-colors">
              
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
        <Link to="/clients">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<User className="h-5 w-5" />} title={t('المعلومات الأساسية')}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('كود العميل')}</Label>
              <Input {...register('code')} placeholder="CLT001" className="font-mono" dir="ltr" />
              {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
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
              <Label>{t('نوع المجموعة')}</Label>
              <Input {...register('group_type')} placeholder={t('شركة / فرد')} />
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('الحالة')} <span className="text-red-500">*</span>
              </Label>
              <select
                className={selectClassName}
                {...register('is_active', {
                  setValueAs: (v: string) => v === 'true',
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
              <Label>{t('مسؤولية الدفع')}</Label>
              <select
                {...register('default_payment_responsibility', { valueAsNumber: true })}
                className={selectClassName}
              >
                <option value={PaymentResponsibility.Client}>{t('العميل')}</option>
                <option value={PaymentResponsibility.Agency}>{t('شركتنا')}</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>{t('بداية التعامل')}</Label>
              <Input type="date" {...register('relationship_started_at')} />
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
            <div className="space-y-2">
              <Label>{t('طريقة الاستلام')}</Label>
              <Input
                {...register('received_via')}
                placeholder={t('البريد / الفاكس / البريد الإلكتروني')}
              />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<CreditCard className="h-5 w-5" />} title={t('المعلومات المالية')}>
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
              <Label>{t('أيام الائتمان')}</Label>
              <Input
                type="number"
                {...register('credit_days', nullableNumber)}
                placeholder="30"
              />
              {errors.credit_days && (
                <p className="text-sm text-red-500">{errors.credit_days.message}</p>
              )}
            </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('الوكيل الافتراضي')}</Label>
              <Controller
                name="default_agent_id"
                control={control}
                render={({ field }) => (
                  <AgentSelect
                    value={field.value ?? null}
                    onChange={field.onChange}
                    allowEmpty
                    emptyLabel={t('— بدون وكيل —')}
                    className={selectClassName}
                  />
                )}
              />
              {isEdit && client?.default_agent && (
                <p className="text-xs text-slate-500 mt-1">
                  
                  {t('الوكيل الحالي:')} {client.default_agent.name_ar}
                  {client.default_agent.name_en ? ` (${client.default_agent.name_en})` : ''}
                </p>
              )}
              {errors.default_agent_id && (
                <p className="text-sm text-red-500">{errors.default_agent_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('مسؤول المتابعة')} <span className="text-red-500">*</span>
              </Label>
              <select
                {...register('default_follow_up_user_id', requiredIdField)}
                className={selectClassName}
              >
                <option value="">{t('— اختر موظفاً —')}</option>
                {isEdit &&
                  client?.default_follow_up_user &&
                  !officers.some((u) => u.id === client.default_follow_up_user_id) && (
                    <option value={client.default_follow_up_user.id}>
                      {client.default_follow_up_user.name} — {client.default_follow_up_user.email}
                    </option>
                  )}
                {officers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} — {user.email}
                  </option>
                ))}
              </select>
              {errors.default_follow_up_user_id && (
                <p className="text-sm text-red-500">
                  {errors.default_follow_up_user_id.message}
                </p>
              )}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('المستخدم المرتبط (بوابة العميل)')}</Label>
              <select {...register('user_id', nullableIdField)} className={selectClassName}>
                <option value="">{t('— بدون —')}</option>
                {portalUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} — {user.email}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3 pt-2 md:col-span-2">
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
          <Link to="/clients">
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

      {isEdit && clientId > 0 ? (
        <ClientAttachmentsSection clientId={clientId} allowManage />
      ) : null}
    </div>
  )
}
