import { createTransportHooks } from './createTransportHooks'
import { useQuery } from '@tanstack/react-query'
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
    updateSuccess: 'تم تحديث المركبة',
    deleteSuccess: 'تم حذف المركبة',
    createError: 'فشل إنشاء المركبة',
    updateError: 'فشل تحديث المركبة',
    deleteError: 'فشل حذف المركبة',
  },
})

export const useTransportVehicles = vehicleHooks.useList
export const useTransportVehicle = vehicleHooks.useDetail
export const useCreateTransportVehicle = vehicleHooks.useCreate
export const useUpdateTransportVehicle = vehicleHooks.useUpdate
export const useDeleteTransportVehicle = vehicleHooks.useDelete!

export function useTransportVehicleAvailability(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportVehicleKeys.availability(id!),
    queryFn: () => transportVehicleService.getAvailability(id!),
    enabled: enabled && id !== undefined && id > 0,
  })
}
