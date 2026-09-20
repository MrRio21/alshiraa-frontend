import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface DepartmentSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  selectedLabel?: string | null
  className?: string
}

export function DepartmentSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر القسم —'),
  selectedLabel,
  className = 'input w-full',
}: DepartmentSelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="departments"
      value={value}
      onChange={onChange}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
      selectedFallback={
        value != null && selectedLabel ? { id: value, name: selectedLabel } : null
      }
    />
  )
}
