import { useMemo, useState } from 'react'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useTransportLocations } from '../../hooks/useTransportLocations'
import { TRANSPORT_LOCATION_TYPE_OPTIONS, getTransportLocationTypeLabel } from '../../constants/transportOrder.constants'
import { SearchableSelect } from './SearchableSelect'
import { selectClassName } from './formUtils'

interface TransportLocationSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  placeholder?: string
}

function locationLabel(location: {
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
  location_code?: string | null
  location_type?: number | string | null
  location_type_label?: string | null
}): string {
  const name =
    location.name?.trim() ||
    location.name_ar?.trim() ||
    location.name_en?.trim() ||
    location.location_code?.trim() ||
    'موقع'
  const type = getTransportLocationTypeLabel(location.location_type, location.location_type_label)
  return type && type !== '—' ? `${name} — ${type}` : name
}

export function TransportLocationSelect({
  value,
  onChange,
  disabled,
  placeholder = 'بدون موقع مسجّل',
}: TransportLocationSelectProps) {
  const [search, setSearch] = useState('')
  const [locationType, setLocationType] = useState<number | ''>('')
  const { data, isLoading, error } = useTransportLocations({
    per_page: 50,
    search: search || undefined,
    location_type: locationType === '' ? undefined : locationType,
    status: 'active',
  })
  const locations = getPaginatedItems(data)

  const options = useMemo(
    () =>
      locations.map((location) => ({
        value: location.id,
        label: locationLabel(location),
        hint: location.city?.trim() || undefined,
      })),
    [locations]
  )

  return (
    <div className="space-y-2">
      <select
        className={selectClassName}
        value={locationType}
        disabled={disabled}
        onChange={(event) =>
          setLocationType(event.target.value === '' ? '' : Number(event.target.value))
        }
      >
        <option value="">كل الأنواع</option>
        {TRANSPORT_LOCATION_TYPE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <SearchableSelect
        value={value}
        onChange={onChange}
        options={options}
        onSearchChange={setSearch}
        isLoading={isLoading}
        errorMessage={
          error ? 'تعذر تحميل المواقع — تحقق من صلاحية عرض مواقع النقل' : undefined
        }
        disabled={disabled}
        placeholder={placeholder}
        emptyLabel="لا توجد مواقع"
      />
    </div>
  )
}
