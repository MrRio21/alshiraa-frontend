import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface OverviewStatProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon: LucideIcon
  href?: string
  /** Extra content under the number (e.g. a progress bar). */
  children?: ReactNode
  /** The page's headline figure: navy tile. Use once per row. */
  emphasis?: boolean
}

export function OverviewStat({ label, value, hint, icon: Icon, href, children, emphasis }: OverviewStatProps) {
  const body = (
    <div
      className={cn(
        'h-full rounded-2xl p-4 sm:p-5 transition-shadow',
        emphasis
          ? 'bg-navy-gradient text-white shadow-navy'
          : 'bg-white border border-slate-200/70 shadow-card',
        href && (emphasis ? 'hover:shadow-lg' : 'hover:shadow-card-hover')
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-[13px] font-medium', emphasis ? 'text-white/75' : 'text-slate-500')}>{label}</p>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            emphasis ? 'bg-white/10 text-white' : 'bg-navy-50 text-navy-700'
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p
        className={cn(
          'mt-2 font-display text-[28px] font-bold leading-none tabular-nums',
          emphasis ? 'text-white' : 'text-navy-700'
        )}
      >
        {value}
      </p>
      {hint && <p className={cn('mt-2 text-xs', emphasis ? 'text-white/65' : 'text-slate-500')}>{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )

  return href ? (
    <Link to={href} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-400 rounded-2xl">
      {body}
    </Link>
  ) : (
    body
  )
}
