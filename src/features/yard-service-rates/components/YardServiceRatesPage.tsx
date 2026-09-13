import { getErrorMessage } from '@/lib/axios'
import { useYardServiceRates } from '../hooks/useYardServiceRates'
import { YardServiceRatesSection } from './YardServiceRatesSection'
import { t } from '@/i18n/t'

export function YardServiceRatesPage() {
  const { error } = useYardServiceRates({ per_page: 1 })

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <YardServiceRatesSection />
    </div>
  )
}
