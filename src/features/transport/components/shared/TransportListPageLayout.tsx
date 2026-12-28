import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TransportListPageLayoutProps {
  children: ReactNode
  /** Pagination (or any page footer) — stays at the bottom of the viewport when content is short. */
  footer?: ReactNode
  className?: string
  contentClassName?: string
  /** Only to force a direction; by default the page follows the site's language. */
  dir?: 'rtl' | 'ltr'
}

/**
 * Shared transport list page shell.
 * Fills the main content area so pagination sits at the bottom of the page.
 */
export function TransportListPageLayout({
  children,
  footer,
  className,
  contentClassName = 'space-y-3',
  dir,
}: TransportListPageLayoutProps) {
  return (
    <div
      dir={dir}
      className={cn('flex min-h-[calc(100vh-8.5rem)] flex-col animate-slide-up', className)}
    >
      <div className={cn('flex-1', contentClassName)}>{children}</div>
      {footer ? <div className="mt-auto shrink-0 pt-4">{footer}</div> : null}
    </div>
  )
}
