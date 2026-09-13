import { useEffect, useMemo, useState } from 'react'
import { Loader2, Search } from 'lucide-react'
import { selectClassName } from './formUtils'
import { t } from '@/i18n/t'

export interface SearchableSelectOption {
  value: number
  label: string
  hint?: string
}

interface SearchableSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  options: SearchableSelectOption[]
  onSearchChange: (search: string) => void
  isLoading?: boolean
  errorMessage?: string
  disabled?: boolean
  placeholder?: string
  emptyLabel?: string
  selectedFallback?: SearchableSelectOption | null
}

export function SearchableSelect({
  value,
  onChange,
  options,
  onSearchChange,
  isLoading = false,
  errorMessage,
  disabled = false,
  placeholder = t('اختر...'),
  emptyLabel = t('لا توجد نتائج'),
  selectedFallback,
}: SearchableSelectProps) {
  const [search, setSearch] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => onSearchChange(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search, onSearchChange])

  const mergedOptions = useMemo(() => {
    if (!selectedFallback || options.some((option) => option.value === selectedFallback.value)) {
      return options
    }
    return [selectedFallback, ...options]
  }, [options, selectedFallback])

  if (errorMessage) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        {errorMessage}
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          className="input pe-9"
          placeholder={t('بحث...')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          disabled={disabled || isLoading}
        />
        {isLoading && (
          <Loader2 className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400" />
        )}
      </div>
      <select
        className={selectClassName}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
        disabled={disabled || isLoading}
      >
        <option value="">{isLoading ? t('جارٍ التحميل...') : placeholder}</option>
        {mergedOptions.length === 0 && !isLoading ? (
          <option value="" disabled>
            {emptyLabel}
          </option>
        ) : (
          mergedOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
              {option.hint ? ` — ${option.hint}` : ''}
            </option>
          ))
        )}
      </select>
    </div>
  )
}
