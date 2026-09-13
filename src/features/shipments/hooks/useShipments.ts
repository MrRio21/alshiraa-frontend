import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shipmentService } from '../api/shipmentService'
import { shipmentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import type {
  CreateShipmentInput,
  MyShipmentListParams,
  ShipmentListParams,
  UpdateShipmentInput,
} from '../types/shipment.type'
import { t } from '@/i18n/t'

export function invalidateShipmentLists(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.myLists() })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.representativeLists() })
}

export function useShipments(params?: ShipmentListParams) {
  return useQuery({
    queryKey: shipmentKeys.list(params ?? {}),
    queryFn: () => shipmentService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useMyShipments(params?: MyShipmentListParams) {
  const userId = useAuthStore((state) => state.user?.id)
  return useQuery({
    queryKey: shipmentKeys.my(userId ?? 0, params ?? {}),
    queryFn: () => shipmentService.getMyShipments(params),
    enabled: userId != null && userId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useShipment(
  id: number | undefined,
  options?: { refetchOnMount?: 'always' | boolean }
) {
  return useQuery({
    queryKey: shipmentKeys.detail(id!),
    queryFn: () => shipmentService.getById(id!),
    enabled: id !== undefined && id > 0,
    refetchOnMount: options?.refetchOnMount,
  })
}

export function useCreateShipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentInput) => shipmentService.create(data),
    onSuccess: () => {
      invalidateShipmentLists(queryClient)
      toast.success(t('تم إنشاء الشحنة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إنشاء الشحنة')))
    },
  })
}

export function useUpdateShipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateShipmentInput }) =>
      shipmentService.update(id, data),
    onSuccess: (shipment) => {
      invalidateShipmentLists(queryClient)
      queryClient.setQueryData(shipmentKeys.detail(shipment.id), shipment)
      toast.success(t('تم تحديث الشحنة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الشحنة')))
    },
  })
}

export function useDeleteShipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => shipmentService.remove(id),
    onSuccess: () => {
      invalidateShipmentLists(queryClient)
      toast.success(t('تم حذف الشحنة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الشحنة')))
    },
  })
}
