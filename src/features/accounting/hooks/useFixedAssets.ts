import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { fixedAssetsService } from '../api/fixedAssetsService'
import { FIXED_ASSETS_INDEX } from '../constants/permissions'
import type { FixedAssetDisposalInput, FixedAssetListParams, FixedAssetUpdateInput, OpeningAssetInput } from '../types/fixedAsset.type'

const assetKeys = {
  all: [...accountingKeys.all, 'fixed-assets'] as const,
  categories: () => [...assetKeys.all, 'categories'] as const,
  list: (params: FixedAssetListParams) => [...assetKeys.all, 'list', params] as const,
  detail: (id: number) => [...assetKeys.all, 'detail', id] as const,
  runs: () => [...assetKeys.all, 'runs'] as const,
  preview: () => [...assetKeys.all, 'preview'] as const,
  disposalPreview: (id: number, date: string) => [...assetKeys.all, 'disposal-preview', id, date] as const,
}

/** Categories also feed the asset option on purchase invoice lines. */
export function useFixedAssetCategories(enabled = true) {
  return useQuery({ queryKey: assetKeys.categories(), queryFn: () => fixedAssetsService.categories(), enabled, staleTime: 5 * 60_000 })
}

export function useFixedAssets(params: FixedAssetListParams) {
  const canView = useAuthStore((state) => state.hasPermission(FIXED_ASSETS_INDEX))
  return useQuery({ queryKey: assetKeys.list(params), queryFn: () => fixedAssetsService.list(params), enabled: canView, placeholderData: keepPreviousData })
}

export function useFixedAsset(id: number | null) {
  return useQuery({ queryKey: assetKeys.detail(id ?? 0), queryFn: () => fixedAssetsService.get(id as number), enabled: id !== null })
}

export function useDepreciationRuns() {
  return useQuery({ queryKey: assetKeys.runs(), queryFn: () => fixedAssetsService.runs() })
}

export function useDepreciationPreview() {
  return useQuery({ queryKey: assetKeys.preview(), queryFn: () => fixedAssetsService.preview() })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useAddOpeningAsset() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: OpeningAssetInput) => fixedAssetsService.addOpening(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة الأصل الثابت'))
    },
  })
}

export function useUpdateFixedAsset() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: FixedAssetUpdateInput }) => fixedAssetsService.update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل بيانات الأصل'))
    },
  })
}

export function useCancelFixedAsset() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (id: number) => fixedAssetsService.cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء الأصل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء الأصل'))),
  })
}

export function useRunDepreciation() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: () => fixedAssetsService.run(),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل إهلاك الشهر'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تشغيل الإهلاك'))),
  })
}

export function useCancelDepreciationRun() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => fixedAssetsService.cancelRun(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء الإهلاك'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء الإهلاك'))),
  })
}

/** The asset's values on the day, whether it can be sold then, and the cash accounts. */
export function useDisposalPreview(id: number, disposalDate: string) {
  return useQuery({
    queryKey: assetKeys.disposalPreview(id, disposalDate),
    queryFn: () => fixedAssetsService.disposalPreview(id, disposalDate),
    enabled: disposalDate !== '',
    placeholderData: keepPreviousData,
  })
}

export function useDisposeAsset() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: FixedAssetDisposalInput }) => fixedAssetsService.dispose(id, data),
    onSuccess: (_disposal, { data }) => {
      invalidate()
      toast.success(data.type === 'sale' ? t('تم تسجيل بيع الأصل') : t('تم تسجيل تكهين الأصل'))
    },
  })
}

export function useCancelDisposal() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => fixedAssetsService.cancelDisposal(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء البيع وعاد الأصل نشطاً'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء البيع'))),
  })
}
