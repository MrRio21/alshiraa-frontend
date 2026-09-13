import { useCountries } from '../hooks/useCountries'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface CountrySelectProps {
  value: number | null
  onChange: (countryId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

/** Simple reusable country picker backed by GET /countries. */
export function CountrySelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر الدولة —'),
  className = 'input w-full',
}: CountrySelectProps) {
  const { data, isLoading } = useCountries({ per_page: 100, status: 'active' })
  const countries = getPaginatedItems(data)

  return (
    <select
      className={className}
      disabled={disabled || isLoading}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {countries.map((country) => (
        <option key={country.id} value={country.id}>
          {country.name_ar}
          {country.iso2 ? ` (${country.iso2})` : ''}
        </option>
      ))}
    </select>
  )
}
