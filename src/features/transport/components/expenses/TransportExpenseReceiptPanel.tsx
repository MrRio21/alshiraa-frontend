import { useRef, useState } from 'react'
import { FileText, Loader2, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import {
  EXPENSE_RECEIPT_LIMITS_LABEL,
  TRANSPORT_EXPENSE_PERMISSIONS,
} from '../../constants/transportExpense.constants'
import {
  useDownloadTransportExpenseReceipt,
  useRemoveTransportExpenseReceipt,
  useUploadTransportExpenseReceipt,
  useViewTransportExpenseReceipt,
} from '../../hooks/useTransportExpenses'
import { validateExpenseReceiptFile } from '../../utils/expenseFileValidation'
import {
  canManageExpenseReceipt,
  expenseHasReceipt,
} from '../../utils/transportExpense.helpers'
import type { TransportExpense } from '../../types/transportExpense.type'

interface TransportExpenseReceiptPanelProps {
  tripId: number
  orderId?: number
  expense: TransportExpense
  compact?: boolean
}

export function TransportExpenseReceiptPanel({
  tripId,
  orderId,
  expense,
  compact = false,
}: TransportExpenseReceiptPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const { mutate: upload, isPending: isUploading } = useUploadTransportExpenseReceipt()
  const { mutate: remove, isPending: isRemoving } = useRemoveTransportExpenseReceipt()
  const { mutate: viewReceipt, isPending: isViewing } = useViewTransportExpenseReceipt()
  const { mutate: downloadReceipt, isPending: isDownloading } = useDownloadTransportExpenseReceipt()
  const isBusy = isUploading || isRemoving || isViewing || isDownloading
  const hasReceipt = expenseHasReceipt(expense)
  const canManage = canManageExpenseReceipt(expense)

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const validation = validateExpenseReceiptFile(file)
    if (!validation.valid) {
      setLocalError(validation.message ?? 'ملف غير صالح')
      return
    }

    setLocalError(null)
    upload({ tripId, expenseId: expense.id, orderId, file })
  }

  const handleRemove = () => {
    if (!window.confirm('إزالة إيصال المصروف؟ الملف سيُحذف ولا يؤثر ذلك على الحالة.')) return
    remove({ tripId, expenseId: expense.id, orderId })
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-3'}>
      {!compact && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-sm font-medium text-slate-800">الإيصال</p>
          <span className="text-xs text-slate-500">{EXPENSE_RECEIPT_LIMITS_LABEL}</span>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
            hasReceipt ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {hasReceipt ? 'إيصال متوفر' : 'بدون إيصال'}
        </span>
        {hasReceipt && (
          <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.show}>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => viewReceipt({ tripId, expenseId: expense.id })}
              >
                {isViewing ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <FileText className="h-4 w-4 ml-1" />}
                عرض
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => downloadReceipt({ tripId, expenseId: expense.id })}
              >
                {isDownloading ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null}
                تنزيل
              </Button>
            </div>
          </Can>
        )}
      </div>

      {canManage && (
        <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.update}>
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="hidden"
              onChange={handleFileChange}
              disabled={isBusy}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => inputRef.current?.click()}
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin ml-1" />
              ) : (
                <Upload className="h-4 w-4 ml-1" />
              )}
              {hasReceipt ? 'استبدال الإيصال' : 'رفع إيصال'}
            </Button>
            {hasReceipt && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isBusy}
                onClick={handleRemove}
              >
                {isRemoving ? (
                  <Loader2 className="h-4 w-4 animate-spin ml-1" />
                ) : (
                  <Trash2 className="h-4 w-4 ml-1" />
                )}
                إزالة الإيصال
              </Button>
            )}
          </div>
        </Can>
      )}

      {localError && <p className="text-sm text-red-500">{localError}</p>}
      {!compact && (
        <p className="text-xs text-slate-500">
          الإيصال اختياري ولا يمنع الاعتماد أو جاهزية الفوترة.
        </p>
      )}
    </div>
  )
}
