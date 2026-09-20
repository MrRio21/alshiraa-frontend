import { useExtraServiceTypes } from '../hooks/useExtraServiceTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'
import { localizedName } from '@/i18n/locale'

interface ExtraServiceTypeSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  enabled?: boolean
}

export function ExtraServiceTypeSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر الخدمة —'),
  className = 'input w-full',
  enabled = true,
}: ExtraServiceTypeSelectProps) {
  const { data, isLoading } = useExtraServiceTypes({ per_page: 100, status: 'active' }, enabled)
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
      data-testid="extra-service-type"
    >
      {(allowEmpty || value == null) && <option value="">{isLoading ? t('جاري التحميل...') : emptyLabel}</option>}
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {localizedName(item)}
          {item.code ? ` (${item.code})` : ''}
        </option>
      ))}
    </select>
  )
}
