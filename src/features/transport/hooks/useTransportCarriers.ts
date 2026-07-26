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
    createSuccess: 'تم إنشاء شركة النقل بنجاح',
    updateSuccess: 'تم تحديث شركة النقل',
    statusSuccess: 'تم تحديث حالة شركة النقل',
    deleteSuccess: 'تم حذف شركة النقل',
    createError: 'فشل إنشاء شركة النقل',
    updateError: 'فشل تحديث شركة النقل',
    statusError: 'فشل تحديث حالة شركة النقل',
    deleteError: 'فشل حذف شركة النقل',
  },
})

export const useTransportCarriers = carrierHooks.useList
export const useTransportCarrier = carrierHooks.useDetail
export const useCreateTransportCarrier = carrierHooks.useCreate
export const useUpdateTransportCarrier = carrierHooks.useUpdate
export const useChangeTransportCarrierStatus = carrierHooks.useChangeStatus
export const useDeleteTransportCarrier = carrierHooks.useDelete!
