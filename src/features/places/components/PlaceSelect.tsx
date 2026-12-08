import { t } from '@/i18n/t'
import { usePlaceOptions } from '../hooks/usePlaceOptions'
import type { PlaceType } from '../types/place.type'

const GROUPS: { type: PlaceType; label: string }[] = [
  { type: 'port', label: 'الموانئ' },
  { type: 'yard', label: 'الساحات' },
  { type: 'city', label: 'المدن' },
]

interface PlaceSelectProps {
  value: number | null | undefined
  onChange: (placeId: number | null) => void
  disabled?: boolean
  emptyLabel?: string
  className?: string
}

/** One select over every place (port / yard / city), grouped by type. */
export function PlaceSelect({
  value,
  onChange,
  disabled,
  emptyLabel = t('— اختر المكان —'),
  className = 'input w-full',
}: PlaceSelectProps) {
  const { data, isLoading, error } = usePlaceOptions()
  const places = data ?? []

  if (error) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        {t('تعذر تحميل الأماكن')}
      </p>
    )
  }

  return (
    <select
      className={className}
      disabled={disabled || isLoading}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))}
    >
      <option value="">{isLoading ? t('جارٍ التحميل...') : emptyLabel}</option>
      {GROUPS.map((group) => {
        const items = places.filter((place) => place.type === group.type)
        if (items.length === 0) return null
        return (
          <optgroup key={group.type} label={t(group.label)}>
            {items.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </optgroup>
        )
      })}
    </select>
  )
}
