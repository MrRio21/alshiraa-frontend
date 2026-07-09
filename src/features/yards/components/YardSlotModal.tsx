import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Loader2 } from 'lucide-react'
import { yardSlotSchema, type YardSlotFormInput } from '../schemas/yardSlot.schema'
import { useCreateYardSlot } from '../hooks/useCreateYardSlot'
import { useUpdateYardSlot } from '../hooks/useUpdateYardSlot'
import type { YardSlot, CreateYardSlotInput, UpdateYardSlotInput } from '../types/yardSlot.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface YardSlotModalProps {
  yardId: number
  slot?: YardSlot | null
  onClose: () => void
}

const CREATE_DEFAULTS: YardSlotFormInput = {
  slot_number: '',
  zone: '',
  row: null,
  column: null,
}

function toFormValues(slot: YardSlot): YardSlotFormInput {
  return {
    slot_number: slot.slot_number,
    zone: slot.zone ?? '',
    row: slot.row,
    column: slot.column,
  }
}

function toPayload(data: YardSlotFormInput): CreateYardSlotInput {
  return {
    slot_number: data.slot_number,
    zone: data.zone || null,
    row: data.row ?? null,
    column: data.column ?? null,
  }
}

export function YardSlotModal({ yardId, slot, onClose }: YardSlotModalProps) {
  const isEdit = !!slot
  const { mutate: createSlot, isPending: isCreating } = useCreateYardSlot(yardId)
  const { mutate: updateSlot, isPending: isUpdating } = useUpdateYardSlot(yardId)
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<YardSlotFormInput>({
    resolver: zodResolver(yardSlotSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (slot) {
      reset(toFormValues(slot))
    } else {
      reset(CREATE_DEFAULTS)
    }
  }, [slot, reset])

  const onSubmit = (data: YardSlotFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateSlot(
        { id: slot.id, data: payload as UpdateYardSlotInput },
        { onSuccess: onClose },
      )
    } else {
      createSlot(payload, { onSuccess: onClose })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" dir="rtl">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 animate-slide-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-base">
            {isEdit ? 'تعديل موقع' : 'إضافة موقع جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="space-y-2">
            <Label>
              رقم الموقع <span className="text-red-500">*</span>
            </Label>
            <Input {...register('slot_number')} placeholder="A-1-1" dir="ltr" />
            {errors.slot_number && (
              <p className="text-sm text-red-500">{errors.slot_number.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>المنطقة (Zone)</Label>
            <Input {...register('zone')} placeholder="A" dir="ltr" />
            {errors.zone && <p className="text-sm text-red-500">{errors.zone.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>الصف (Row)</Label>
              <Input
                type="number"
                min={1}
                {...register('row', {
                  setValueAs: (v) => (v === '' || v === null ? null : Number(v)),
                })}
                placeholder="1"
              />
              {errors.row && <p className="text-sm text-red-500">{errors.row.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>العمود (Column)</Label>
              <Input
                type="number"
                min={1}
                {...register('column', {
                  setValueAs: (v) => (v === '' || v === null ? null : Number(v)),
                })}
                placeholder="1"
              />
              {errors.column && (
                <p className="text-sm text-red-500">{errors.column.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-[120px]">
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEdit ? 'حفظ التعديلات' : 'إضافة موقع'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
