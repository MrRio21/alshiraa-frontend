import { createTransportHooks } from './createTransportHooks'
import { transportLocationService } from '../api/transportLocationService'
import { transportLocationKeys } from '@/lib/query-keys'
import type {
  TransportLocation,
  CreateTransportLocationInput,
  UpdateTransportLocationInput,
  TransportLocationListParams,
} from '../types/transportLocation.types'

const locationHooks = createTransportHooks<
  TransportLocation,
  CreateTransportLocationInput,
  UpdateTransportLocationInput,
  TransportLocationListParams
>({
  keys: transportLocationKeys,
  service: transportLocationService,
  labels: {
    createSuccess: 'تم إنشاء الموقع بنجاح',
    updateSuccess: 'تم تحديث بيانات الموقع',
    statusSuccess: 'تم تحديث حالة الموقع',
    deleteSuccess: 'تم حذف الموقع',
    createError: 'فشل إنشاء الموقع',
    updateError: 'فشل تحديث الموقع',
    statusError: 'فشل تحديث حالة الموقع',
    deleteError: 'فشل حذف الموقع',
  },
  supportsDelete: false,
})

export const useTransportLocations = locationHooks.useList
export const useTransportLocation = locationHooks.useDetail
export const useCreateTransportLocation = locationHooks.useCreate
export const useUpdateTransportLocation = locationHooks.useUpdate
export const useChangeTransportLocationStatus = locationHooks.useChangeStatus
