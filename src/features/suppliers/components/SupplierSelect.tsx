import { useSuppliers } from '../hooks/useSuppliers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface SupplierSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

export function SupplierSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر المورد —'),
  className = 'input w-full',
}: SupplierSelectProps) {
  const { data, isLoading } = useSuppliers({ per_page: 100, status: 'active' })
  const items = getPaginatedItems(data)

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
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name_ar}
        </option>
      ))}
    </select>
  )
}
