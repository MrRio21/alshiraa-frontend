import { createTransportHooks } from './createTransportHooks'
import { driverServiceAllowanceService } from '../api/driverServiceAllowanceService'
import { driverServiceAllowanceKeys } from '@/lib/query-keys'
import type {
  DriverServiceAllowance,
  DriverServiceAllowanceInput,
  DriverServiceAllowanceListParams,
} from '../types/driverServiceAllowance.type'

const hooks = createTransportHooks<
  DriverServiceAllowance,
  DriverServiceAllowanceInput,
  Partial<DriverServiceAllowanceInput>,
  DriverServiceAllowanceListParams
>({
  keys: driverServiceAllowanceKeys,
  service: driverServiceAllowanceService,
  labels: {
    createSuccess: 'تم إضافة رد السائق للخدمة',
    updateSuccess: 'تم تعديل رد السائق للخدمة',
    deleteSuccess: 'تم حذف رد السائق للخدمة',
    createError: 'فشل إضافة رد السائق للخدمة',
    updateError: 'فشل تعديل رد السائق للخدمة',
    deleteError: 'فشل حذف رد السائق للخدمة',
  },
})

export const useDriverServiceAllowances = hooks.useList
export const useCreateDriverServiceAllowance = hooks.useCreate
export const useUpdateDriverServiceAllowance = hooks.useUpdate
export const useDeleteDriverServiceAllowance = hooks.useDelete!
