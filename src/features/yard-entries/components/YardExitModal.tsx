import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2, LogOut } from 'lucide-react'
import { yardExitSchema, type YardExitFormInput } from '../schemas/yardExit.schema'
import { useCreateYardExit } from '../hooks/useCreateYardExit'
import { useUpdateYardExit } from '../hooks/useUpdateYardExit'
import type { YardExit, CreateYardExitInput, UpdateYardExitInput } from '../types/yardExit.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface YardExitModalProps {
  entryId: number
  yardId?: number
  existingExit?: YardExit | null
  onClose: () => void
}

const CREATE_DEFAULTS: YardExitFormInput = {
  condition_on_exit: '',
  services_amount: 0,
  storage_amount: 0,
}

function toFormValues(exit: YardExit): YardExitFormInput {
  return {
    exited_at: exit.exited_at?.slice(0, 16),
    free_days_used: exit.free_days_used,
    storage_amount: exit.storage_amount,
    services_amount: exit.services_amount,
    condition_on_exit: exit.condition_on_exit ?? '',
    released_to_name: exit.released_to_name ?? '',
    released_to_phone: exit.released_to_phone ?? '',
    notes: exit.notes ?? '',
  }
}

const toOptionalNum = (v: string) => (v === '' || v === null ? null : Number(v))
const toRequiredNum = (v: string) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v))

export function YardExitModal({ entryId, yardId, existingExit, onClose }: YardExitModalProps) {
  const isEdit = !!existingExit
  const { mutate: createExit, isPending: isCreating } = useCreateYardExit(entryId, yardId)
  const { mutate: updateExit, isPending: isUpdating } = useUpdateYardExit(entryId)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<YardExitFormInput>({
    resolver: zodResolver(yardExitSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (existingExit) {
      reset(toFormValues(existingExit))
    } else {
      reset(CREATE_DEFAULTS)
    }
  }, [existingExit, reset])

  const onSubmit = (data: YardExitFormInput) => {
    const clean = (v: string | null | undefined) => v || null

    const payload: CreateYardExitInput = {
      exited_at: data.exited_at || undefined,
      free_days_used: data.free_days_used ?? null,
      storage_amount: data.storage_amount ?? null,
      services_amount: data.services_amount ?? null,
      condition_on_exit: clean(data.condition_on_exit),
      released_to_name: clean(data.released_to_name),
      released_to_phone: clean(data.released_to_phone),
      notes: clean(data.notes),
    }

    if (isEdit) {
      updateExit(payload as UpdateYardExitInput, { onSuccess: onClose })
    } else {
      createExit(payload, { onSuccess: onClose })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" dir="rtl">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800 text-base">
              {isEdit ? 'تعديل بيانات الخروج' : 'تسجيل خروج (Check-out)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>تاريخ الخروج</Label>
              <Input type="datetime-local" {...register('exited_at')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>أيام مجانية مستخدمة</Label>
              <Input
                type="number"
                min={0}
                {...register('free_days_used', { setValueAs: toOptionalNum })}
                placeholder="تلقائي"
              />
              {errors.free_days_used && (
                <p className="text-sm text-red-500">{errors.free_days_used.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>رسوم التخزين</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('storage_amount', { setValueAs: toRequiredNum })}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>رسوم الخدمات</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('services_amount', { setValueAs: toRequiredNum })}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>حالة البضاعة عند الخروج</Label>
            <Input {...register('condition_on_exit')} placeholder="سليم / تالف..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>اسم المستلِم</Label>
              <Input {...register('released_to_name')} placeholder="اسم المستلِم" />
            </div>
            <div className="space-y-2">
              <Label>رقم هاتف المستلِم</Label>
              <Input {...register('released_to_phone')} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <textarea
              {...register('notes')}
              rows={2}
              className="w-full border rounded-md px-3 py-2 text-sm resize-none"
              placeholder="ملاحظات إضافية..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-[140px]">
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEdit ? 'حفظ التعديلات' : 'تسجيل الخروج'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
