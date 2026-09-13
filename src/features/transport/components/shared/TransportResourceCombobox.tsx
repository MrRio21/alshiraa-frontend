import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronDown, Loader2, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

export interface TransportResourceOption {
  value: number
  primary: string
  code: string | null
}

interface TransportResourceComboboxProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  options: TransportResourceOption[]
  onSearchChange: (search: string) => void
  isLoading?: boolean
  errorMessage?: string
  disabled?: boolean
  placeholder?: string
  emptyLabel?: string
  searchPlaceholder?: string
  selectedFallback?: TransportResourceOption | null
}

function selectedText(option: TransportResourceOption): string {
  const code = option.code?.trim()
  if (code && code !== option.primary) return `${option.primary} · ${code}`
  return option.primary
}

function AvailabilityBadge() {
  return (
    <span className="shrink-0 rounded-md bg-emerald-50 px-1.5 py-0 text-[11px] font-medium leading-5 text-emerald-700">
      
      {t('متاح')}
    </span>
  )
}

function OptionRow({
  option,
  selected,
  highlighted,
  onSelect,
  onHighlight,
}: {
  option: TransportResourceOption
  selected: boolean
  highlighted: boolean
  onSelect: () => void
  onHighlight: () => void
}) {
  const code = option.code?.trim()
  return (
    <li role="option" aria-selected={selected}>
      <button
        type="button"
        onMouseEnter={onHighlight}
        onClick={onSelect}
        className={cn(
          'flex h-9 w-full items-center gap-2 px-2.5 text-right transition-colors',
          highlighted ? 'bg-navy-50' : 'bg-transparent',
          selected && !highlighted ? 'bg-slate-50' : ''
        )}
      >
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
          {option.primary}
        </span>
        {code && code !== option.primary ? (
          <span dir="ltr" className="shrink-0 font-mono text-xs text-slate-500">
            {code}
          </span>
        ) : null}
        <AvailabilityBadge />
      </button>
    </li>
  )
}

export function TransportResourceCombobox({
  value,
  onChange,
  options,
  onSearchChange,
  isLoading = false,
  errorMessage,
  disabled = false,
  placeholder = t('اختر...'),
  emptyLabel = t('لا توجد نتائج'),
  searchPlaceholder = t('بحث...'),
  selectedFallback,
}: TransportResourceComboboxProps) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [highlighted, setHighlighted] = useState(0)

  const mergedOptions = useMemo(() => {
    if (!selectedFallback || options.some((option) => option.value === selectedFallback.value)) {
      return options
    }
    return [selectedFallback, ...options]
  }, [options, selectedFallback])

  const selected = mergedOptions.find((option) => option.value === value) ?? null

  useEffect(() => {
    const timer = window.setTimeout(() => onSearchChange(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search, onSearchChange])

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus())
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (errorMessage) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
        {errorMessage}
      </p>
    )
  }

  const highlightIndex =
    mergedOptions.length === 0 ? 0 : Math.min(highlighted, mergedOptions.length - 1)

  const commit = (next: number | null) => {
    onChange(next)
    setOpen(false)
    setSearch('')
    setHighlighted(0)
  }

  const toggleOpen = () => {
    if (disabled) return
    if (open) {
      setOpen(false)
      return
    }
    setHighlighted(0)
    setOpen(true)
  }

  const moveHighlight = (delta: number) => {
    if (mergedOptions.length === 0) return
    setHighlighted((current) => {
      const next = (current + delta + mergedOptions.length) % mergedOptions.length
      return next
    })
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={toggleOpen}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-right text-sm shadow-[var(--shadow-xs)] transition-all duration-150',
          'focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-slate-300'
        )}
      >
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-sm',
            selected ? 'font-medium text-slate-800' : 'text-slate-400'
          )}
        >
          {selected ? selectedText(selected) : placeholder}
        </span>
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />
        ) : selected && !disabled ? (
          <span
            role="button"
            tabIndex={-1}
            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              commit(null)
            }}
          >
            <X className="h-3.5 w-3.5" />
          </span>
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="relative border-b border-slate-100 p-2">
            <Search className="pointer-events-none absolute end-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pe-8 ps-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  moveHighlight(1)
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  moveHighlight(-1)
                } else if (event.key === 'Enter') {
                  event.preventDefault()
                  const option = mergedOptions[highlightIndex]
                  if (option) commit(option.value)
                }
              }}
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {mergedOptions.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-500">
                {isLoading ? t('جارٍ التحميل...') : emptyLabel}
              </li>
            ) : (
              mergedOptions.map((option, index) => (
                <OptionRow
                  key={option.value}
                  option={option}
                  selected={option.value === value}
                  highlighted={index === highlightIndex}
                  onHighlight={() => setHighlighted(index)}
                  onSelect={() => commit(option.value)}
                />
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
