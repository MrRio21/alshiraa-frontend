import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { driverTripKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import { driverTripService } from '../api/driverTripService'
import type { DriverTripScope } from '../types/driverTrip.type'
import { t } from '@/i18n/t'

export function useDriverTrips(scope: DriverTripScope, page = 1) {
  const params = { scope, page, per_page: 20 }
  return useQuery({
    queryKey: driverTripKeys.list(params as unknown as PaginationParams),
    queryFn: () => driverTripService.getAll(params),
    placeholderData: keepPreviousData,
    // Office staff may move the trip too; keep the screen fresh.
    refetchInterval: 60_000,
  })
}

export function useDriverTrip(id: number | undefined) {
  return useQuery({
    queryKey: driverTripKeys.detail(id!),
    queryFn: () => driverTripService.getById(id!),
    enabled: id !== undefined && id > 0,
    refetchInterval: 60_000,
  })
}

export function useAdvanceDriverTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stepId, notes }: { id: number; stepId: number; notes?: string }) =>
      driverTripService.advance(id, stepId, notes),
    onSuccess: (trip) => {
      queryClient.setQueryData(driverTripKeys.detail(trip.id), trip)
      queryClient.invalidateQueries({ queryKey: driverTripKeys.lists() })
      toast.success(t('تم تسجيل الخطوة'))
    },
    onError: (error, variables) => {
      // A stale screen: reload so the driver sees the real current step.
      queryClient.invalidateQueries({ queryKey: driverTripKeys.detail(variables.id) })
      if (isGloballyHandledHttpError(error, 403) || isGloballyHandledHttpError(error, 409)) return
      const validation = getValidationErrors(error)
      const message = validation ? Object.values(validation)[0]?.[0] : undefined
      toast.error(message ?? getErrorMessage(error, t('تعذر تسجيل الخطوة')))
    },
  })
}
