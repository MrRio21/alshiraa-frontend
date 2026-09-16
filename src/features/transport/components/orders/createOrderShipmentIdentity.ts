import type { Shipment, ShipmentContainer } from '@/features/shipments/types/shipment.type'
import { SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import { formatWorkQueueShipmentType } from '../work-queue/workQueuePresentation'
import { workQueuePartyName } from '../../utils/transportWorkQueue.helpers'
import type {
  TransportWorkQueueContainer,
  TransportWorkQueueItem,
} from '../../types/transportWorkQueue.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

export interface CreateOrderShipmentIdentity {
  transactionNumber: string
  clientName: string
  typeLine: string
  shipmentMode: string | null
  cargoForm: string | null
  blNumber: string
  bayanNumber: string
  isContainerCargo: boolean
  containerCount: number
  containerCountLabel: string | null
  singleContainerNumber: string | null
}

function firstContainerNumber(
  cargoContainers: TransportWorkQueueContainer[] | null | undefined,
  shipmentContainers: ShipmentContainer[] | undefined
): string | null {
  const fromCargo = (cargoContainers ?? [])
    .map((container) => container.container_number?.trim())
    .find(Boolean)
  if (fromCargo) return fromCargo
  return (
    (shipmentContainers ?? [])
      .map((container) => container.container_number?.trim())
      .find(Boolean) ?? null
  )
}

function formatContainerCountLabel(count: number): string | null {
  if (count <= 0) return null
  if (count === 1) return t('1 حاوية')
  return `${count.toLocaleString(getDateLocale())} حاويات`
}

function shipmentTypeLine(mode?: string | null, cargoForm?: string | null): string {
  if (mode === 'air') return t(SHIPMENT_MODE_LABELS.air)
  const label = formatWorkQueueShipmentType(mode, cargoForm)
  return !label || label === '—' ? '' : label
}

export function getCreateOrderShipmentIdentity(
  item: TransportWorkQueueItem,
  shipment?: Shipment | null
): CreateOrderShipmentIdentity {
  const client = workQueuePartyName(item.client)
  const subClient = item.sub_client ? workQueuePartyName(item.sub_client) : null
  const clientName = [client !== '—' ? client : null, subClient && subClient !== '—' ? subClient : null]
    .filter(Boolean)
    .join(' · ')
  const mode = item.shipment_mode ?? shipment?.shipment_mode
  const cargoForm = item.cargo_form ?? shipment?.cargo_form
  const isContainerCargo =
    mode !== 'air' &&
    cargoForm !== 'bulk' &&
    (item.cargo.is_container_cargo || (mode === 'sea' && cargoForm === 'container'))
  const numberedContainers = isContainerCargo
    ? firstContainerNumber(item.cargo.containers, shipment?.containers)
    : null
  const containerCount = isContainerCargo
    ? item.cargo.containers_count || shipment?.containers_count || (numberedContainers ? 1 : 0)
    : 0

  return {
    transactionNumber:
      item.transaction_number || shipment?.transaction_number || `#${item.shipment_id}`,
    clientName,
    typeLine: shipmentTypeLine(mode, cargoForm),
    shipmentMode: mode ?? null,
    cargoForm: cargoForm ?? null,
    blNumber: item.bl_number?.trim() || shipment?.bl_number?.trim() || '',
    bayanNumber: item.bayan_number?.trim() || shipment?.bayan_number?.trim() || '',
    isContainerCargo,
    containerCount,
    containerCountLabel: isContainerCargo ? formatContainerCountLabel(containerCount) : null,
    singleContainerNumber:
      isContainerCargo && containerCount === 1 ? numberedContainers : null,
  }
}
