import { createTransportService } from './createTransportService'
import type {
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams,
} from '../types/transportVehicle.types'

export const transportVehicleService = createTransportService<
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams
>('/transport-vehicles')
