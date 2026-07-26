import { createTransportHooks } from './createTransportHooks'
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
    updateSuccess: 'تم تحديث بيانات السائق',
    statusSuccess: 'تم تحديث حالة السائق',
    deleteSuccess: 'تم حذف السائق',
    createError: 'فشل إنشاء السائق',
    updateError: 'فشل تحديث السائق',
    statusError: 'فشل تحديث حالة السائق',
    deleteError: 'فشل حذف السائق',
  },
})

export const useTransportDrivers = driverHooks.useList
export const useTransportDriver = driverHooks.useDetail
export const useCreateTransportDriver = driverHooks.useCreate
export const useUpdateTransportDriver = driverHooks.useUpdate
export const useChangeTransportDriverStatus = driverHooks.useChangeStatus
export const useDeleteTransportDriver = driverHooks.useDelete!
