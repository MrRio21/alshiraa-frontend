import { createTransportHooks } from './createTransportHooks'
import { transportVehicleService } from '../api/transportVehicleService'
import { transportVehicleKeys } from '@/lib/query-keys'
import type {
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams,
} from '../types/transportVehicle.types'

const vehicleHooks = createTransportHooks<
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams
>({
  keys: transportVehicleKeys,
  service: transportVehicleService,
  labels: {
    createSuccess: 'تم إنشاء المركبة بنجاح',
    updateSuccess: 'تم تحديث بيانات المركبة',
    statusSuccess: 'تم تحديث حالة المركبة',
    deleteSuccess: 'تم حذف المركبة',
    createError: 'فشل إنشاء المركبة',
    updateError: 'فشل تحديث المركبة',
    statusError: 'فشل تحديث حالة المركبة',
    deleteError: 'فشل حذف المركبة',
  },
})

export const useTransportVehicles = vehicleHooks.useList
export const useTransportVehicle = vehicleHooks.useDetail
export const useCreateTransportVehicle = vehicleHooks.useCreate
export const useUpdateTransportVehicle = vehicleHooks.useUpdate
export const useChangeTransportVehicleStatus = vehicleHooks.useChangeStatus
export const useDeleteTransportVehicle = vehicleHooks.useDelete!
