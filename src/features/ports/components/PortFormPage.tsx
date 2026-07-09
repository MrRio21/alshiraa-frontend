import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Anchor } from 'lucide-react'
import { portSchema, type PortFormInput } from '../schemas/port.schema'
import { EntityStatus } from '@/features/master-data/types'
import type { CreatePortInput, UpdatePortInput } from '@/features/master-data/types'
import {
  usePort,
  useCreatePort,
  useUpdatePort,
} from '@/features/master-data/hooks/usePorts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const CREATE_DEFAULTS: PortFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  country: 'Saudi Arabia',
  status: EntityStatus.Active,
}

function toPayload(data: PortFormInput): CreatePortInput {
  return {
    code: data.code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    country: data.country || null,
    status: data.status,
  }
}

export function PortFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const portId = id ? parseInt(id, 10) : 0

  const { data: port, isLoading: isLoadingPort } = usePort(isEdit ? portId : undefined)
  const { mutate: createPort, isPending: isCreating } = useCreatePort()
  const { mutate: updatePort, isPending: isUpdating } = useUpdatePort()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PortFormInput>({
    resolver: zodResolver(portSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (port) {
      reset({
        code: port.code,
        name_ar: port.name_ar,
        name_en: port.name_en ?? '',
        country: port.country ?? 'Saudi Arabia',
        status: port.status,
      })
    }
  }, [port, reset])

  const onSubmit = (data: PortFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updatePort(
        { id: portId, data: payload as UpdatePortInput },
        { onSuccess: () => navigate('/ports') }
      )
    } else {
      createPort(payload, { onSuccess: () => navigate('/ports') })
    }
  }

  if (isEdit && isLoadingPort) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingPort && !port) {
    return <div className="p-8 text-center text-slate-500">الميناء غير موجود</div>
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/ports" className="hover:text-navy-700 transition-colors">
              الموانئ
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{isEdit ? 'تعديل' : 'إضافة جديد'}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${port?.name_ar}` : 'إضافة ميناء / مطار'}
          </h1>
        </div>
        <Link to="/ports">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Anchor className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">بيانات الميناء</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                الكود <span className="text-red-500">*</span>
              </Label>
              <Input {...register('code')} placeholder="SAJED" dir="ltr" className="font-mono" />
              {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>
                الاسم بالعربية <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder="ميناء جدة" />
              {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>الاسم بالإنجليزية</Label>
              <Input {...register('name_en')} placeholder="Jeddah Port" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>الدولة</Label>
              <Input {...register('country')} placeholder="Saudi Arabia" />
            </div>
            <div className="space-y-2 md:col-span-2">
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
          <Link to="/ports">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            {isEdit ? 'حفظ التعديلات' : 'إنشاء'}
          </Button>
        </div>
      </form>
    </div>
  )
}
