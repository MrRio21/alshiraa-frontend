import { createTransportService } from './createTransportService'
import type {
  TransportLocation,
  CreateTransportLocationInput,
  UpdateTransportLocationInput,
  TransportLocationListParams,
} from '../types/transportLocation.types'

export const transportLocationService = createTransportService<
  TransportLocation,
  CreateTransportLocationInput,
  UpdateTransportLocationInput,
  TransportLocationListParams
>('/transport-locations')
