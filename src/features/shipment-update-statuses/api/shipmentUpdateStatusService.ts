import { createCrudService } from '@/lib/genericCrudService'
import type {
  ShipmentUpdateStatus,
  CreateShipmentUpdateStatusInput,
  UpdateShipmentUpdateStatusInput,
} from '../types/shipmentUpdateStatus.type'

export const shipmentUpdateStatusService = createCrudService<
  ShipmentUpdateStatus,
  CreateShipmentUpdateStatusInput,
  UpdateShipmentUpdateStatusInput
>('/shipment-update-statuses')
