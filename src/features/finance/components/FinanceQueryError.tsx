import axios from 'axios'
import { AlertCircle, RotateCcw } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'

interface Props {
  error: unknown
  forbiddenMessage: string
  errorMessage: string
  onRetry: () => void
}

export function FinanceQueryError({ error, forbiddenMessage, errorMessage, onRetry }: Props) {
  const isForbidden = axios.isAxiosError(error) && error.response?.status === 403
  return (
    <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
      <AlertCircle className={`h-12 w-12 ${isForbidden ? 'text-amber-500' : 'text-red-500'}`} />
      <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
        {isForbidden ? forbiddenMessage : errorMessage}
      </p>
      {!isForbidden && (
        <p className="text-sm text-slate-500">{getErrorMessage(error, t('تعذر تحميل البيانات'))}</p>
      )}
      <button type="button" onClick={onRetry} className="btn-primary">
        <RotateCcw className="h-4 w-4" />
        
        {t('إعادة المحاولة')}
      </button>
    </div>
  )
}
