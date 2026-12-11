import { createTransportService } from '@/features/transport/api/createTransportService'
import type { DriverProfile, DriverProfileInput, DriverProfileListParams } from '../types/driverProfile.types'

/** Administration: driver documents of HR drivers. The id is the employee id. */
export const driverProfileService = createTransportService<
  DriverProfile,
  DriverProfileInput,
  DriverProfileInput,
  DriverProfileListParams
>('/driver-profiles')
