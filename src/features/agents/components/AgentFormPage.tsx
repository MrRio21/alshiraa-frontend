import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, UserCheck } from 'lucide-react'
import { useAgent, useCreateAgent, useUpdateAgent } from '../hooks/useAgents'
import { agentSchema, type AgentFormInput } from '../schemas/agent.schema'
import type { CreateAgentInput, UpdateAgentInput } from '../types/agent.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: AgentFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  phone: '',
  email: '',
  commission_rate: undefined,
  is_active: true,
}

export function AgentFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const agentId = id ? parseInt(id, 10) : 0
  const { data: agent, isLoading } = useAgent(isEdit ? agentId : undefined)
  const { mutate: createAgent, isPending: isCreating } = useCreateAgent()
  const { mutate: updateAgent, isPending: isUpdating } = useUpdateAgent()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AgentFormInput>({
    resolver: zodResolver(agentSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (agent) {
      reset({
        code: agent.code,
        name_ar: agent.name_ar,
        name_en: agent.name_en ?? '',
        phone: agent.phone ?? '',
        email: agent.email ?? '',
        commission_rate:
          agent.commission_rate == null ? undefined : Number(agent.commission_rate),
        is_active: isEntityActive(agent),
      })
    }
  }, [agent, reset])

  const toPayload = (data: AgentFormInput): CreateAgentInput => ({
    code: data.code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    phone: data.phone,
    email: data.email || null,
    commission_rate: data.commission_rate ?? null,
    is_active: data.is_active,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof AgentFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: AgentFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateAgent(
        { id: agentId, data: payload as UpdateAgentInput },
        { onSuccess: () => navigate('/agents'), onError: applyServerErrors }
      )
    } else {
      createAgent(payload, {
        onSuccess: () => navigate('/agents'),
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
          <Link to="/agents" className="hover:text-navy-700">
            
            {t('الوكلاء')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${agent?.name_ar}` : t('إضافة وكيل')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <UserCheck className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات الوكيل')}</h2>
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
            <Label>
              
              {t('الهاتف')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('phone')} dir="ltr" />
            {errors.phone && <p className="text-sm text-red-500">{errors.phone.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t('البريد')}</Label>
            <Input {...register('email')} dir="ltr" type="email" />
            {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>{t('نسبة العمولة %')}</Label>
            <Input
              type="number"
              step="0.01"
              {...register('commission_rate', {
                setValueAs: (v: string) =>
                  v === '' || Number.isNaN(Number(v)) ? undefined : Number(v),
              })}
            />
            {errors.commission_rate && (
              <p className="text-sm text-red-500">{errors.commission_rate.message}</p>
            )}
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
          <Link to="/agents">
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
