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
  condition_on_exit: 0,
  handling_fees: 0,
  extra_fees: 0,
  storage_fees: 0,
}

function toFormValues(exit: YardExit): YardExitFormInput {
  return {
    exit_date: exit.exit_date?.slice(0, 16),
    grace_period_days: exit.grace_period_days,
    storage_fees: exit.storage_fees,
    handling_fees: exit.handling_fees,
    extra_fees: exit.extra_fees,
    condition_on_exit: exit.condition_on_exit,
    inspection_notes: exit.inspection_notes ?? '',
    receiver_name: exit.receiver_name ?? '',
    receiver_phone: exit.receiver_phone ?? '',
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
      exit_date: data.exit_date || undefined,
      grace_period_days: data.grace_period_days ?? null,
      storage_fees: data.storage_fees,
      handling_fees: data.handling_fees,
      extra_fees: data.extra_fees,
      condition_on_exit: data.condition_on_exit as CreateYardExitInput['condition_on_exit'],
      inspection_notes: clean(data.inspection_notes),
      receiver_name: clean(data.receiver_name),
      receiver_phone: clean(data.receiver_phone),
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
              <Input type="datetime-local" {...register('exit_date')} dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>أيام السماح (تجاوز تلقائي)</Label>
              <Input
                type="number"
                min={0}
                {...register('grace_period_days', {
                  setValueAs: toOptionalNum,
                })}
                placeholder="يُحسب تلقائيًا"
              />
              {errors.grace_period_days && (
                <p className="text-sm text-red-500">{errors.grace_period_days.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>رسوم التخزين</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('storage_fees', { setValueAs: toRequiredNum })}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>رسوم المناولة</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('handling_fees', { setValueAs: toRequiredNum })}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>رسوم إضافية</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('extra_fees', { setValueAs: toRequiredNum })}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>حالة البضاعة عند الخروج</Label>
            <select
              {...register('condition_on_exit', {
                setValueAs: (v) => (v === '' ? 0 : Number(v)),
              })}
              className="w-full border rounded-md px-3 py-2 text-sm bg-background"
            >
              <option value="0">سليم</option>
              <option value="1">تالف</option>
              <option value="2">تلف جزئي</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>اسم المستلِم</Label>
              <Input {...register('receiver_name')} placeholder="اسم المستلِم" />
            </div>
            <div className="space-y-2">
              <Label>رقم هاتف المستلِم</Label>
              <Input {...register('receiver_phone')} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>ملاحظات الفحص</Label>
            <Input {...register('inspection_notes')} placeholder="ملاحظات عند الخروج" />
          </div>

          <div className="space-y-2">
            <Label>ملاحظات عامة</Label>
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
