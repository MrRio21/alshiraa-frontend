import { useCallback, useMemo, useState } from 'react'
import { useShipment, useShipments } from '@/features/shipments/hooks/useShipments'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import { SearchableSelect } from './SearchableSelect'
import { t } from '@/i18n/t'

interface ShipmentSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  onShipmentSelected?: (shipment: { id: number; client_id: number; sub_client_id?: number | null }) => void
  disabled?: boolean
}

export function ShipmentSelect({ value, onChange, onShipmentSelected, disabled }: ShipmentSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useShipments({
    search: search || undefined,
    per_page: 50,
    page: 1,
  })
  const { data: selectedShipment } = useShipment(value && value > 0 ? value : undefined)

  const shipments = getPaginatedItems(data)
  const options = useMemo(
    () =>
      shipments.map((shipment) => ({
        value: shipment.id,
        label: shipment.transaction_number || shipment.shipment_number || `#${shipment.id}`,
        hint: shipment.bl_number ?? undefined,
      })),
    [shipments]
  )

  const selectedFallback = useMemo(() => {
    if (!selectedShipment) return null
    return {
      value: selectedShipment.id,
      label:
        selectedShipment.transaction_number ||
        selectedShipment.shipment_number ||
        `#${selectedShipment.id}`,
      hint: selectedShipment.bl_number ?? undefined,
    }
  }, [selectedShipment])

  const handleChange = useCallback(
    (nextValue: number | null) => {
      onChange(nextValue)
      const shipment = shipments.find((item) => item.id === nextValue) ?? selectedShipment
      if (shipment && nextValue) {
        onShipmentSelected?.({
          id: shipment.id,
          client_id: shipment.client_id,
          sub_client_id: shipment.sub_client_id,
        })
      }
    },
    [onChange, onShipmentSelected, selectedShipment, shipments]
  )

  return (
    <SearchableSelect
      value={value}
      onChange={handleChange}
      options={options}
      onSearchChange={setSearch}
      isLoading={isLoading}
      disabled={disabled}
      placeholder={t('اختر الشحنة')}
      emptyLabel={t('لا توجد شحنات')}
      selectedFallback={selectedFallback}
      errorMessage={error ? `تعذر تحميل الشحنات — ${getErrorMessage(error)}` : undefined}
    />
  )
}
