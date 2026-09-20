import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { clientInvoiceKeys, shipmentExtraServiceKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { shipmentExtraServiceService } from '../api/shipmentExtraServiceService'
import { EXTRA_SERVICE_PERMISSIONS } from '../constants/finance.constants'
import type {
  CreateShipmentExtraServicePayload,
  ExpenseShipmentExtraServicePayload,
  ShipmentExtraServiceListParams,
  UpdateShipmentExtraServicePayload,
} from '../types/shipmentExtraService.type'
import { t } from '@/i18n/t'

export function useShipmentExtraServices(
  params?: ShipmentExtraServiceListParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) =>
    state.hasPermission(EXTRA_SERVICE_PERMISSIONS.index)
  )
  return useQuery({
    queryKey: shipmentExtraServiceKeys.list(params),
    queryFn: () => shipmentExtraServiceService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

function invalidateExtraServices(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: shipmentExtraServiceKeys.all })
  queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
}

function mutationError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    toast.error(t('ليس لديك صلاحية لهذه العملية'))
    return
  }
  const fields = getValidationErrors(error)
  const firstField = fields ? Object.values(fields).flat()[0] : undefined
  toast.error(firstField || getErrorMessage(error, fallback))
}

export function useCreateShipmentExtraService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateShipmentExtraServicePayload) =>
      shipmentExtraServiceService.create(payload, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      invalidateExtraServices(queryClient)
      toast.success(t('تم إضافة الخدمة الإضافية'))
    },
    onError: (error: unknown) => mutationError(error, t('تعذر إضافة الخدمة الإضافية')),
  })
}

export function useUpdateShipmentExtraService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpdateShipmentExtraServicePayload & { id: number }) =>
      shipmentExtraServiceService.update(id, payload, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      invalidateExtraServices(queryClient)
      toast.success(t('تم تحديث الخدمة الإضافية'))
    },
    onError: (error: unknown) => mutationError(error, t('تعذر تحديث الخدمة الإضافية')),
  })
}

export function useDeleteShipmentExtraService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      shipmentExtraServiceService.remove(id, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      invalidateExtraServices(queryClient)
      toast.success(t('تم حذف الخدمة الإضافية'))
    },
    onError: (error: unknown) => mutationError(error, t('تعذر حذف الخدمة الإضافية')),
  })
}

export function useExpenseShipmentExtraService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: ExpenseShipmentExtraServicePayload & { id: number }) =>
      shipmentExtraServiceService.expense(id, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (service) => {
      invalidateExtraServices(queryClient)
      toast.success(
        service.expense_journal_entry?.entry_number
          ? t('تم تسجيل مصروف الخدمة') + ` ${service.expense_journal_entry.entry_number}`
          : t('تم تسجيل مصروف الخدمة')
      )
    },
    onError: (error: unknown) => mutationError(error, t('تعذر تسجيل مصروف الخدمة')),
  })
}
