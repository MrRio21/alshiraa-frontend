import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contractDocumentService } from '../api/contractDocumentService'
import { contractDocumentKeys, contractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  NestedRateListParams,
  UpdateContractDocumentInput,
  UploadContractDocumentInput,
} from '../types/contract.type'
import { t } from '@/i18n/t'

export function useContractDocuments(
  contractId: number | undefined,
  params?: NestedRateListParams
) {
  return useQuery({
    queryKey: contractDocumentKeys.list(contractId!, params),
    queryFn: () => contractDocumentService.getAll(contractId!, params),
    enabled: !!contractId && contractId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useUploadContractDocument(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UploadContractDocumentInput) =>
      contractDocumentService.upload(contractId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractDocumentKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم رفع المستند بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل رفع المستند')))
    },
  })
}

export function useUpdateContractDocumentStatus(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      documentId,
      data,
    }: {
      documentId: number
      data: UpdateContractDocumentInput
    }) => contractDocumentService.updateStatus(contractId, documentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractDocumentKeys.lists(contractId) })
      toast.success(t('تم تحديث حالة المستند'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل تحديث حالة المستند')))
    },
  })
}

export function useDeleteContractDocument(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: number) => contractDocumentService.remove(contractId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractDocumentKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم حذف المستند بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المستند')))
    },
  })
}
