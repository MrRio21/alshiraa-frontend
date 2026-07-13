import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { containersApi } from '../api/containers.api'
import { shipmentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateContainerInput, UpdateContainerInput } from '../types/shipment.type'
import type { ContainerInput } from '../schemas/shipment.schema'

export function useContainers(shipmentId: number | undefined) {
  return useQuery({
    queryKey: shipmentKeys.containers(shipmentId!),
    queryFn: () => containersApi.getAll(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0,
    refetchOnMount: 'always',
  })
}

export function useAddContainer(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ContainerInput) => containersApi.create(shipmentId, data as CreateContainerInput),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) })
      toast.success('تم إضافة الحاوية بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة الحاوية'))
    },
  })
}

export function useUpdateContainer(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ containerId, data }: { containerId: number; data: UpdateContainerInput }) =>
      containersApi.update(shipmentId, containerId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) })
      toast.success('تم تحديث الحاوية بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث الحاوية'))
    },
  })
}

export function useRemoveContainer(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (containerId: number) => containersApi.remove(shipmentId, containerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) })
      toast.success('تم حذف الحاوية بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف الحاوية'))
    },
  })
}
