import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Warehouse } from 'lucide-react'
import { terminalSchema, type TerminalFormInput } from '../schemas/terminal.schema'
import { EntityStatus } from '@/features/master-data/types'
import type { CreateTerminalInput, UpdateTerminalInput } from '@/features/master-data/types'
import { usePorts } from '@/features/master-data/hooks/usePorts'
import {
  useTerminal,
  useCreateTerminal,
  useUpdateTerminal,
} from '@/features/master-data/hooks/useTerminals'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const portIdField = {
  setValueAs: (value: string) => {
    if (value === '' || Number.isNaN(Number(value))) return undefined
    return Number(value)
  },
}

const CREATE_DEFAULTS: TerminalFormInput = {
  port_id: 0,
  code: '',
  name_ar: '',
  name_en: '',
  status: EntityStatus.Active,
}

function toPayload(data: TerminalFormInput): CreateTerminalInput {
  return {
    port_id: data.port_id,
    code: data.code || null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    status: data.status,
  }
}

export function TerminalFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const terminalId = id ? parseInt(id, 10) : 0

  const { data: terminal, isLoading: isLoadingTerminal } = useTerminal(
    isEdit ? terminalId : undefined
  )
  const { data: portsData } = usePorts({ per_page: 100 })
  const ports = getPaginatedItems(portsData)
  const { mutate: createTerminal, isPending: isCreating } = useCreateTerminal()
  const { mutate: updateTerminal, isPending: isUpdating } = useUpdateTerminal()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TerminalFormInput>({
    resolver: zodResolver(terminalSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (terminal) {
      reset({
        port_id: terminal.port_id,
        code: terminal.code ?? '',
        name_ar: terminal.name_ar,
        name_en: terminal.name_en ?? '',
        status: terminal.status,
      })
    }
  }, [terminal, reset])

  const onSubmit = (data: TerminalFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateTerminal(
        { id: terminalId, data: payload as UpdateTerminalInput },
        { onSuccess: () => navigate('/terminals') }
      )
    } else {
      createTerminal(payload, { onSuccess: () => navigate('/terminals') })
    }
  }

  if (isEdit && isLoadingTerminal) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingTerminal && !terminal) {
    return <div className="p-8 text-center text-slate-500">المحطة غير موجودة</div>
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/terminals" className="hover:text-navy-700 transition-colors">
              المحطات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل' : 'محطة جديدة'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${terminal?.name_ar}` : 'إضافة محطة جديدة'}
          </h1>
        </div>
        <Link to="/terminals">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Warehouse className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">بيانات المحطة</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>
                الميناء التابع <span className="text-red-500">*</span>
              </Label>
              <select {...register('port_id', portIdField)} className={selectClassName}>
                <option value="">— اختر الميناء —</option>
                {ports.map((port) => (
                  <option key={port.id} value={port.id}>
                    {port.name_ar} ({port.code})
                  </option>
                ))}
              </select>
              {errors.port_id && (
                <p className="text-sm text-red-500">{errors.port_id.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>كود المحطة</Label>
              <Input {...register('code')} placeholder="RSGT" dir="ltr" className="font-mono" />
            </div>
            <div className="space-y-2">
              <Label>
                الاسم بالعربية <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder="محطة RSGT" />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>الاسم بالإنجليزية</Label>
              <Input {...register('name_en')} placeholder="RSGT Terminal" dir="ltr" />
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
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/terminals">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'إنشاء المحطة'}
          </Button>
        </div>
      </form>
    </div>
  )
}
