import { createTransportService } from './createTransportService'
import type {
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams,
} from '../types/transportDriver.types'

export const transportDriverService = createTransportService<
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams
>('/transport-drivers')
