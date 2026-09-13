import { AlertCircle, CheckCircle2, Inbox, RefreshCw } from 'lucide-react'
import { t } from '@/i18n/t'

export function ManagementSkeleton({ rows = 4, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={`space-y-3 ${className}`} aria-busy="true" aria-label={t('جارٍ التحميل')}>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 animate-pulse rounded-xl bg-slate-100"
          style={{ animationDelay: `${index * 60}ms` }}
        />
      ))}
    </div>
  )
}

export function ManagementErrorState({
  message = t('تعذر تحميل بيانات الإدارة'),
  onRetry,
}: {
  message?: string
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
      <AlertCircle className="h-8 w-8 text-slate-400" />
      <p className="text-sm font-medium text-slate-700">{message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          
          {t('إعادة المحاولة')}
        </button>
      )}
    </div>
  )
}

export function ManagementEmptyState({
  title,
  description,
  tone = 'neutral',
}: {
  title: string
  description?: string
  tone?: 'neutral' | 'positive'
}) {
  const Icon = tone === 'positive' ? CheckCircle2 : Inbox
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          tone === 'positive' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
        }`}
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-semibold text-slate-700">{title}</h3>
      {description && <p className="max-w-md text-sm text-slate-500">{description}</p>}
    </div>
  )
}
