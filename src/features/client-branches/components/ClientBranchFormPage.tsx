import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, GitBranch } from 'lucide-react'
import { useCreateClientBranch } from '../hooks/useCreateClientBranch'
import { useUpdateClientBranch } from '../hooks/useUpdateClientBranch'
import { useClientBranch } from '../hooks/useClientBranch'
import { clientBranchSchema, type ClientBranchFormInput } from '../schemas/clientBranch.schema'
import type {
  ClientBranch,
  CreateClientBranchInput,
  UpdateClientBranchInput,
} from '../types/clientBranch.type'
import { useClients } from '@/features/clients/hooks/useClients'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const clientIdField = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return 0
    return Number(value)
  },
}

const CREATE_DEFAULTS: ClientBranchFormInput = {
  client_id: 0,
  name_ar: '',
  name_en: '',
}

function toFormValues(branch: ClientBranch): ClientBranchFormInput {
  return {
    client_id: branch.client_id,
    name_ar: branch.name_ar,
    name_en: branch.name_en ?? '',
  }
}

function toPayload(data: ClientBranchFormInput): CreateClientBranchInput {
  return {
    client_id: data.client_id,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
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

export function ClientBranchFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const branchId = id ? parseInt(id, 10) : 0

  const { data: branch, isLoading: isLoadingBranch } = useClientBranch(
    isEdit ? branchId : undefined
  )
  const { mutate: createBranch, isPending: isCreating } = useCreateClientBranch()
  const { mutate: updateBranch, isPending: isUpdating } = useUpdateClientBranch()
  const { data: clientsData } = useClients({ per_page: 100, status: 'active' })
  const clients = getPaginatedItems(clientsData)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ClientBranchFormInput>({
    resolver: zodResolver(clientBranchSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (branch) {
      reset(toFormValues(branch))
    }
  }, [branch, reset])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ClientBranchFormInput, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (data: ClientBranchFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateBranch(
        { id: branchId, data: payload as UpdateClientBranchInput },
        {
          onSuccess: () => navigate('/client-branches'),
          onError: applyServerErrors,
        }
      )
    } else {
      createBranch(payload, {
        onSuccess: () => navigate('/client-branches'),
        onError: applyServerErrors,
      })
    }
  }

  if (isEdit && isLoadingBranch) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingBranch && !branch) {
    return <div className="p-8 text-center text-slate-500">{t('الفرع غير موجود')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/client-branches" className="hover:text-navy-700 transition-colors">
              
              {t('العميل الفرعي')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? t('تعديل فرع') : t('إضافة عميل فرعي')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${branch?.name || branch?.name_ar}` : t('إضافة عميل فرعي جديد')}
          </h1>
        </div>
        <Link to="/client-branches">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<GitBranch className="h-5 w-5" />} title={t('بيانات العميل الفرعي')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>
                
                {t('العميل الرئيسي')} <span className="text-red-500">*</span>
              </Label>
              <select {...register('client_id', clientIdField)} className={selectClassName}>
                <option value="">{t('— اختر العميل —')}</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name || client.name_ar}
                    {client.code ? ` — ${client.code}` : ''}
                  </option>
                ))}
              </select>
              {errors.client_id && (
                <p className="text-sm text-red-500">{errors.client_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('الاسم بالعربية')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder={t('عميل فرعي')} />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('الاسم بالإنجليزية')}</Label>
              <Input {...register('name_en')} placeholder="Sub Client" dir="ltr" />
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/client-branches">
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Can permission={isEdit ? 'sub-clients.update' : 'sub-clients.store'}>
            <Button type="submit" disabled={isPending} className="min-w-[150px]">
              {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              {isEdit ? t('حفظ التعديلات') : t('إنشاء عميل فرعي')}
            </Button>
          </Can>
        </div>
      </form>
    </div>
  )
}
