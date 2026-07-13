import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateService } from '../api/dailyUpdateService'
import { getErrorMessage } from '@/lib/axios'
import type { DailyUpdateSharePayload } from '../types/dailyUpdate.type'

export function useShareDailyUpdate() {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: DailyUpdateSharePayload }) =>
      dailyUpdateService.share(id, data),
    onSuccess: (result, variables) => {
      if (variables.data.channel === 'whatsapp' && result.whatsapp_url) {
        window.open(result.whatsapp_url, '_blank', 'noopener,noreferrer')
        toast.success('تم تجهيز رسالة واتساب')
        return
      }
      if (variables.data.channel === 'email') {
        if (result.status === 'sent') {
          toast.success('تم إرسال البريد الإلكتروني')
        } else {
          toast.info('تم تجهيز البريد الإلكتروني')
        }
      }
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل مشاركة التحديث'))
    },
  })
}
