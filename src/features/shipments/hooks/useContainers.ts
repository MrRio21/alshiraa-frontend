import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shipmentContainerService } from '../api/shipmentContainerService'
import { shipmentKeys } from '@/lib/query-keys'
import { getValidationErrors } from '@/lib/axios'
import { userFacingError } from '../utils/shipmentDetailPresentation'
import type {
  CreateShipmentContainerInput,
  UpdateShipmentContainerInput,
} from '../types/shipment.type'

export function useContainers(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.containers(shipmentId!),
    queryFn: () => shipmentContainerService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
    refetchOnMount: 'always',
  })
}

export function useShipmentContainers(shipmentId: number | undefined) {
  return useQuery({
    queryKey: [...shipmentKeys.containers(shipmentId!), 'paginated'],
    queryFn: () => shipmentContainerService.getAll(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0,
  })
}

export function useAddContainer(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentContainerInput) =>
      shipmentContainerService.create(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      toast.success('تم إضافة الحاوية بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(userFacingError(error, 'فشل إضافة الحاوية'))
    },
  })
}

export function useUpdateContainer(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      containerId,
      data,
    }: {
      containerId: number
      data: UpdateShipmentContainerInput
    }) => shipmentContainerService.update(shipmentId, containerId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      toast.success('تم تحديث الحاوية بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(userFacingError(error, 'فشل تحديث الحاوية'))
    },
  })
}

export function useRemoveContainer(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (containerId: number) =>
      shipmentContainerService.remove(shipmentId, containerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      toast.success('تم حذف الحاوية بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(userFacingError(error, 'فشل حذف الحاوية'))
    },
  })
}
