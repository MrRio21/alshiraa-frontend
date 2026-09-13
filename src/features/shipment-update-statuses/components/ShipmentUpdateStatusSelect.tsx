import { useShipmentUpdateStatuses } from '@/features/shipment-update-statuses/hooks/useShipmentUpdateStatuses'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface ShipmentUpdateStatusSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  className?: string
}

export function ShipmentUpdateStatusSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  className = 'input w-full',
}: ShipmentUpdateStatusSelectProps) {
  const { data, isLoading } = useShipmentUpdateStatuses({ per_page: 100, status: 'active' })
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
      {(allowEmpty || value == null) && <option value="">{t('— اختر حالة التحديث —')}</option>}
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name_ar}
        </option>
      ))}
    </select>
  )
}
