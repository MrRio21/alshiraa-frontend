import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { shipmentServicesService } from '../api/shipmentServicesService'
import { PRICES_VIEW, SHIPMENT_SERVICES_INDEX } from '../constants/permissions'
import type { AccountingShipmentListParams, ShipmentServiceItemInput } from '../types/shipmentService.type'
import { t } from '@/i18n/t'

export function useAccountingShipments(params: AccountingShipmentListParams) {
  const canView = useAuthStore((state) => state.hasPermission(SHIPMENT_SERVICES_INDEX))

  return useQuery({
    queryKey: accountingKeys.shipments(params),
    queryFn: () => shipmentServicesService.shipments(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

export function useAccountingShipment(shipmentId: number) {
  return useQuery({
    queryKey: accountingKeys.shipment(shipmentId),
    queryFn: () => shipmentServicesService.shipment(shipmentId),
    enabled: shipmentId > 0,
  })
}

export function useShipmentServiceItems(shipmentId: number) {
  return useQuery({
    queryKey: accountingKeys.services(shipmentId),
    queryFn: () => shipmentServicesService.items(shipmentId),
    enabled: shipmentId > 0,
  })
}

/** Contract price of the chosen service (only for users who can see prices). */
export function useServiceContractPrice(shipmentId: number, serviceId: number) {
  const canSeePrices = useAuthStore((state) => state.hasPermission(PRICES_VIEW))

  return useQuery({
    queryKey: accountingKeys.contractPrice(shipmentId, serviceId),
    queryFn: () => shipmentServicesService.contractPrice(shipmentId, serviceId),
    enabled: canSeePrices && shipmentId > 0 && serviceId > 0,
    retry: false,
  })
}

function useInvalidateShipment(shipmentId: number) {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: accountingKeys.services(shipmentId) })
    void queryClient.invalidateQueries({ queryKey: accountingKeys.shipment(shipmentId) })
    void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'shipments'] })
    void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'services'] })
  }
}

/** Field errors are left to the form; anything else is a toast. */
function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useAddShipmentService(shipmentId: number) {
  const invalidate = useInvalidateShipment(shipmentId)

  return useMutation({
    mutationFn: (data: ShipmentServiceItemInput) => shipmentServicesService.add(shipmentId, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة الخدمة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذرت إضافة الخدمة')),
  })
}

export function useUpdateShipmentService(shipmentId: number) {
  const invalidate = useInvalidateShipment(shipmentId)

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ShipmentServiceItemInput }) =>
      shipmentServicesService.update(shipmentId, id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل الخدمة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل الخدمة')),
  })
}

export function useDeleteShipmentService(shipmentId: number) {
  const invalidate = useInvalidateShipment(shipmentId)

  return useMutation({
    mutationFn: (id: number) => shipmentServicesService.remove(shipmentId, id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم حذف الخدمة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر حذف الخدمة'))),
  })
}
