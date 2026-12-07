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
import { t } from '@/i18n/t'
import { localInputToIso } from '../utils/yardStay'

interface YardOutboundExitModalProps {
  entries: YardEntry[]
  /** null = let the backend compute services per entry (entry services + handling). */
  defaultServicesAmount: number | null
  onClose: () => void
  onDone: (result: { succeededIds: number[]; failedIds: number[] }) => void
}

const toOptionalNum = (v: string) => (v === '' || v === null ? null : Number(v))

/**
 * Executes real per-entry checkouts entry-by-entry (`POST /yard-entries/{id}/exit` × N).
 */
export function YardOutboundExitModal({
  entries,
  defaultServicesAmount,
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
      services_amount: defaultServicesAmount,
      condition_on_exit: '',
    },
  })

  useEffect(() => {
    reset({
      services_amount: defaultServicesAmount,
      condition_on_exit: '',
    })
  }, [defaultServicesAmount, reset])

  const onSubmit = async (data: YardExitFormInput) => {
    const payload: CreateYardExitInput = {
      exited_at: localInputToIso(data.exited_at) ?? undefined,
      free_days_used: data.free_days_used ?? null,
      storage_amount: data.storage_amount ?? null,
      services_amount: data.services_amount ?? null,
      condition_on_exit: data.condition_on_exit || null,
      released_to_name: data.released_to_name || null,
      released_to_phone: data.released_to_phone || null,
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
          `${entry.entry_number}: ${getErrorMessage(result.reason, t('فشل تسجيل الخروج'))}`
        )
      }
    })

    const affectedYardIds = new Set<number>()
    for (const entry of entries) {
      const yId = entry.yard_id ?? getEntrySlot(entry)?.yard_id
      if (yId) affectedYardIds.add(yId)
    }

    queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
    queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
    for (const yId of affectedYardIds) {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yId) })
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-3 sm:mx-4 animate-slide-up max-h-[min(90vh,calc(100dvh-1.5rem))] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 border-b border-slate-100 sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <LogOut className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800 text-base">
              
              {t('تسجيل خروج')} {entries.length}  {t('طلبية')}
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
            
            {t('سيتم تنفيذ الخروج لكل طلبية بشكل مستقل — يمكن أن تنجح بعض الطلبيات وتفشل أخرى.')}
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {entries.map((e) => (
              <span
                key={e.id}
                className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full"
                dir="ltr"
              >
                {e.entry_number}
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 pt-2 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t('رسوم الخدمات')}</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                {...register('services_amount', { setValueAs: toOptionalNum })}
                placeholder={t('تلقائي: خدمات الإدخال + المناولة')}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('أيام مجانية مستخدمة')}</Label>
              <Input
                type="number"
                min={0}
                {...register('free_days_used', { setValueAs: toOptionalNum })}
                placeholder={t('تلقائي')}
              />
              {errors.free_days_used && (
                <p className="text-sm text-red-500">{errors.free_days_used.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('حالة البضاعة عند الخروج')}</Label>
            <Input {...register('condition_on_exit')} placeholder={t('سليم / تالف...')} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t('اسم المستلِم')}</Label>
              <Input {...register('released_to_name')} placeholder={t('اسم المستلِم')} />
            </div>
            <div className="space-y-2">
              <Label>{t('رقم هاتف المستلِم')}</Label>
              <Input {...register('released_to_phone')} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('ملاحظات')}</Label>
            <Input {...register('notes')} placeholder={t('ملاحظات عند الخروج')} />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              
              {t('إغلاق')}
            </Button>
            <Button type="submit" disabled={isSubmitting} className="w-full min-w-0 sm:w-auto sm:min-w-[160px]">
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
              
              {t('تنفيذ الخروج (')}{entries.length})
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
