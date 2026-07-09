import { useNavigate } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type KpiVariant = 'navy' | 'blue' | 'success' | 'warning' | 'info'

interface KpiTrend {
  value: number
  label: string
  direction: 'up' | 'down' | 'neutral'
}

export interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: KpiTrend | null
  icon: LucideIcon
  variant: KpiVariant
  href?: string
}

const SPARKLINE_HEIGHTS = [40, 65, 45, 80, 55, 90, 70]

const VARIANT_ICON_CLASSES: Record<KpiVariant, string> = {
  navy: 'bg-navy-gradient shadow-navy',
  blue: 'bg-card-gradient shadow-navy',
  success: 'bg-success-gradient',
  warning: 'bg-warning-gradient',
  info: 'bg-info-gradient',
}

const VARIANT_BAR_CLASSES: Record<KpiVariant, string> = {
  navy: 'bg-[#1B4F9C]/20',
  blue: 'bg-blue-400/20',
  success: 'bg-green-400/20',
  warning: 'bg-amber-400/20',
  info: 'bg-cyan-400/20',
}

export function KpiCard({
  title,
  value,
  subtitle,
  trend,
  icon: Icon,
  variant,
  href,
}: KpiCardProps) {
  const navigate = useNavigate()

  return (
    <div
      className={cn('card-hover p-5', href && 'cursor-pointer group')}
      onClick={() => href && navigate(href)}
      onKeyDown={(e) => {
        if (href && (e.key === 'Enter' || e.key === ' ')) {
          navigate(href)
        }
      }}
      role={href ? 'button' : undefined}
      tabIndex={href ? 0 : undefined}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className={cn(
            'w-11 h-11 rounded-2xl flex items-center justify-center shadow-md',
            VARIANT_ICON_CLASSES[variant]
          )}
        >
          <Icon className="w-5 h-5 text-white" />
        </div>
        {trend && (
          <span
            className={cn(
              'badge text-xs',
              trend.direction === 'up' && 'badge-success',
              trend.direction === 'down' && 'badge-danger',
              trend.direction === 'neutral' && 'badge-neutral'
            )}
          >
            {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '—'}
            {Math.abs(trend.value)}%
          </span>
        )}
      </div>

      <div>
        <p className="text-3xl font-bold text-slate-800 mono">{value}</p>
        <p className="text-sm font-medium text-slate-600 mt-0.5">{title}</p>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>

      <div className="flex items-end gap-0.5 mt-4 h-8">
        {SPARKLINE_HEIGHTS.map((h, i) => (
          <div
            key={i}
            className={cn(
              'flex-1 rounded-sm transition-all duration-300 group-hover:opacity-100 opacity-60',
              VARIANT_BAR_CLASSES[variant]
            )}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  )
}
