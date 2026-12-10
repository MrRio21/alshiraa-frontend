import * as React from 'react'
import { cn } from '@/lib/utils'
import { normalizeNumberText } from '@/lib/numberInput'

export interface NumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: string
  /** Receives the normalized text (Western digits, one dot). */
  onValueChange: (value: string) => void
  allowNegative?: boolean
  allowDecimal?: boolean
  /** Shown inside the field on its trailing side (e.g. %). */
  unit?: React.ReactNode
}

/**
 * Numeric field that accepts Arabic and Persian digits and the Arabic decimal
 * mark. A text field with a numeric keyboard (not type="number", which drops
 * Arabic digits), always left-to-right so digits and the unit sit correctly
 * on RTL pages.
 */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ value, onValueChange, allowNegative, allowDecimal = true, unit, className, ...props }, ref) => (
    <div className="relative" dir="ltr">
      <input
        ref={ref}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        dir="ltr"
        className={cn('input w-full text-left', unit ? 'pr-8' : null, className)}
        value={value}
        onChange={(event) => onValueChange(normalizeNumberText(event.target.value, { allowNegative, allowDecimal }))}
        {...props}
      />
      {unit ? (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">
          {unit}
        </span>
      ) : null}
    </div>
  )
)
NumberInput.displayName = 'NumberInput'
