import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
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
import { ClientStatus } from '../utils/clientEnums'
import { InvoiceType, PaymentResponsibility } from '@/features/master-data/types'
import { useAgents } from '@/features/agents/hooks/useAgents'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const agentIdField = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return null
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
  client_code: '',
  name: '',
  name_ar: '',
  name_en: '',
  group_type: '',
  status: ClientStatus.Active,
  invoice_type: InvoiceType.TaxInvoice,
  phone: '',
  email: '',
  vat_number: '',
  cr_number: '',
  cr_expiry_date: '',
  received_via: '',
  credit_limit: null,
  credit_days: null,
  country: 'Saudi Arabia',
  default_payment_responsibility: PaymentResponsibility.Client,
  notes: '',
  show_in_all_branches: true,
}

function toFormValues(client: Client): ClientFormInput {
  return {
    client_code: client.client_code,
    name: client.name,
    name_ar: client.name_ar,
    name_en: client.name_en ?? '',
    group_type: client.group_type ?? '',
    status: client.status,
    invoice_type: client.invoice_type,
    phone: client.phone ?? '',
    email: client.email ?? '',
    vat_number: client.vat_number ?? '',
    cr_number: client.cr_number ?? '',
    cr_expiry_date: client.cr_expiry_date ?? '',
    received_via: client.received_via ?? '',
    credit_limit: client.credit_limit,
    credit_days: client.credit_days,
    country: client.country ?? '',
    default_payment_responsibility: client.default_payment_responsibility,
    default_agent_id: client.default_agent_id ?? null,
    notes: client.notes ?? '',
    show_in_all_branches: client.show_in_all_branches ?? true,
  }
}

