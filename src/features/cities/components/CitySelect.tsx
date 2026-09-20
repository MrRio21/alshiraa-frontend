import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface CitySelectFallback {
  id: number
  name: string
}

interface CitySelectProps {
  value: number | null
  onChange: (cityId: number | null) => void
  countryId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  selectedFallback?: CitySelectFallback | null
}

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
  return (
    <ResourceOptionSelect
      resourcePath="cities"
      value={value}
      onChange={onChange}
      params={countryId && countryId > 0 ? { country_id: countryId } : undefined}
      disabled={disabled || (countryId != null && countryId <= 0)}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
      enabled={enabled}
      selectedFallback={selectedFallback}
      loadingLabel={t('جارٍ تحميل المدن...')}
      errorMessage={t('تعذر تحميل المدن المسجلة — تأكد من صلاحية عرض المدن.')}
    />
  )
}
