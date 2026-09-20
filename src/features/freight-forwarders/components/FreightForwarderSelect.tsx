import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface FreightForwarderSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

export function FreightForwarderSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر وكيل الشحن —'),
  className = 'input w-full',
}: FreightForwarderSelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="freight-forwarders"
      value={value}
      onChange={onChange}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
    />
  )
}
