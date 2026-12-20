import type { ReactNode } from 'react'
import { ChevronDown, CircleAlert, Paperclip } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface PaperCardProps {
  /** Unique on the page: names the body for aria-controls. */
  id: string
  icon: ReactNode
  title: string
  /** Shown in the header while the card is closed (the number, if filled). */
  summary?: string
  hasFile: boolean
  hasError: boolean
  open: boolean
  onToggle: () => void
  children: ReactNode
}

/**
 * One paper (ID, passport, licence…) as a card whose header opens and closes
 * it. The page keeps which card is open, so opening one closes the others.
 */
export function PaperCard({ id, icon, title, summary, hasFile, hasError, open, onToggle, children }: PaperCardProps) {
  const bodyId = `paper-${id}`

  return (
    <div className={cn('card', hasError && 'border-red-300')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={bodyId}
        className={cn(
          'flex w-full items-center gap-3 bg-slate-50 px-6 py-4 text-start transition-colors hover:bg-slate-100',
          open ? 'rounded-t-2xl border-b border-slate-100' : 'rounded-2xl'
        )}
      >
        <span className="text-navy-700">{icon}</span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
        {!open && summary && (
          <span className="min-w-0 truncate text-sm text-slate-500" dir="ltr">
            {summary}
          </span>
        )}
        <span className="ms-auto flex shrink-0 items-center gap-2">
          {hasError && <CircleAlert className="h-4 w-4 text-red-500" aria-label={t('يوجد خطأ')} />}
          {hasFile && <Paperclip className="h-4 w-4 text-slate-400" aria-label={t('يوجد مرفق')} />}
          <ChevronDown className={cn('h-5 w-5 text-slate-400 transition-transform', open && 'rotate-180')} />
        </span>
      </button>
      {/* Hidden rather than unmounted: typed values and their rules stay with the form. */}
      <div id={bodyId} hidden={!open} className="p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
      </div>
    </div>
  )
}
