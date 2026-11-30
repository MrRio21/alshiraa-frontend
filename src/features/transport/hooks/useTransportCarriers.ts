import { createTransportHooks } from './createTransportHooks'
import { transportCarrierService } from '../api/transportCarrierService'
import { transportCarrierKeys } from '@/lib/query-keys'
import type {
  TransportCarrier,
  CreateTransportCarrierInput,
  UpdateTransportCarrierInput,
  TransportCarrierListParams,
} from '../types/transportCarrier.types'

const carrierHooks = createTransportHooks<
  TransportCarrier,
  CreateTransportCarrierInput,
  UpdateTransportCarrierInput,
  TransportCarrierListParams
>({
  keys: transportCarrierKeys,
  service: transportCarrierService,
  labels: {
    createSuccess: 'تم إنشاء مورد النقل بنجاح',
    updateSuccess: 'تم تحديث مورد النقل',
    deleteSuccess: 'تم حذف مورد النقل',
    createError: 'فشل إنشاء مورد النقل',
    updateError: 'فشل تحديث مورد النقل',
    deleteError: 'فشل حذف مورد النقل',
  },
})

export const useTransportCarriers = carrierHooks.useList
export const useTransportCarrier = carrierHooks.useDetail
export const useCreateTransportCarrier = carrierHooks.useCreate
export const useUpdateTransportCarrier = carrierHooks.useUpdate
export const useDeleteTransportCarrier = carrierHooks.useDelete!
