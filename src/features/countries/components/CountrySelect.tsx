import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface CountrySelectProps {
  value: number | null
  onChange: (countryId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

export function CountrySelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر الدولة —'),
  className = 'input w-full',
}: CountrySelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="countries"
      value={value}
      onChange={onChange}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
    />
  )
}
