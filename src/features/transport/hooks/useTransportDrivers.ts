import { createTransportHooks } from './createTransportHooks'
import { useQuery } from '@tanstack/react-query'
import { transportDriverService } from '../api/transportDriverService'
import { transportDriverKeys } from '@/lib/query-keys'
import type {
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams,
} from '../types/transportDriver.types'

const driverHooks = createTransportHooks<
  TransportDriver,
  CreateTransportDriverInput,
  UpdateTransportDriverInput,
  TransportDriverListParams
>({
  keys: transportDriverKeys,
  service: transportDriverService,
  labels: {
    createSuccess: 'تم إنشاء السائق بنجاح',
    updateSuccess: 'تم تحديث السائق',
    deleteSuccess: 'تم حذف السائق',
    createError: 'فشل إنشاء السائق',
    updateError: 'فشل تحديث السائق',
    deleteError: 'فشل حذف السائق',
  },
})

export const useTransportDrivers = driverHooks.useList
export const useTransportDriver = driverHooks.useDetail
export const useCreateTransportDriver = driverHooks.useCreate
export const useUpdateTransportDriver = driverHooks.useUpdate
export const useDeleteTransportDriver = driverHooks.useDelete!

export function useTransportDriverAvailability(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportDriverKeys.availability(id!),
    queryFn: () => transportDriverService.getAvailability(id!),
    enabled: enabled && id !== undefined && id > 0,
  })
}
