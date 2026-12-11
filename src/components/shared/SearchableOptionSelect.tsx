import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import type { ResourceOption } from '@/lib/resourceOptions'
import { filterOptions } from '@/lib/searchText'
import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'

/** Results rendered at once; typing narrows the list further. */
const MAX_VISIBLE = 100

export interface SearchableOptionSelectProps {
  options: ResourceOption[]
  isLoading?: boolean
  /** The options failed to load (shows errorMessage when given). */
  hasError?: boolean
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  placeholder?: string
  searchPlaceholder?: string
  className?: string
  errorMessage?: string
  id?: string
}

type Row = { kind: 'empty' } | { kind: 'option'; option: ResourceOption }

/** A searchable single select over options already in hand (keyboard: arrows, Enter, Escape). */
export function SearchableOptionSelect({
  options,
  isLoading = false,
  hasError = false,
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— اختر —'),
  placeholder,
  searchPlaceholder = t('ابحث بالاسم أو الكود...'),
  className,
  errorMessage,
  id,
}: SearchableOptionSelectProps) {
  const items = options

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listboxId = useId()

  const selected = items.find((item) => item.id === value) ?? null
  const matches = useMemo(() => filterOptions(items, query), [items, query])
  const visible = matches.slice(0, MAX_VISIBLE)
  const showEmptyRow = allowEmpty && query.trim() === ''
  const rows: Row[] = [
    ...(showEmptyRow ? [{ kind: 'empty' } as const] : []),
    ...visible.map((option) => ({ kind: 'option', option }) as const),
  ]

  const close = (focusTrigger = false) => {
    setOpen(false)
    setQuery('')
    if (focusTrigger) triggerRef.current?.focus()
  }

  const choose = (next: number | null) => {
    onChange(next)
    close(true)
  }

  // Close when clicking anywhere outside the control.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openList = () => {
    // With an empty query the rows are [empty?, ...items]; highlight the current value.
    const index = items.slice(0, MAX_VISIBLE).findIndex((item) => item.id === value)
    setActiveIndex(index >= 0 ? index + (allowEmpty ? 1 : 0) : 0)
    setOpen(true)
  }

  // On open, move focus into the search box.
  useEffect(() => {
    if (open) searchRef.current?.focus()
  }, [open])

  // Keep the highlighted row in view while navigating with the keyboard.
  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, open])

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((i) => Math.max(i - 1, 0))
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(Math.max(rows.length - 1, 0))
        break
      case 'Enter': {
        event.preventDefault()
        const row = rows[activeIndex]
        if (row) choose(row.kind === 'empty' ? null : row.option.id)
        break
      }
      case 'Escape':
        event.preventDefault()
        close(true)
        break
      case 'Tab':
        close()
        break
    }
  }

  if (hasError && errorMessage) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        {errorMessage}
      </p>
    )
  }

  const isDisabled = disabled || isLoading
  const triggerLabel = isLoading
    ? t('جارٍ التحميل...')
    : selected?.name ?? (value != null ? `#${value}` : placeholder ?? emptyLabel)

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={isDisabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            openList()
          }
        }}
        className={cn(
          'input flex w-full items-center justify-between gap-2 text-start disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
      >
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-slate-400')}>
          {triggerLabel}
          {selected?.code && <span className="ms-2 font-mono text-xs text-brand-steel">{selected.code}</span>}
        </span>
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />
        ) : (
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
        )}
      </button>

      {allowEmpty && selected && !open && !isDisabled && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={t('مسح الاختيار')}
          title={t('مسح الاختيار')}
          className="absolute end-9 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-navy-100 bg-white shadow-card-hover">
          <div className="relative border-b border-navy-100 p-2">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={rows[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={onSearchKeyDown}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-navy-100 bg-navy-50 py-2 pe-3 ps-8 text-sm text-navy-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>

          <ul ref={listRef} id={listboxId} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {rows.map((row, index) => {
              const isActive = index === activeIndex
              const isSelected = row.kind === 'empty' ? value == null : row.option.id === value
              return (
                <li
                  key={row.kind === 'empty' ? 'empty' : row.option.id}
                  id={`${listboxId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => choose(row.kind === 'empty' ? null : row.option.id)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 px-3 py-2 text-sm',
                    isActive ? 'bg-navy-50 text-navy-900' : 'text-slate-700',
                    row.kind === 'empty' && 'text-slate-500',
                  )}
                >
                  <Check className={cn('h-4 w-4 shrink-0 text-navy-700', !isSelected && 'invisible')} />
                  <span className="min-w-0 flex-1 truncate">
                    {row.kind === 'empty' ? emptyLabel : row.option.name}
                  </span>
                  {row.kind === 'option' && row.option.code && (
                    <span className="shrink-0 font-mono text-xs text-brand-steel">{row.option.code}</span>
                  )}
                </li>
              )
            })}

            {matches.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-slate-500" role="presentation">
                {t('لا توجد نتائج مطابقة')}
              </li>
            )}
          </ul>

          {matches.length > MAX_VISIBLE && (
            <p className="border-t border-navy-100 px-3 py-2 text-xs text-brand-steel">
              {t('يظهر أول {{shown}} من {{total}} — اكتب لتضييق النتائج', {
                shown: MAX_VISIBLE,
                total: matches.length,
              })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
