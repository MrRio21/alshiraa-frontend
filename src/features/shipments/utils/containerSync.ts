/**
 * Nested container sync via `/shipments/:id/containers`.
 */
import { shipmentContainerService } from '../api/shipmentContainerService'
import type { CreateShipmentContainerInput, ShipmentContainer } from '../types/shipment.type'
import type { ContainerItemData } from '../schemas/shipment.schema'

export function getValidContainers(
  containers: ContainerItemData[] | undefined
): ContainerItemData[] {
  return (containers ?? []).filter((c) => c.container_number?.trim())
}

function assignIfPresent<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | null | undefined
) {
  if (value == null) return
  if (typeof value === 'string' && value.trim() === '') return
  target[key] = value
}

function toCreateInput(item: ContainerItemData): CreateShipmentContainerInput {
  const payload: CreateShipmentContainerInput = {
    container_number: item.container_number.trim(),
  }
  assignIfPresent(payload, 'container_size', item.container_size?.trim() || null)
  assignIfPresent(payload, 'container_type', item.container_type?.trim() || null)
  assignIfPresent(payload, 'seal_number', item.seal_number?.trim() || null)
  assignIfPresent(payload, 'gross_weight', item.gross_weight)
  if (item.current_status) payload.current_status = item.current_status
  assignIfPresent(payload, 'notes', item.notes?.trim() || null)
  return payload
}

export async function createContainersForShipment(
  shipmentId: number,
  containers: ContainerItemData[] | undefined
): Promise<ShipmentContainer[]> {
  const valid = getValidContainers(containers)
  const created: ShipmentContainer[] = []
  for (const item of valid) {
    created.push(await shipmentContainerService.create(shipmentId, toCreateInput(item)))
  }
  return created
}

export async function syncContainersForShipment(
  shipmentId: number,
  containers: ContainerItemData[] | undefined
): Promise<void> {
  const existing = await shipmentContainerService.list(shipmentId)
  const valid = getValidContainers(containers)
  const keepIds = new Set(valid.map((c) => c.id).filter((id): id is number => !!id))
  const existingByNumber = new Map(
    existing.map((c) => [c.container_number.trim().toLowerCase(), c])
  )

  for (const old of existing) {
    if (!keepIds.has(old.id)) {
      const stillPresent = valid.some(
        (c) => c.container_number.trim().toLowerCase() === old.container_number.trim().toLowerCase()
      )
      if (!stillPresent) {
        await shipmentContainerService.remove(shipmentId, old.id)
      }
    }
  }

  for (const item of valid) {
    const payload = toCreateInput(item)
    const existingMatch =
      (item.id ? existing.find((c) => c.id === item.id) : undefined) ??
      existingByNumber.get(item.container_number.trim().toLowerCase())
    if (existingMatch) {
      await shipmentContainerService.update(shipmentId, existingMatch.id, payload)
    } else {
      await shipmentContainerService.create(shipmentId, payload)
    }
  }
}
