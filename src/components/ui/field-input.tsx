import * as React from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { isDateInputType } from '@/lib/dateInput'
import { DateInput } from './date-input'
import { fieldClasses, ICON_PAD, type FieldSize } from './field-styles'

export interface FieldInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: FieldSize
  invalid?: boolean
  /** Shown at the start of the field (right in Arabic, left in English). */
  startIcon?: LucideIcon
  /** Shown at the end of the field. */
  endIcon?: LucideIcon
}

/** A text / date / search field with the shared look; icons sit on the right side for the language. */
export const FieldInput = React.forwardRef<HTMLInputElement, FieldInputProps>(
  ({ size = 'md', invalid = false, startIcon: StartIcon, endIcon: EndIcon, className, ...props }, ref) => {
    if (isDateInputType(props.type)) {
      return (
        <DateInput
          {...props}
          type={props.type}
          ref={ref}
          aria-invalid={invalid || undefined}
          className={cn(fieldClasses(size, invalid), className)}
        />
      )
    }

    const pad = ICON_PAD[size]
    const input = (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(fieldClasses(size, invalid), StartIcon && pad.start, EndIcon && pad.end, className)}
        {...props}
      />
    )
    if (!StartIcon && !EndIcon) return input

    return (
      <div className="relative min-w-0">
        {StartIcon ? <StartIcon className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400', pad.iconStart, pad.icon)} aria-hidden /> : null}
        {input}
        {EndIcon ? <EndIcon className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400', pad.iconEnd, pad.icon)} aria-hidden /> : null}
      </div>
    )
  },
)
FieldInput.displayName = 'FieldInput'
