import { useUsers } from '@/features/users/hooks/useUsers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface EmployeeUserSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  selectedLabel?: string | null
  className?: string
  /** When set, employees are requested with `department_id` (server-side filter). */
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
  const { data, isLoading } = useUsers(
    {
      user_type: 'employee',
      per_page: 100,
      ...(departmentId ? { department_id: departmentId } : {}),
    },
    {
      enabled: queryEnabled && (departmentId === undefined || departmentId > 0),
      skipGlobalErrorHandler,
    }
  )
  const users = getPaginatedItems(data).filter((u) => u.status === 1)
  const hasSelected = value != null && users.some((u) => u.id === value)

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
      <option value="">{t('— اختر الموظف —')}</option>
      {!hasSelected && value != null && selectedLabel && (
        <option value={value}>{selectedLabel}</option>
      )}
      {users.map((user) => (
        <option key={user.id} value={user.id}>
          {user.name}
        </option>
      ))}
    </select>
  )
}
