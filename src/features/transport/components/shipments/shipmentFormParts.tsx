import { useState, type ReactNode } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

/** Shared building blocks for the transport shipment create / edit forms. */

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-red-500">{t(message)}</p>
}

export function Required() {
  return <span className="text-red-500"> *</span>
}

interface FormStepProps {
  step: number
  title: string
  /** Short hint next to the title. */
  hint?: string
  /** Right-aligned header content, e.g. a date field or a counter. */
  aside?: ReactNode
  children: ReactNode
  id?: string
}

/** A numbered, compact form section so long forms read as a short sequence. */
export function FormStep({ step, title, hint, aside, children, id }: FormStepProps) {
  return (
    <section id={id} className="card scroll-mt-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 px-5 py-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-semibold text-white">
          {step}
        </span>
        <h2 className="font-semibold text-slate-800">{title}</h2>
        {hint ? <span className="text-xs text-slate-500">{hint}</span> : null}
        {aside ? <div className="ms-auto">{aside}</div> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  )
}

interface ChoiceChipsProps<T extends string> {
  label: ReactNode
  options: readonly T[]
  labels: Record<T, string>
  registration: UseFormRegisterReturn
  error?: string
  className?: string
}

/**
 * Radio group rendered as chips — every option visible, one click to pick.
 * Bound with `register`, so it behaves like the select it replaces.
 */
export function ChoiceChips<T extends string>({
  label,
  options,
  labels,
  registration,
  error,
  className,
}: ChoiceChipsProps<T>) {
  return (
    <fieldset className={cn('space-y-1.5', className)}>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" value={option} {...registration} className="peer sr-only" />
            <span
              className={cn(
                'inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 transition-colors',
                'hover:border-navy-300 hover:bg-navy-50',
                'peer-checked:border-navy-800 peer-checked:bg-navy-800 peer-checked:text-white',
                'peer-focus-visible:ring-2 peer-focus-visible:ring-navy-700/30',
                'peer-disabled:cursor-not-allowed peer-disabled:opacity-60'
              )}
            >
              {t(labels[option])}
            </span>
          </label>
        ))}
      </div>
      <FieldError message={error} />
    </fieldset>
  )
}

interface MoreDetailsProps {
  label: string
  /** Start open — e.g. when the hidden fields already hold values. */
  defaultOpen?: boolean
  children: ReactNode
}

/** Collapsible block for optional fields that most shipments leave empty. */
export function MoreDetails({ label, defaultOpen = false, children }: MoreDetailsProps) {
  // Follows `defaultOpen` (values may load after mount) until the user toggles.
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? defaultOpen
  return (
    <div className="mt-4 border-t border-dashed border-slate-200 pt-3">
      <button
        type="button"
        onClick={() => setToggled(!open)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:text-navy-900"
        aria-expanded={open}
      >
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
        {label}
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </div>
  )
}
