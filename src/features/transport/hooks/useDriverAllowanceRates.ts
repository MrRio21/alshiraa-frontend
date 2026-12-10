import { createTransportHooks } from './createTransportHooks'
import { driverAllowanceRateService } from '../api/driverAllowanceRateService'
import { driverAllowanceRateKeys } from '@/lib/query-keys'
import type {
  DriverAllowanceRate,
  DriverAllowanceRateInput,
  DriverAllowanceRateListParams,
} from '../types/driverAllowanceRate.type'

const hooks = createTransportHooks<
  DriverAllowanceRate,
  DriverAllowanceRateInput,
  Partial<DriverAllowanceRateInput>,
  DriverAllowanceRateListParams
>({
  keys: driverAllowanceRateKeys,
  service: driverAllowanceRateService,
  labels: {
    createSuccess: 'تم إضافة رد السائق',
    updateSuccess: 'تم تعديل رد السائق',
    deleteSuccess: 'تم حذف رد السائق',
    createError: 'فشل إضافة رد السائق',
    updateError: 'فشل تعديل رد السائق',
    deleteError: 'فشل حذف رد السائق',
  },
})

export const useDriverAllowanceRates = hooks.useList
export const useCreateDriverAllowanceRate = hooks.useCreate
export const useUpdateDriverAllowanceRate = hooks.useUpdate
export const useDeleteDriverAllowanceRate = hooks.useDelete!
