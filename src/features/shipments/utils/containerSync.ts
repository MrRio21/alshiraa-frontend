import type { ContainerItemData } from '../schemas/shipment.schema'
import type { Container, CreateContainerInput } from '../types/shipment.type'
import { containersApi } from '../api/containers.api'
import { getErrorMessage } from '@/lib/axios'

function toApiPayload(container: ContainerItemData): CreateContainerInput {
  return {
    container_number: container.container_number.trim(),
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
}

export function getValidContainers(containers: ContainerItemData[]): ContainerItemData[] {
  return containers.filter((container) => container.container_number?.trim().length > 0)
}

export async function createContainersForShipment(
  shipmentId: number,
  containers: ContainerItemData[]
): Promise<{ created: number; failed: string[] }> {
  const validContainers = getValidContainers(containers)
  const failed: string[] = []
  let created = 0

  for (const container of validContainers) {
    try {
      await containersApi.create(shipmentId, toApiPayload(container))
      created += 1
    } catch (error) {
      failed.push(
        `${container.container_number}: ${getErrorMessage(error, 'فشل إنشاء الحاوية')}`
      )
    }
  }

  return { created, failed }
}

export async function syncContainersForShipment(
  shipmentId: number,
  formContainers: ContainerItemData[],
  existingContainers: Container[]
): Promise<{ failed: string[] }> {
  const failed: string[] = []
  const validContainers = getValidContainers(formContainers)
  const formIds = new Set(validContainers.filter((c) => c.id).map((c) => c.id as number))

  for (const existing of existingContainers) {
    if (!formIds.has(existing.id)) {
      try {
        await containersApi.remove(shipmentId, existing.id)
      } catch (error) {
        failed.push(
          `${existing.container_number}: ${getErrorMessage(error, 'فشل حذف الحاوية')}`
        )
      }
    }
  }

  for (const container of validContainers) {
    try {
      if (container.id) {
        await containersApi.update(shipmentId, container.id, toApiPayload(container))
      } else {
        await containersApi.create(shipmentId, toApiPayload(container))
      }
    } catch (error) {
      failed.push(
        `${container.container_number}: ${getErrorMessage(error, 'فشل مزامنة الحاوية')}`
      )
    }
  }

  return { failed }
}
