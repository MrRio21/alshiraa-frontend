import { createTransportService } from './createTransportService'
import type {
  DriverAllowanceRate,
  DriverAllowanceRateInput,
  DriverAllowanceRateListParams,
} from '../types/driverAllowanceRate.type'

export const driverAllowanceRateService = createTransportService<
  DriverAllowanceRate,
  DriverAllowanceRateInput,
  Partial<DriverAllowanceRateInput>,
  DriverAllowanceRateListParams
>('/driver-allowance-rates')
