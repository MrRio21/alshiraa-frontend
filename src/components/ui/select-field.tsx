import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Loader2, Search } from 'lucide-react'
import { normalizeSearchText } from '@/lib/searchText'
import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'
import { fieldClasses, ICON_PAD, SEARCH_THRESHOLD, type FieldSize } from './field-styles'

/** Rows rendered at once; typing narrows the list further. */
const MAX_VISIBLE = 100

export interface SelectFieldOption<V extends string | number = string | number> {
  value: V
  label: string
  /** Secondary text on the row, searched too (a code, a balance...). */
  hint?: string
  disabled?: boolean
}

export interface SelectFieldProps<V extends string | number> {
  id?: string
  options: SelectFieldOption<V>[]
  value: V | null | '' | undefined
  onChange: (value: V | null) => void
  /** Offer an empty choice at the top (default true). */
  allowEmpty?: boolean
  /** Text of the empty choice, and of the field when nothing is chosen. */
  placeholder?: string
  searchPlaceholder?: string
  /** Force the search box on or off; by default it shows above SEARCH_THRESHOLD options. */
  searchable?: boolean
  disabled?: boolean
  loading?: boolean
  invalid?: boolean
  size?: FieldSize
  className?: string
  'aria-label'?: string
}

/** Room the open list needs below the field before it opens upward instead. */
const LIST_ROOM = 320

/**
 * Where the open list is mounted: inside an open dialog when the field is in
 * one (a modal dialog blocks clicks and focus outside itself), else <body>.
 */
function popoverHost(trigger: HTMLElement): HTMLElement {
  return trigger.closest<HTMLElement>('[role="dialog"]') ?? document.body
}

/**
 * Where the open list goes: under (or over) the field, from its start edge, in
 * the page's direction. In a dialog the list is placed against the dialog box
 * (its transform makes it the containing block), following its scroll.
 */
function popoverPlace(trigger: HTMLElement, host: HTMLElement): { style: CSSProperties; dir: 'rtl' | 'ltr' } {
  const rect = trigger.getBoundingClientRect()
  const dir = getComputedStyle(trigger).direction === 'rtl' ? 'rtl' : 'ltr'
  const below = window.innerHeight - rect.bottom
  const up = below < LIST_ROOM && rect.top > below
  const style: CSSProperties = { position: 'fixed', minWidth: rect.width }

  if (host !== document.body) {
    const box = host.getBoundingClientRect()
    const top = (up ? rect.top - 4 : rect.bottom + 4) - box.top - host.clientTop + host.scrollTop
    style.top = top
    if (up) style.transform = 'translateY(-100%)'
    if (dir === 'rtl') style.right = Math.max(box.right - rect.right - (host.offsetWidth - host.clientWidth - host.clientLeft), 0)
    else style.left = Math.max(rect.left - box.left - host.clientLeft, 0)
    return { style, dir }
  }

  if (dir === 'rtl') style.right = Math.max(window.innerWidth - rect.right, 8)
  else style.left = Math.max(rect.left, 8)
  if (up) style.bottom = window.innerHeight - rect.top + 4
  else style.top = rect.bottom + 4
  return { style, dir }
}

type Row<V extends string | number> = { kind: 'empty' } | { kind: 'option'; option: SelectFieldOption<V> }

/**
 * The one select of the app: same look as every field, our own list (not the browser's),
 * and a search box once the list is long. Keyboard: arrows, Home/End, Enter, Escape, Tab.
 */
