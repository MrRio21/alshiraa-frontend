import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface EmployeeUserSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  selectedLabel?: string | null
  className?: string
  departmentId?: number
  queryEnabled?: boolean
  skipGlobalErrorHandler?: boolean
}

export function EmployeeUserSelect({
  value,
  onChange,
  disabled,
  selectedLabel,
  className = 'input w-full',
  departmentId,
  queryEnabled = true,
  skipGlobalErrorHandler = false,
}: EmployeeUserSelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="users"
      value={value}
      onChange={onChange}
      params={{
        user_type: 'employee',
        ...(departmentId ? { department_id: departmentId } : {}),
      }}
      disabled={disabled}
      allowEmpty
      emptyLabel={t('— اختر الموظف —')}
      className={className}
      enabled={queryEnabled && (departmentId === undefined || departmentId > 0)}
      skipGlobalErrorHandler={skipGlobalErrorHandler}
      selectedFallback={
        value != null && selectedLabel ? { id: value, name: selectedLabel } : null
      }
    />
  )
}
