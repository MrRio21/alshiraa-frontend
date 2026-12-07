import { useContainers } from '@/features/transport/hooks/useContainers'
import { t } from '@/i18n/t'

interface ShipmentContainerSelectProps {
  shipmentId: number | null
  value: number | null
  onChange: (containerId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

/** Loads containers from `/shipments/{shipment}/containers` for yard entry check-in. */
export function ShipmentContainerSelect({
  shipmentId,
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— اختر الحاوية —'),
  className = 'input w-full',
}: ShipmentContainerSelectProps) {
  const { data: containers = [], isLoading } = useContainers(shipmentId ?? undefined)

  return (
    <select
      className={className}
      disabled={disabled || isLoading || !shipmentId}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {containers.map((container) => (
        <option key={container.id} value={container.id}>
          {container.container_number}
          {container.container_size ? ` (${container.container_size})` : ''}
        </option>
      ))}
    </select>
  )
}
