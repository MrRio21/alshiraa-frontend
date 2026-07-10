import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { X, Loader2, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { yardExitSchema, type YardExitFormInput } from '../schemas/yardExit.schema'
import { yardExitService } from '../api/yardExitService'
import type { CreateYardExitInput } from '../types/yardExit.type'
import { getEntrySlot, type YardEntry } from '../types/yardEntry.type'
import { yardEntryKeys, yardExitKeys, yardSlotKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface YardOutboundExitModalProps {
  entries: YardEntry[]
  defaultHandlingFee: number
  defaultExtraFee: number
  onClose: () => void
  onDone: (result: { succeededIds: number[]; failedIds: number[] }) => void
}

const toOptionalNum = (v: string) => (v === '' || v === null ? null : Number(v))
const toRequiredNum = (v: string) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v))

/**
 * Executes real per-entry checkouts entry-by-entry (`POST /yard-entries/{id}/exit` × N).
 * There is no batch-exit endpoint — each call is independent and its
 * success/failure is tracked separately, matching the backend's behaviour.
 */
export function YardOutboundExitModal({
  entries,
  defaultHandlingFee,
  defaultExtraFee,
  onClose,
  onDone,
}: YardOutboundExitModalProps) {
  const queryClient = useQueryClient()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<YardExitFormInput>({
    resolver: zodResolver(yardExitSchema),
    defaultValues: {
      handling_fees: defaultHandlingFee,
      extra_fees: defaultExtraFee,
      condition_on_exit: 0,
    },
  })

  useEffect(() => {
    reset({
      handling_fees: defaultHandlingFee,
      extra_fees: defaultExtraFee,
      condition_on_exit: 0,
    })
  }, [defaultHandlingFee, defaultExtraFee, reset])

  const onSubmit = async (data: YardExitFormInput) => {
    const payload: CreateYardExitInput = {
      exit_date: data.exit_date || undefined,
      grace_period_days: data.grace_period_days ?? null,
      handling_fees: data.handling_fees,
      extra_fees: data.extra_fees,
      condition_on_exit: data.condition_on_exit as CreateYardExitInput['condition_on_exit'],
      receiver_name: data.receiver_name || null,
      receiver_phone: data.receiver_phone || null,
      inspection_notes: data.inspection_notes || null,
      notes: data.notes || null,
    }

    setIsSubmitting(true)
    const results = await Promise.allSettled(
      entries.map((entry) => yardExitService.create(entry.id, payload))
    )
    setIsSubmitting(false)

    const succeededIds: number[] = []
    const failedIds: number[] = []
    const failureMessages: string[] = []

    results.forEach((result, index) => {
      const entry = entries[index]
      if (result.status === 'fulfilled') {
        succeededIds.push(entry.id)
      } else {
        failedIds.push(entry.id)
        failureMessages.push(
          `${entry.entry_reference_number}: ${getErrorMessage(result.reason, 'فشل تسجيل الخروج')}`
        )
      }
    })

    const affectedYardIds = new Set<number>()
    for (const entry of entries) {
      const yardId = getEntrySlot(entry)?.yard_id
      if (yardId) affectedYardIds.add(yardId)
    }

    queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
    queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
    for (const yardId of affectedYardIds) {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
    }

    if (succeededIds.length > 0) {
      toast.success(`تم تسجيل خروج ${succeededIds.length} طلبية بنجاح`)
    }
    if (failedIds.length > 0) {
      toast.error(
        `فشل تسجيل خروج ${failedIds.length} طلبية: ${failureMessages.slice(0, 2).join(' | ')}`
      )
    }

    onDone({ succeededIds, failedIds })
    if (failedIds.length === 0) {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" dir="rtl">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800 text-base">
              تسجيل خروج {entries.length} طلبية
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

        <div className="px-6 pt-4">
          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 mb-2">
            سيتم تنفيذ الخروج لكل طلبية بشكل مستقل (طلب منفصل لكل رمز) — يمكن أن تنجح بعض الطلبيات
            وتفشل أخرى.
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {entries.map((e) => (
              <span
                key={e.id}
                className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full"
                dir="ltr"
              >
                {e.entry_reference_number}
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 pt-2 space-y-4">
          <div className="grid grid-cols-3 gap-3">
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
            <div className="space-y-2">
              <Label>أيام السماح</Label>
              <Input
                type="number"
                min={0}
                {...register('grace_period_days', { setValueAs: toOptionalNum })}
                placeholder="تلقائي"
              />
              {errors.grace_period_days && (
                <p className="text-sm text-red-500">{errors.grace_period_days.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>حالة البضاعة عند الخروج</Label>
            <select
              {...register('condition_on_exit', { setValueAs: (v) => (v === '' ? 0 : Number(v)) })}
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

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              إغلاق
            </Button>
            <Button type="submit" disabled={isSubmitting} className="min-w-[160px]">
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              تنفيذ الخروج ({entries.length})
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
