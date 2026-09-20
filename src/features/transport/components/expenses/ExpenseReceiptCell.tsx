import { useRef } from 'react'
import { FileText, Loader2, Paperclip } from 'lucide-react'
import { validateExpenseReceiptFile } from '../../utils/expenseFileValidation'
import { toast } from 'sonner'
import { t } from '@/i18n/t'

interface Props {
  hasReceipt: boolean
  canUpload?: boolean
  viewing?: boolean
  uploading?: boolean
  onView?: () => void
  onUpload?: (file: File) => void
  testId?: string
}

export function ExpenseReceiptCell({
  hasReceipt,
  canUpload = false,
  viewing = false,
  uploading = false,
  onView,
  onUpload,
  testId,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = viewing || uploading

  const pickFile = (file: File | undefined) => {
    if (!file || !onUpload) return
    const check = validateExpenseReceiptFile(file)
    if (!check.valid) {
      toast.error(check.message ?? t('نوع الملف غير مدعوم'))
      return
    }
    onUpload(file)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid={testId}>
      {hasReceipt && onView ? (
        <button
          type="button"
          className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900"
          title={t('عرض المستند')}
          disabled={busy}
          onClick={onView}
        >
          {viewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
          {t('مستند')}
        </button>
      ) : hasReceipt ? (
        <span className="text-emerald-700">{t('مستند')}</span>
      ) : (
        <span className="text-slate-400">{t('لا يوجد')}</span>
      )}
      {canUpload && onUpload ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            className="sr-only"
            onChange={(event) => pickFile(event.target.files?.[0])}
          />
          <button
            type="button"
            className="inline-flex items-center gap-1 text-navy-700 hover:text-navy-900"
            title={t('رفع مستند')}
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
            {t('رفع')}
          </button>
        </>
      ) : null}
    </div>
  )
}