export function SelectField<V extends string | number>({
  id,
  options,
  value,
  onChange,
  allowEmpty = true,
  placeholder = t('— اختر —'),
  searchPlaceholder = t('ابحث...'),
  searchable,
  disabled,
  loading,
  invalid,
  size = 'md',
  className,
  'aria-label': ariaLabel,
}: SelectFieldProps<V>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<{ style: CSSProperties; dir: 'rtl' | 'ltr'; host: HTMLElement } | null>(null)
  const listboxId = useId()

  const hasValue = value !== null && value !== undefined && value !== ''
  const selected = hasValue ? options.find((option) => String(option.value) === String(value)) ?? null : null
  const withSearch = searchable ?? options.length > SEARCH_THRESHOLD

  const matches = useMemo(() => {
    const terms = normalizeSearchText(query).split(' ').filter(Boolean)
    if (terms.length === 0) return options
    return options.filter((option) => {
      const haystack = normalizeSearchText(`${option.label} ${option.hint ?? ''}`)
      return terms.every((term) => haystack.includes(term))
    })
  }, [options, query])
  const visible = matches.slice(0, MAX_VISIBLE)
  const rows: Row<V>[] = [
    ...(allowEmpty && query.trim() === '' ? [{ kind: 'empty' } as const] : []),
    ...visible.map((option) => ({ kind: 'option', option }) as const),
  ]

  const close = (focusTrigger = false) => {
    setOpen(false)
    setQuery('')
    if (focusTrigger) triggerRef.current?.focus()
  }

  const choose = (row: Row<V> | undefined) => {
    if (!row || (row.kind === 'option' && row.option.disabled)) return
    onChange(row.kind === 'empty' ? null : row.option.value)
    close(true)
  }

  const openList = () => {
    const index = rows.findIndex((row) => row.kind === 'option' && selected !== null && row.option.value === selected.value)
    setActiveIndex(index >= 0 ? index : 0)
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // Escape closes only the open list, never the dialog around it: the window
  // sees the key before the dialog's own (document, capture) listener.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      setQuery('')
      triggerRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open])

  // The list lives on <body> or the open dialog (never clipped by a scrolling table); keep it next to the field.
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return
    const update = () => {
      const trigger = triggerRef.current
      if (!trigger) return
      const host = popoverHost(trigger)
      setPlace({ ...popoverPlace(trigger, host), host })
    }
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [open])

  // Focus the search box, or the list itself when there is none.
  const placed = place !== null
  useEffect(() => {
    if (!open || !placed) return
    if (withSearch) searchRef.current?.focus()
    else listRef.current?.focus()
  }, [open, placed, withSearch])

  useEffect(() => {
    if (!open || !placed) return
    listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, open, placed])

  const onListKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const last = Math.max(rows.length - 1, 0)
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, last))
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
        setActiveIndex(last)
        break
      case 'Enter':
        event.preventDefault()
        choose(rows[activeIndex])
        break
      case 'Escape':
        event.preventDefault()
        close(true)
        break
      case 'Tab':
        close()
        break
    }
  }

  const isDisabled = disabled || loading
  const pad = ICON_PAD[size]
  const triggerText = loading ? t('جارٍ التحميل...') : selected?.label ?? placeholder

  return (
    <div ref={rootRef} className={cn('relative min-w-0', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={isDisabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-invalid={invalid || undefined}
        data-value={hasValue ? String(value) : ''}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            openList()
          }
        }}
        className={cn(fieldClasses(size, invalid), pad.end, 'relative flex items-center text-start', open && !invalid && (size === 'md' ? 'border-navy-700 ring-2 ring-navy-700/20' : 'border-slate-400 ring-1 ring-slate-300'))}
      >
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-slate-400')}>
          {triggerText}
          {selected?.hint ? <span className="ms-2 text-xs text-slate-400">{selected.hint}</span> : null}
        </span>
        <span className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400', pad.iconEnd)}>
          {loading ? <Loader2 className={cn(pad.icon, 'animate-spin')} /> : <ChevronDown className={cn(pad.icon, 'transition-transform', open && 'rotate-180')} />}
        </span>
      </button>

      {open && place ? createPortal(
        <div
          ref={popoverRef}
          dir={place.dir}
          style={place.style}
          className="z-[60] w-max max-w-[min(24rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card-hover"
        >
          {withSearch ? (
            <div className="border-b border-slate-100 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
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
                  onKeyDown={onListKeyDown}
                  placeholder={searchPlaceholder}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pe-2.5 ps-8 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
                />
              </div>
            </div>
          ) : null}

          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-activedescendant={!withSearch && rows[activeIndex] ? `${listboxId}-${activeIndex}` : undefined}
            onKeyDown={withSearch ? undefined : onListKeyDown}
            className="max-h-64 overflow-y-auto py-1 focus:outline-none"
          >
            {rows.map((row, index) => {
              const isSelected = row.kind === 'empty' ? !selected : selected !== null && row.option.value === selected.value
              const isDisabledRow = row.kind === 'option' && row.option.disabled
              return (
                <li
                  key={row.kind === 'empty' ? '__empty' : String(row.option.value)}
                  id={`${listboxId}-${index}`}
                  data-index={index}
                  data-value={row.kind === 'empty' ? '' : String(row.option.value)}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={isDisabledRow || undefined}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={(event) => {
                    // Inside a <label>, a click would also re-trigger the field and reopen the list.
                    event.preventDefault()
                    choose(row)
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 px-3 py-2 text-sm',
                    index === activeIndex ? 'bg-navy-50 text-navy-900' : 'text-slate-700',
                    row.kind === 'empty' && 'text-slate-400',
                    isDisabledRow && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <Check className={cn('h-4 w-4 shrink-0 text-navy-700', !isSelected && 'invisible')} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{row.kind === 'empty' ? placeholder : row.option.label}</span>
                  {row.kind === 'option' && row.option.hint ? <span className="shrink-0 text-xs text-slate-400">{row.option.hint}</span> : null}
                </li>
              )
            })}
            {matches.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-500" role="presentation">{t('لا توجد نتائج مطابقة')}</li>
            ) : null}
          </ul>

          {matches.length > MAX_VISIBLE ? (
            <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
              {t('يظهر أول {{shown}} من {{total}} — اكتب لتضييق النتائج', { shown: MAX_VISIBLE, total: matches.length })}
            </p>
          ) : null}
        </div>,
        place.host,
      ) : null}
    </div>
  )
}