function toPayload(data: ClientFormInput): CreateClientInput {
  return {
    client_code: data.client_code,
    name: data.name,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    group_type: data.group_type || null,
    status: data.status,
    invoice_type: data.invoice_type,
    phone: data.phone || null,
    email: data.email || null,
    vat_number: data.vat_number || null,
    cr_number: data.cr_number || null,
    cr_expiry_date: data.cr_expiry_date || null,
    received_via: data.received_via || null,
    credit_limit: data.credit_limit ?? null,
    credit_days: data.credit_days ?? null,
    country: data.country || null,
    default_payment_responsibility: data.default_payment_responsibility,
    default_agent_id: data.default_agent_id ?? null,
    notes: data.notes || null,
    show_in_all_branches: data.show_in_all_branches ?? true,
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
  const { data: agentsData } = useAgents({ per_page: 100 })
  const agents = getPaginatedItems(agentsData)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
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

  const onSubmit = (data: ClientFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateClient(
        { id: clientId, data: payload as UpdateClientInput },
        { onSuccess: () => navigate('/clients') }
      )
    } else {
      createClient(payload, { onSuccess: () => navigate('/clients') })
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
    return <div className="p-8 text-center text-slate-500">العميل غير موجود</div>
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/clients" className="hover:text-navy-700 transition-colors">
              العملاء
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل عميل' : 'عميل جديد'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${client?.name || client?.name_ar}` : 'إضافة عميل جديد'}
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isEdit ? 'تحديث بيانات العميل في النظام' : 'إدخال بيانات عميل جديد'}
          </p>
        </div>
        <Link to="/clients">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<User className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>
                كود العميل <span className="text-red-500">*</span>
              </Label>
              <Input {...register('client_code')} placeholder="CLT001" className="font-mono" />
              {errors.client_code && (
                <p className="text-sm text-red-500">{errors.client_code.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                الاسم <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name')} placeholder="اسم العميل الموحد" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>
                الاسم بالعربية <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder="شركة العميل" />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>الاسم بالإنجليزية</Label>
              <Input {...register('name_en')} placeholder="Client Company" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>نوع المجموعة</Label>
              <Input {...register('group_type')} placeholder="شركة / فرد" />
            </div>
            <div className="space-y-2">
              <Label>
                الحالة <span className="text-red-500">*</span>
              </Label>
              <select {...register('status', { valueAsNumber: true })} className={selectClassName}>
                <option value={ClientStatus.Active}>نشط</option>
                <option value={ClientStatus.Inactive}>غير نشط</option>
              </select>
              {errors.status && (
                <p className="text-sm text-red-500">{errors.status.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>نوع الفاتورة</Label>
              <select
                {...register('invoice_type', { valueAsNumber: true })}
                className={selectClassName}
              >
                <option value={InvoiceType.TaxInvoice}>فاتورة ضريبية</option>
                <option value={InvoiceType.Simplified}>مبسطة</option>
                <option value={InvoiceType.Proforma}>بروفورما</option>
              </select>
              {errors.invoice_type && (
                <p className="text-sm text-red-500">{errors.invoice_type.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>مسؤولية الدفع</Label>
              <select
                {...register('default_payment_responsibility', { valueAsNumber: true })}
                className={selectClassName}
              >
                <option value={PaymentResponsibility.Client}>العميل</option>
                <option value={PaymentResponsibility.Agency}>الوكالة</option>
              </select>
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Building2 className="h-5 w-5" />} title="معلومات التواصل">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input {...register('phone')} placeholder="0501234567" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني</Label>
              <Input {...register('email')} placeholder="client@example.com" dir="ltr" />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>طريقة الاستلام</Label>
              <Input {...register('received_via')} placeholder="البريد / الفاكس / البريد الإلكتروني" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<CreditCard className="h-5 w-5" />} title="المعلومات المالية">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>الرقم الضريبي (VAT)</Label>
              <Input
                {...register('vat_number')}
                placeholder="300000000000003"
                dir="ltr"
                maxLength={15}
              />
            </div>
            <div className="space-y-2">
              <Label>السجل التجاري (CR)</Label>
              <Input {...register('cr_number')} placeholder="1234567890" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>تاريخ انتهاء السجل</Label>
              <Input type="date" {...register('cr_expiry_date')} />
            </div>
            <div className="space-y-2">
              <Label>حد الائتمان (ر.س)</Label>
              <Input
                type="number"
                step="0.01"
                {...register('credit_limit', nullableNumber)}
                placeholder="50000"
              />
            </div>
            <div className="space-y-2">
              <Label>أيام الائتمان</Label>
              <Input
                type="number"
                {...register('credit_days', nullableNumber)}
                placeholder="30"
              />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<MapPin className="h-5 w-5" />} title="الموقع">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>الدولة</Label>
              <Input {...register('country')} placeholder="Saudi Arabia" />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Settings className="h-5 w-5" />} title="إعدادات إضافية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>الوكيل الافتراضي</Label>
              <select {...register('default_agent_id', agentIdField)} className={selectClassName}>
                <option value="">— بدون وكيل —</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name_ar}
                    {agent.commission_rate != null ? ` (${agent.commission_rate}%)` : ''}
                  </option>
                ))}
              </select>
              {isEdit && client?.default_agent && (
                <p className="text-xs text-slate-500 mt-1">
                  الوكيل الحالي: {client.default_agent.name_ar}
                  {client.default_agent.name_en ? ` (${client.default_agent.name_en})` : ''}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 pt-6">
              <input
                type="checkbox"
                {...register('show_in_all_branches')}
                className="h-5 w-5 rounded border-slate-300"
              />
              <div>
                <Label>إظهار في جميع الفروع</Label>
                <p className="text-xs text-slate-500">سيظهر هذا العميل في جميع فروع الشركة</p>
              </div>
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<FileText className="h-5 w-5" />} title="ملاحظات">
          <textarea
            {...register('notes')}
            className="w-full border rounded-md px-3 py-2 min-h-[100px] resize-none text-sm"
            placeholder="أي ملاحظات إضافية عن العميل..."
          />
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/clients">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'إنشاء العميل'}
          </Button>
        </div>
      </form>
    </div>
  )
}
