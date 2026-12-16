import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'

/** Any address inside the app that matches no page. */
export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center" data-testid="not-found">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
        <SearchX className="h-7 w-7 text-slate-500" aria-hidden />
      </div>
      <h1 className="text-xl font-bold text-slate-900">{t('الصفحة غير موجودة')}</h1>
      <p className="max-w-md text-sm text-slate-600">{t('الرابط غير صحيح أو أن الصفحة نُقلت أو حُذفت.')}</p>
      <Button asChild variant="outline" size="sm">
        <Link to="/">{t('العودة للرئيسية')}</Link>
      </Button>
    </div>
  )
}
