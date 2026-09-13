import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useShareDailyUpdate } from '../hooks/useShareDailyUpdate'
import {
  dailyUpdateShareSchema,
  type DailyUpdateShareFormData,
} from '../schemas/dailyUpdate.schema'
import type { DailyUpdateDashboardItem } from '../types/dailyUpdate.type'
import { t } from '@/i18n/t'

interface DailyUpdateShareDialogProps {
  open: boolean
  channel: 'whatsapp' | 'email'
  row: DailyUpdateDashboardItem | null
  onClose: () => void
}

export function DailyUpdateShareDialog({
  open,
  channel,
  row,
  onClose,
}: DailyUpdateShareDialogProps) {
  const shareMutation = useShareDailyUpdate()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DailyUpdateShareFormData>({
    resolver: zodResolver(dailyUpdateShareSchema),
    defaultValues: { recipient: '', subject: '', additional_message: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ recipient: '', subject: '', additional_message: '' })
    }
  }, [open, channel, reset])

  const onSubmit = handleSubmit(async (data) => {
    if (!row?.latest_update_id) return

    await shareMutation.mutateAsync({
      id: row.latest_update_id,
      data: {
        channel,
        recipient: data.recipient || undefined,
        subject: channel === 'email' ? data.subject || undefined : undefined,
        additional_message: data.additional_message || undefined,
      },
    })
    onClose()
  })

  const title =
    channel === 'whatsapp' ? t('مشاركة عبر واتساب') : t('مشاركة عبر البريد الإلكتروني')

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              {channel === 'whatsapp' ? t('رقم الجوال') : t('البريد الإلكتروني')}
            </label>
            <input
              className="input w-full"
              placeholder={
                channel === 'whatsapp' ? '966501234567' : 'client@example.com'
              }
              {...register('recipient')}
            />
            {errors.recipient && (
              <p className="mt-1 text-sm text-red-500">{errors.recipient.message}</p>
            )}
            <p className="mt-1 text-xs text-slate-400">
              
              {t('اختياري — يُستخدم بريد/جوال العميل إن تُرك فارغًا')}
            </p>
          </div>

          {channel === 'email' && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">{t('الموضوع')}</label>
              <input
                className="input w-full"
                placeholder={t('تحديث يومي للشحنة')}
                {...register('subject')}
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              
              {t('رسالة إضافية')}
            </label>
            <textarea
              className="input min-h-[80px] w-full"
              placeholder={t('نص اختياري يُضاف للرسالة...')}
              {...register('additional_message')}
            />
          </div>

          {channel === 'whatsapp' && (
            <p className="text-xs text-slate-500">
              
              {t('سيتم فتح واتساب مع رسالة جاهزة — لا تُرسل الرسالة تلقائيًا.')}
            </p>
          )}

          <DialogFooter className="gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              
              {t('إلغاء')}
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={shareMutation.isPending}
            >
              {shareMutation.isPending && (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              )}
              {channel === 'whatsapp' ? t('تجهيز واتساب') : t('إرسال البريد')}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
