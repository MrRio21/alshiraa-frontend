import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardServiceCatalogService } from '../api/yardServiceCatalogService'
import { yardServiceCatalogKeys, yardServiceRateKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateYardServiceInput,
  UpdateYardServiceInput,
  YardServiceListParams,
} from '../types/yardService.type'
import { t } from '@/i18n/t'

function showSaveError(error: unknown) {
  const fieldErrors = getValidationErrors(error)
  if (fieldErrors) {
    toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
    return
  }
  toast.error(getErrorMessage(error, t('حدث خطأ أثناء حفظ الخدمة')))
}

export function useYardServices(params?: YardServiceListParams) {
  return useQuery({
    queryKey: yardServiceCatalogKeys.list(params),
    queryFn: () => yardServiceCatalogService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

/** Active catalog services, for pickers. */
export function useYardServiceOptions(enabled = true, yardId?: number) {
  return useQuery({
    queryKey: [...yardServiceCatalogKeys.options, yardId ?? null],
    queryFn: () => yardServiceCatalogService.options(yardId),
    enabled,
    staleTime: 60_000,
  })
}

function useInvalidateCatalog() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: yardServiceCatalogKeys.all })
    // Rates show the service name/unit copied from the catalog.
    queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
  }
}

export function useCreateYardService() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (data: CreateYardServiceInput) => yardServiceCatalogService.create(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة الخدمة إلى الكتالوج'))
    },
    onError: showSaveError,
  })
}

export function useUpdateYardService() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardServiceInput }) =>
      yardServiceCatalogService.update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تحديث الخدمة'))
    },
    onError: showSaveError,
  })
}

export function useDeleteYardService() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (id: number) => yardServiceCatalogService.remove(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم حذف الخدمة'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في حذف الخدمة')))
    },
  })
}
