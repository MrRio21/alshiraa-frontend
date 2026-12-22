import { createTransportHooks } from './createTransportHooks'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { transportVehicleService } from '../api/transportVehicleService'
import { transportVehicleKeys } from '@/lib/query-keys'
import type {
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams,
  TransportVehicleDriverAssignmentInput,
} from '../types/transportVehicle.types'

const vehicleHooks = createTransportHooks<
  TransportVehicle,
  CreateTransportVehicleInput,
  UpdateTransportVehicleInput,
  TransportVehicleListParams
>({
  keys: transportVehicleKeys,
  service: transportVehicleService,
  labels: {
    createSuccess: 'تم إنشاء المركبة بنجاح',
    updateSuccess: 'تم تحديث المركبة',
    deleteSuccess: 'تم حذف المركبة',
    createError: 'فشل إنشاء المركبة',
    updateError: 'فشل تحديث المركبة',
    deleteError: 'فشل حذف المركبة',
  },
})

export const useTransportVehicles = vehicleHooks.useList
export const useTransportVehicle = vehicleHooks.useDetail
export const useCreateTransportVehicle = vehicleHooks.useCreate
export const useUpdateTransportVehicle = vehicleHooks.useUpdate
export const useDeleteTransportVehicle = vehicleHooks.useDelete!

export function useTransportVehicleAvailability(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportVehicleKeys.availability(id!),
    queryFn: () => transportVehicleService.getAvailability(id!),
    enabled: enabled && id !== undefined && id > 0,
  })
}

/** Driver periods of a vehicle. Refetched on every visit: changing the vehicle's default driver changes them. */
export function useVehicleDriverAssignments(vehicleId: number, enabled = true) {
  return useQuery({
    queryKey: transportVehicleKeys.driverAssignments(vehicleId),
    queryFn: () => transportVehicleService.listDriverAssignments(vehicleId),
    enabled: enabled && vehicleId > 0,
    refetchOnMount: 'always',
  })
}

/** Add (no assignmentId) or edit a driver period. Validation errors are left to the form. */
export function useSaveVehicleDriverAssignment(vehicleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ assignmentId, data }: { assignmentId?: number; data: TransportVehicleDriverAssignmentInput }) =>
      assignmentId
        ? transportVehicleService.updateDriverAssignment(vehicleId, assignmentId, data)
        : transportVehicleService.createDriverAssignment(vehicleId, data),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: transportVehicleKeys.driverAssignments(vehicleId) })
      toast.success(vars.assignmentId ? t('تم تعديل فترة السائق') : t('تمت إضافة فترة السائق'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('تعذر حفظ فترة السائق')))
    },
  })
}

export function useDeleteVehicleDriverAssignment(vehicleId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (assignmentId: number) => transportVehicleService.removeDriverAssignment(vehicleId, assignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transportVehicleKeys.driverAssignments(vehicleId) })
      toast.success(t('تم حذف فترة السائق'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر حذف فترة السائق'))),
  })
}
