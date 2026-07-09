import type { ContainerItemData } from '../schemas/shipment.schema'
import type { Container, CreateContainerInput } from '../types/shipment.type'
import { containersApi } from '../api/containers.api'

function toApiPayload(container: ContainerItemData): CreateContainerInput {
  const payload: CreateContainerInput = {
    container_number: container.container_number,
    goods_type: container.goods_type || undefined,
    weight_kg: container.weight_kg,
    quantity: container.quantity,
    from_city: container.from_city || undefined,
    to_city: container.to_city || undefined,
    temperature: container.temperature,
    status: container.status,
    vehicle_info: container.vehicle_info || undefined,
    driver_id: container.driver_id,
  }
  return payload
}

export async function createContainersForShipment(
  shipmentId: number,
  containers: ContainerItemData[],
  onError?: (containerNumber: string, err: unknown) => void
): Promise<void> {
  for (const container of containers) {
    try {
      await containersApi.create(shipmentId, toApiPayload(container))
    } catch (err) {
      console.error('Failed to create container:', err)
      onError?.(container.container_number, err)
    }
  }
}

export async function syncContainersForShipment(
  shipmentId: number,
  formContainers: ContainerItemData[],
  existingContainers: Container[]
): Promise<void> {
  const formIds = new Set(
    formContainers.filter((c) => c.id).map((c) => c.id as number)
  )

  for (const existing of existingContainers) {
    if (!formIds.has(existing.id)) {
      await containersApi.remove(shipmentId, existing.id)
    }
  }

  for (const container of formContainers) {
    if (container.id) {
      await containersApi.update(shipmentId, container.id, toApiPayload(container))
    } else {
      await containersApi.create(shipmentId, toApiPayload(container))
    }
  }
}
