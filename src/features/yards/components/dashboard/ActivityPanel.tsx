import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { t } from '@/i18n/t'

/** Shell for the overview's "latest entries / exits" lists. */
export function ActivityPanel({
  title,
  icon: Icon,
  viewAllHref,
  isLoading,
  isEmpty,
  emptyText,
  children,
}: {
  title: string
  icon: LucideIcon
  viewAllHref: string
  isLoading?: boolean
  isEmpty: boolean
  emptyText: string
  children: ReactNode
}) {
  return (
    <section className="card flex flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-navy-700" />
          <h2 className="text-[15px] font-semibold text-slate-800">{title}</h2>
        </div>
        <Link to={viewAllHref} className="text-xs font-medium text-navy-700 hover:underline">
          {t('عرض الكل')}
        </Link>
      </header>
      {isLoading ? (
        <div className="flex flex-1 items-center justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        </div>
      ) : isEmpty ? (
        <p className="flex-1 py-10 text-center text-sm text-slate-400">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100">{children}</ul>
      )}
    </section>
  )
}

/** One row: reference on top, context under it, value + time at the end. */
export function ActivityRow({
  href,
  reference,
  context,
  aside,
  time,
}: {
  href: string
  reference: ReactNode
  context: ReactNode
  aside?: ReactNode
  time: ReactNode
}) {
  return (
    <li>
      <Link to={href} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-navy-50/60 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[13px] font-medium text-navy-700" dir="ltr">
            {reference}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{context}</p>
        </div>
        <div className="shrink-0 text-end">
          {aside && <div className="text-[13px]">{aside}</div>}
          <p className="mt-0.5 font-mono text-[11px] text-slate-400" dir="ltr">
            {time}
          </p>
        </div>
      </Link>
    </li>
  )
}
