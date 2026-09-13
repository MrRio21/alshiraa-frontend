import { useCities } from '../hooks/useCities'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface CitySelectFallback {
  id: number
  name: string
}

interface CitySelectProps {
  value: number | null
  onChange: (cityId: number | null) => void
  /** When set, cities are filtered via `country_id` query param. */
  countryId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  /** Kept in the list when the city is not returned by the current query. */
  selectedFallback?: CitySelectFallback | null
}

/** Simple reusable city picker; supports optional country_id filter. */
export function CitySelect({
  value,
  onChange,
  countryId,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر المدينة —'),
  className = 'input w-full',
  selectedFallback,
}: CitySelectProps) {
  const enabled = countryId == null || countryId > 0
  const { data, isLoading, error } = useCities(
    {
      per_page: 200,
      status: 'active',
      country_id: countryId && countryId > 0 ? countryId : undefined,
    },
    enabled
  )
  const cities = getPaginatedItems(data)
  const hasFallback =
    selectedFallback != null && !cities.some((city) => city.id === selectedFallback.id)

  if (error) {
    return (
      <p className="mt-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        
        {t('تعذر تحميل المدن المسجلة — تأكد من صلاحية عرض المدن.')}
      </p>
    )
  }

  return (
    <select
      className={className}
      disabled={disabled || isLoading || (countryId != null && countryId <= 0)}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && (
        <option value="">{isLoading ? t('جارٍ تحميل المدن...') : emptyLabel}</option>
      )}
      {hasFallback && (
        <option value={selectedFallback.id}>{selectedFallback.name}</option>
      )}
      {cities.map((city) => (
        <option key={city.id} value={city.id}>
          {city.name_ar || city.name}
          {city.code ? ` (${city.code})` : ''}
        </option>
      ))}
    </select>
  )
}
