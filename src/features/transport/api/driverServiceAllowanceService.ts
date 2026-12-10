import { createTransportService } from './createTransportService'
import type {
  DriverServiceAllowance,
  DriverServiceAllowanceInput,
  DriverServiceAllowanceListParams,
} from '../types/driverServiceAllowance.type'

export const driverServiceAllowanceService = createTransportService<
  DriverServiceAllowance,
  DriverServiceAllowanceInput,
  Partial<DriverServiceAllowanceInput>,
  DriverServiceAllowanceListParams
>('/driver-service-allowances')
