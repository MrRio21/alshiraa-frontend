import type { UseFormRegisterReturn } from 'react-hook-form'
import { AlertTriangle } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { Field } from './Field'

/** Asks why a day or a client is corrected; tells who may not correct it that the manager can. */
export function CorrectionReason({ field, error, className }: { field: UseFormRegisterReturn; error?: string; className?: string }) {
  const canCorrect = useAuthStore((state) => state.hasPermission('yard-entries.correct'))

  if (!canCorrect) {
    return (
      <p role="status" className="flex items-start gap-1.5 self-center text-sm text-amber-700">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        {t('تغيير اليوم، أو العميل بعد تسجيل الخروج، يحتاج موافقة المدير.')}
      </p>
    )
  }
  return (
    <Field label={t('سبب التصحيح')} htmlFor="correction-reason" required error={error} className={className}>
      <Input id="correction-reason" maxLength={500} {...field} />
    </Field>
  )
}
