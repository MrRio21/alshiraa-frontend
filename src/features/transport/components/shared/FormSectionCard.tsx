import { cn } from '@/lib/utils'

interface FormSectionCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  compact?: boolean
  className?: string
}

export function FormSectionCard({
  icon,
  title,
  children,
  compact = false,
  className,
}: FormSectionCardProps) {
  return (
    <div className={cn('card', compact && 'rounded-xl', className)}>
      <div
        className={cn(
          'flex items-center gap-2 border-b border-slate-100 bg-slate-50',
          compact ? 'rounded-t-xl px-3 py-2' : 'rounded-t-2xl px-6 py-4'
        )}
      >
        <span className="text-navy-700">{icon}</span>
        <h2 className={cn('font-semibold text-slate-800', compact && 'text-sm')}>{title}</h2>
      </div>
      <div className={compact ? 'p-3' : 'p-6'}>{children}</div>
    </div>
  )
}
