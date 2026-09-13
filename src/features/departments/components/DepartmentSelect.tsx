import { useDepartments } from '../hooks/useDepartments'
import { getPaginatedItems } from '@/lib/normalizePagination'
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

/** Active-department picker for employee create/edit. */
export function DepartmentSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر القسم —'),
  selectedLabel,
  className = 'input w-full',
}: DepartmentSelectProps) {
  const { data, isLoading } = useDepartments({ per_page: 200, status: 'active' })
  const departments = getPaginatedItems(data)
  const hasSelected = value != null && departments.some((d) => d.id === value)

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
      {!hasSelected && value != null && (
        <option value={value}>{selectedLabel || `قسم #${value}`}</option>
      )}
      {departments.map((department) => (
        <option key={department.id} value={department.id}>
          {department.name_ar}
          {department.code ? ` (${department.code})` : ''}
        </option>
      ))}
    </select>
  )
}
