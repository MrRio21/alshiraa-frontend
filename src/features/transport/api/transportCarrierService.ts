import { createTransportService } from './createTransportService'
import type {
  TransportCarrier,
  CreateTransportCarrierInput,
  UpdateTransportCarrierInput,
  TransportCarrierListParams,
} from '../types/transportCarrier.types'

export const transportCarrierService = createTransportService<
  TransportCarrier,
  CreateTransportCarrierInput,
  UpdateTransportCarrierInput,
  TransportCarrierListParams
>('/transport-carriers')
