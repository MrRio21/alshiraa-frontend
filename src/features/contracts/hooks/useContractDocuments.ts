import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contractDocumentService } from '../api/contractDocumentService'
import { carrierContractKeys, contractDocumentKeys, contractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { authorizedDownloadError, openBlobInNewTab } from '@/lib/authorizedDownload'
import type {
  ContractDocument,
  ContractDocumentOwner,
  NestedRateListParams,
  UpdateContractDocumentInput,
  UploadContractDocumentInput,
} from '../types/contract.type'
import { t } from '@/i18n/t'

/** The contract's detail query (its documents count / list). */
function contractDetailKey(contractId: number, owner: ContractDocumentOwner) {
  return owner === 'carrier-contract'
    ? carrierContractKeys.detail(contractId)
    : contractKeys.detail(contractId)
}

export function useContractDocuments(
  contractId: number | undefined,
  params?: NestedRateListParams,
  owner: ContractDocumentOwner = 'contract'
) {
  return useQuery({
    queryKey: contractDocumentKeys.list(contractId!, params, owner),
    queryFn: () => contractDocumentService.getAll(contractId!, params, owner),
    enabled: !!contractId && contractId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useUploadContractDocument(contractId: number, owner: ContractDocumentOwner = 'contract') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UploadContractDocumentInput) =>
      contractDocumentService.upload(contractId, data, owner),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractDocumentKeys.lists(contractId, owner) })
      queryClient.invalidateQueries({ queryKey: contractDetailKey(contractId, owner) })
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

export function useUpdateContractDocumentStatus(
  contractId: number,
  owner: ContractDocumentOwner = 'contract'
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      documentId,
      data,
    }: {
      documentId: number
      data: UpdateContractDocumentInput
    }) => contractDocumentService.updateStatus(contractId, documentId, data, owner),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractDocumentKeys.lists(contractId, owner) })
      toast.success(t('تم تحديث حالة المستند'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل تحديث حالة المستند')))
    },
  })
}

export function useDeleteContractDocument(contractId: number, owner: ContractDocumentOwner = 'contract') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: number) => contractDocumentService.remove(contractId, documentId, owner),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractDocumentKeys.lists(contractId, owner) })
      queryClient.invalidateQueries({ queryKey: contractDetailKey(contractId, owner) })
      toast.success(t('تم حذف المستند بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المستند')))
    },
  })
}

/** Opens a document (any owner) in a new tab; the file is fetched with the user's token. */
export function useDownloadContractDocument() {
  return useMutation({
    mutationFn: (document: ContractDocument) => contractDocumentService.download(document),
    onSuccess: (blob) => openBlobInNewTab(blob),
    onError: (error: unknown) => {
      toast.error(authorizedDownloadError(error, t('تعذر تحميل الملف')))
    },
  })
}
