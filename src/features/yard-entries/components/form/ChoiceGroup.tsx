import { cn } from '@/lib/utils'

/** A few exclusive choices shown side by side. */
export function ChoiceGroup<V extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string
  options: { value: V; label: string }[]
  value: V | null
  onChange: (value: V) => void
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-10 rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
            value === option.value
              ? 'border-navy-700 bg-navy-700 text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
