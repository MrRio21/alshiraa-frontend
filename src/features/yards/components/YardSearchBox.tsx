import { Loader2, Search, X } from 'lucide-react'
import { t } from '@/i18n/t'

/** Shorter than this finds nearly everything. */
export const MIN_YARD_SEARCH = 2

/** The search field of the overview and the map; Escape clears it. */
export function YardSearchBox({
  value,
  onChange,
  onEnter,
  isSearching,
  label,
  className,
}: {
  value: string
  onChange: (value: string) => void
  onEnter?: () => void
  isSearching?: boolean
  label: string
  className?: string
}) {
  return (
    <div role="search" className={className}>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={100}
          className="input h-11 pe-10 ps-10"
          aria-label={label}
          placeholder={t('رقم الحاوية أو الدخول، العميل، السائق، اللوحة، البيان، أو المكان مثل A2')}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onChange('')
            if (event.key === 'Enter') {
              event.preventDefault()
              onEnter?.()
            }
          }}
        />
        {isSearching ? (
          <Loader2 className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-navy-700" aria-hidden />
        ) : (
          value && (
            <button
              type="button"
              className="absolute end-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:bg-slate-100"
              onClick={() => onChange('')}
              aria-label={t('مسح البحث')}
            >
              <X className="h-4 w-4" />
            </button>
          )
        )}
      </div>
    </div>
  )
}
