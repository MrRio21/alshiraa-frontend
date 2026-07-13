import { statusLogsApi } from '../api/statusLogs.api'
import { getErrorMessage } from '@/lib/axios'
import type { ShipmentFormData } from '../schemas/shipment.schema'
import type { Shipment } from '../types/shipment.type'

type StatusType = 'shipment' | 'clearance' | 'vessel'

const STATUS_FIELDS: Array<{
  type: StatusType
  field: 'shipment_status_id' | 'clearance_status_id' | 'vessel_status_id'
  label: string
}> = [
  { type: 'shipment', field: 'shipment_status_id', label: 'حالة الشحنة' },
  { type: 'clearance', field: 'clearance_status_id', label: 'حالة التخليص' },
  { type: 'vessel', field: 'vessel_status_id', label: 'حالة الناقلة' },
]

export async function syncStatusLogsForShipment(
  shipmentId: number,
  data: ShipmentFormData,
  previousShipment?: Shipment | null
): Promise<{ created: number; failed: string[] }> {
  const failed: string[] = []
  let created = 0

  for (const { type, field, label } of STATUS_FIELDS) {
    const statusId = data[field]
    if (!statusId || statusId < 1) continue

    const previousId = previousShipment?.[field] ?? null
    if (previousId === statusId) continue

    try {
      await statusLogsApi.create(shipmentId, {
        status_type: type,
        status_id: statusId,
        notes: data.notes || undefined,
      })
      created += 1
    } catch (error) {
      failed.push(`${label}: ${getErrorMessage(error, 'فشل تسجيل الحالة')}`)
    }
  }

  return { created, failed }
}
