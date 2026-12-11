import { createTransportHooks } from '@/features/transport/hooks/createTransportHooks'
import { createQueryKeys } from '@/lib/genericCrudService'
import { driverProfileService } from '../api/driverProfileService'
import type { DriverProfile, DriverProfileInput, DriverProfileListParams } from '../types/driverProfile.types'

export const driverProfileKeys = createQueryKeys('driver-profiles')

const driverProfileHooks = createTransportHooks<DriverProfile, DriverProfileInput, DriverProfileInput, DriverProfileListParams>({
  keys: driverProfileKeys,
  service: driverProfileService,
  supportsDelete: false,
  labels: {
    createSuccess: '',
    updateSuccess: 'تم حفظ بيانات السائق',
    deleteSuccess: '',
    createError: '',
    updateError: 'فشل حفظ بيانات السائق',
    deleteError: '',
  },
})

export const useDriverProfiles = driverProfileHooks.useList
export const useDriverProfile = driverProfileHooks.useDetail

export const useUpdateDriverProfile = driverProfileHooks.useUpdate
