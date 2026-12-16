import { cn } from '@/lib/utils'
import { formatAmount } from './formatAmount'

interface AmountTextProps {
  value: string | number | null | undefined
  /** Struck through and greyed, for a cancelled document. */
  muted?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = { sm: 'text-xs', md: 'text-sm', lg: 'text-2xl' } as const

/** A money figure: fixed-width digits, always left-to-right, a dash when hidden (no prices.view). */
export function AmountText({ value, muted, size = 'md', className }: AmountTextProps) {
  return (
    <span
      dir="ltr"
      className={cn(
        'inline-block font-mono font-semibold tabular-nums',
        SIZES[size],
        muted ? 'text-slate-400 line-through' : 'text-slate-900',
        className,
      )}
    >
      {formatAmount(value)}
    </span>
  )
}
