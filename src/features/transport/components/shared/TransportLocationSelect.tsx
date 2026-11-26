import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { cn } from '@/lib/utils'
import { useTransportLocations } from '../../hooks/useTransportLocations'
import type { TransportLocation } from '../../types/transportLocation.type'
import {
  TRANSPORT_LOCATION_TYPE_OPTIONS,
  getTransportLocationTypeLabel,
} from '../../constants/transportOrder.constants'
import { t } from '@/i18n/t'

interface TransportLocationSelectProps {
  value: number | null | undefined
  onChange: (value: number | null, location?: TransportLocation | null) => void
  disabled?: boolean
  placeholder?: string
  defaultLocationType?: number | ''
  /** Filters saved locations by city name when the API supports `city`. */
  city?: string | null
  /** Shows only locations in this master-data city (matched by its names). */
  cityId?: number | null
  selectedFallback?: { id: number; name: string } | null
}

function locationLabel(location: {
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
  location_code?: string | null
  location_type?: number | string | null
  location_type_label?: string | null
}): string {
  return (
    location.name?.trim() ||
    location.name_ar?.trim() ||
    location.name_en?.trim() ||
    location.location_code?.trim() ||
    t('موقع')
  )
}

function locationHint(location: {
  city?: string | null
  location_type?: number | string | null
  location_type_label?: string | null
}): string | undefined {
  const type = getTransportLocationTypeLabel(location.location_type, location.location_type_label)
  const parts = [location.city?.trim(), type && type !== '—' ? type : null].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : undefined
}

export function TransportLocationSelect({
  value,
  onChange,
  disabled,
  placeholder = t('اختر موقعًا محفوظًا...'),
  defaultLocationType = '',
  city,
  cityId,
  selectedFallback,
}: TransportLocationSelectProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [locationType, setLocationType] = useState<number | ''>(defaultLocationType)
  const [showTypeFilter, setShowTypeFilter] = useState(false)

  const cityFilter = city?.trim() || undefined
  const { data, isLoading, error } = useTransportLocations({
    per_page: 50,
    search: debouncedSearch || undefined,
    location_type: locationType === '' ? undefined : locationType,
    city: cityFilter,
    city_id: cityId && cityId > 0 ? cityId : undefined,
    status: 'active',
  })
  const locations = getPaginatedItems(data)

  const options = useMemo(
    () =>
      locations.map((location) => ({
        id: location.id,
        label: locationLabel(location),
        hint: locationHint(location),
      })),
    [locations]
  )

  const selected =
    options.find((option) => option.id === value) ??
    (selectedFallback && selectedFallback.id === value
      ? { id: selectedFallback.id, label: selectedFallback.name, hint: undefined }
      : null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!open) return
    searchRef.current?.focus()
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (error) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
        
        {t('تعذر تحميل المواقع — تحقق من صلاحية عرض مواقع النقل')}
      </p>
    )
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((current) => !current)}
          className={cn(
            'input flex h-9 w-full items-center justify-between gap-2 py-1.5 text-right',
            selected ? 'text-slate-800' : 'text-slate-400'
          )}
        >
          <span className="min-w-0 truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400', open && 'rotate-180')} />
        </button>
        {value ? (
          <button
            type="button"
            disabled={disabled}
            aria-label={t('مسح الموقع')}
            onClick={() => onChange(null, null)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-1.5">
            <div className="relative">
              <Search className="absolute end-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchRef}
                className="input h-8 py-1 pe-8 text-sm"
                placeholder={t('بحث في المواقع...')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                disabled={disabled}
              />
              {isLoading ? (
                <Loader2 className="absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-slate-400" />
              ) : null}
            </div>
            <button
              type="button"
              className="mt-1 px-1 text-[11px] text-slate-400 hover:text-navy-700"
              onClick={() => setShowTypeFilter((current) => !current)}
            >
              {showTypeFilter ? t('إخفاء التصفية') : t('تصفية حسب النوع')}
            </button>
            {showTypeFilter ? (
              <div className="mt-1 flex flex-wrap gap-1">
                <TypeChip
                  active={locationType === ''}
                  onClick={() => setLocationType('')}
                  label={t('الكل')}
                />
                {TRANSPORT_LOCATION_TYPE_OPTIONS.map((option) => (
                  <TypeChip
                    key={option.value}
                    active={locationType === option.value}
                    onClick={() => setLocationType(option.value)}
                    label={t(option.label)}
                  />
                ))}
              </div>
            ) : null}
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
            <li>
              <button
                type="button"
                className="flex w-full items-center px-3 py-1.5 text-start text-sm text-slate-500 hover:bg-slate-50"
                onClick={() => {
                  onChange(null, null)
                  setOpen(false)
                }}
              >
                
                {t('بدون موقع')}
              </button>
            </li>
            {options.length === 0 && !isLoading ? (
              <li className="px-3 py-2 text-sm text-slate-400">{t('لا توجد مواقع')}</li>
            ) : (
              options.map((option) => {
                const isSelected = option.id === value
                return (
                  <li key={option.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={cn(
                        'flex w-full items-start justify-between gap-2 px-3 py-1.5 text-right hover:bg-slate-50',
                        isSelected && 'bg-navy-50'
                      )}
                      onClick={() => {
                        onChange(
                          option.id,
                          locations.find((location) => location.id === option.id) ?? null
                        )
                        setOpen(false)
                      }}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-slate-800">{t(option.label)}</span>
                        {option.hint ? (
                          <span className="block truncate text-[11px] text-slate-400">{option.hint}</span>
                        ) : null}
                      </span>
                      {isSelected ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-700" /> : null}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function TypeChip({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-2 py-0.5 text-[11px]',
        active ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      )}
    >
      {label}
    </button>
  )
}
