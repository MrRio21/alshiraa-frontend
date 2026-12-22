import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { fuelImportsService } from '../api/fuelImportsService'
import type { FuelImport, FuelImportListParams, FuelImportUploadInput, FuelLineInput, FuelLineListParams } from '../types/fuelImport.type'

export const fuelImportKeys = {
  all: [...accountingKeys.all, 'fuel-imports'] as const,
  list: (params: FuelImportListParams) => [...accountingKeys.all, 'fuel-imports', 'list', params] as const,
  detail: (id: number) => [...accountingKeys.all, 'fuel-imports', 'detail', id] as const,
  lines: (id: number, params: FuelLineListParams) => [...accountingKeys.all, 'fuel-imports', 'detail', id, 'lines', params] as const,
}

/** While a statement is being read on the queue, look again every few seconds. */
const POLL_MS = 3000
const isProcessing = (item: FuelImport | undefined) => item?.status === 'processing'

export function useFuelImports(params: FuelImportListParams) {
  return useQuery({
    queryKey: fuelImportKeys.list(params),
    queryFn: () => fuelImportsService.list(params),
    refetchInterval: (query) => (query.state.data?.data.some((item) => isProcessing(item)) ? POLL_MS : false),
  })
}

export function useFuelImport(id: number) {
  return useQuery({
    queryKey: fuelImportKeys.detail(id),
    queryFn: () => fuelImportsService.get(id),
    enabled: id > 0,
    refetchInterval: (query) => (isProcessing(query.state.data) ? POLL_MS : false),
  })
}

export function useFuelImportLines(id: number, params: FuelLineListParams, enabled = true) {
  return useQuery({
    queryKey: fuelImportKeys.lines(id, params),
    queryFn: () => fuelImportsService.lines(id, params),
    enabled: enabled && id > 0,
    placeholderData: (previous) => previous,
  })
}

function useRefreshImports() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: fuelImportKeys.all })
}

export function useUploadFuelImport() {
  const refresh = useRefreshImports()
  return useMutation({
    mutationFn: (data: FuelImportUploadInput) => fuelImportsService.upload(data),
    onSuccess: () => {
      refresh()
      toast.success(t('تم رفع الكشف، وجارٍ قراءته'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('تعذر رفع الكشف')))
    },
  })
}

export function useUpdateFuelLine(id: number) {
  const refresh = useRefreshImports()
  return useMutation({
    mutationFn: ({ lineId, data }: { lineId: number; data: FuelLineInput }) => fuelImportsService.updateLine(id, lineId, data),
    onSuccess: () => {
      refresh()
      toast.success(t('تم تعديل التعبئة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تعديل التعبئة'))),
  })
}

/** Rematch / confirm / cancel: each refreshes the statement, its lines and the accounting lists. */
function useStatementAction(action: (id: number) => Promise<unknown>, success: string, failure: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => action(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
      toast.success(t(success))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t(failure))),
  })
}

export const useRematchFuelImport = () => useStatementAction(fuelImportsService.rematch, 'تمت إعادة المطابقة', 'تعذرت إعادة المطابقة')
export const useConfirmFuelImport = () => useStatementAction(fuelImportsService.confirm, 'تم اعتماد الكشف', 'تعذر اعتماد الكشف')
export const useCancelFuelImport = () => useStatementAction(fuelImportsService.cancel, 'تم إلغاء الكشف', 'تعذر إلغاء الكشف')
export const useDeleteFuelImport = () => useStatementAction(fuelImportsService.remove, 'تم حذف الكشف', 'تعذر حذف الكشف')
