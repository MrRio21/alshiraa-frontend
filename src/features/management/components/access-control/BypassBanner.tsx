import { getBypassSourceLabel } from '../../utils/accessControlLabels'
import { t } from '@/i18n/t'

interface BypassBannerProps {
  source: string | null
  sources?: string[]
}

export function BypassBanner({ source, sources = [] }: BypassBannerProps) {
  const labels = (sources.length ? sources : source ? [source] : []).map(getBypassSourceLabel)

  return (
    <section className="rounded-2xl border border-cyan-200 bg-cyan-50 px-5 py-4 text-cyan-950">
      <p className="font-semibold">{t('هذا الحساب لديه تجاوز شامل لفحوصات الصلاحيات')}</p>
      {labels.length > 0 && (
        <p className="mt-1 text-sm">{t('مصدر التجاوز:')} {labels.join(' + ')}</p>
      )}
      <p className="mt-2 text-sm text-cyan-900">
        
        {t('قد يتمكن هذا الحساب من اجتياز صلاحيات جديدة غير موجودة في القائمة الحالية. عدد صلاحيات الكتالوج لا يمثل كامل صلاحيات الحساب.')}
      </p>
    </section>
  )
}
