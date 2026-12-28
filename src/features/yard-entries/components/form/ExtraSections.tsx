import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

export interface ExtraSection {
  id: string
  label: string
  icon: React.ReactNode
  /** Something in it is filled in. */
  filled: boolean
  content: React.ReactNode
}

/**
 * What most entries leave empty, one group open at a time. Closed groups stay
 * mounted, so what was typed in them is kept and sent.
 */
export function ExtraSections({
  sections,
  open,
  onOpen,
}: {
  sections: ExtraSection[]
  open: string | null
  onOpen: (id: string | null) => void
}) {
  return (
    <div className="border-t border-slate-100 p-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="me-1 text-sm text-slate-500">{t('تفاصيل إضافية (اختياري):')}</span>
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            aria-expanded={open === section.id}
            aria-controls={`extra-${section.id}`}
            onClick={() => onOpen(open === section.id ? null : section.id)}
            className={cn(
              'flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors',
              open === section.id
                ? 'border-navy-700 bg-navy-50 text-navy-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            )}
          >
            {section.icon}
            {section.label}
            {section.filled && (
              <span className="h-2 w-2 rounded-full bg-brand-green" role="img" aria-label={t('به بيانات')} />
            )}
          </button>
        ))}
      </div>
      {sections.map((section) => (
        <div key={section.id} id={`extra-${section.id}`} hidden={open !== section.id} className="pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{section.content}</div>
        </div>
      ))}
    </div>
  )
}
