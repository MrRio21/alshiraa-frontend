import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, UserCheck, Percent } from 'lucide-react'
import { useCreateAgent } from '../hooks/useCreateAgent'
import { useUpdateAgent } from '../hooks/useUpdateAgent'
import { useAgent } from '../hooks/useAgent'
import { agentSchema, type AgentFormInput } from '../schemas/agent.schema'
import type { Agent, CreateAgentInput, UpdateAgentInput } from '../types/agent.type'
import { EntityStatus } from '@/features/master-data/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const optionalNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? undefined : Number(value),
}

const CREATE_DEFAULTS: AgentFormInput = {
  name_ar: '',
  name_en: '',
  phone: '',
  email: '',
  status: EntityStatus.Active,
}

function toFormValues(agent: Agent): AgentFormInput {
  return {
    name_ar: agent.name_ar,
    name_en: agent.name_en,
    phone: agent.phone ?? '',
    email: agent.email ?? '',
    commission_rate: agent.commission_rate ?? undefined,
    status: agent.status,
  }
}

function toPayload(data: AgentFormInput): CreateAgentInput {
  return {
    name_ar: data.name_ar,
    name_en: data.name_en,
    phone: data.phone || null,
    email: data.email || null,
    commission_rate: data.commission_rate ?? null,
    status: data.status,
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

export function AgentFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const agentId = id ? parseInt(id, 10) : 0

  const { data: agent, isLoading: isLoadingAgent } = useAgent(isEdit ? agentId : undefined)
  const { mutate: createAgent, isPending: isCreating } = useCreateAgent()
  const { mutate: updateAgent, isPending: isUpdating } = useUpdateAgent()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AgentFormInput>({
    resolver: zodResolver(agentSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (agent) {
      reset(toFormValues(agent))
    }
  }, [agent, reset])

  const onSubmit = (data: AgentFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateAgent(
        { id: agentId, data: payload as UpdateAgentInput },
        { onSuccess: () => navigate('/agents') }
      )
    } else {
      createAgent(payload, { onSuccess: () => navigate('/agents') })
    }
  }

  if (isEdit && isLoadingAgent) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingAgent && !agent) {
    return <div className="p-8 text-center text-slate-500">الوكيل غير موجود</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/agents" className="hover:text-navy-700 transition-colors">
              الوكلاء
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل وكيل' : 'وكيل جديد'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${agent?.name_ar}` : 'إضافة وكيل جديد'}
          </h1>
        </div>
        <Link to="/agents">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormSectionCard icon={<UserCheck className="h-5 w-5" />} title="المعلومات الأساسية">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                الاسم بالعربية <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder="أحمد محمد" />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                الاسم بالإنجليزية <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_en')} placeholder="Ahmed Mohamed" dir="ltr" />
              {errors.name_en && (
                <p className="text-sm text-red-500">{errors.name_en.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input {...register('phone')} placeholder="0501234567" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني</Label>
              <Input {...register('email')} placeholder="agent@example.com" dir="ltr" />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard icon={<Percent className="h-5 w-5" />} title="العمولة والحالة">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>نسبة العمولة (%)</Label>
              <Input
                type="number"
                step="0.01"
                {...register('commission_rate', optionalNumber)}
                placeholder="2.5"
              />
              {errors.commission_rate && (
                <p className="text-sm text-red-500">{errors.commission_rate.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>الحالة</Label>
              <select
                {...register('status', { valueAsNumber: true })}
                className={selectClassName}
              >
                <option value={EntityStatus.Active}>نشط</option>
                <option value={EntityStatus.Inactive}>غير نشط</option>
              </select>
            </div>
          </div>
        </FormSectionCard>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/agents">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'إنشاء الوكيل'}
          </Button>
        </div>
      </form>
    </div>
  )
}
