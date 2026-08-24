import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ContractDocument,
  NestedRateListParams,
  UpdateContractDocumentInput,
  UploadContractDocumentInput,
} from '../types/contract.type'

/** Backend StoreContractDocumentRequest: max 20480 KB = 20 MB */
export const CONTRACT_DOCUMENT_MAX_BYTES = 20 * 1024 * 1024

function base(contractId: number) {
  return `/contracts/${contractId}/documents`
}

export const contractDocumentService = {
  getAll: async (
    contractId: number,
    params?: NestedRateListParams
  ): Promise<PaginatedResponse<ContractDocument>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ContractDocument>>(base(contractId), {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (contractId: number, documentId: number): Promise<ContractDocument> => {
    const res = await axiosInstance.get<ContractDocument>(`${base(contractId)}/${documentId}`)
    return res.data
  },

  upload: async (
    contractId: number,
    data: UploadContractDocumentInput
  ): Promise<ContractDocument> => {
    const form = new FormData()
    form.append('file', data.file)
    if (data.document_status) form.append('document_status', data.document_status)
    if (data.original_name) form.append('original_name', data.original_name)
    const res = await axiosInstance.post<ContractDocument>(base(contractId), form)
    return res.data
  },

  updateStatus: async (
    contractId: number,
    documentId: number,
    data: UpdateContractDocumentInput
  ): Promise<ContractDocument> => {
    const res = await axiosInstance.put<ContractDocument>(
      `${base(contractId)}/${documentId}`,
      data
    )
    return res.data
  },

  remove: async (contractId: number, documentId: number): Promise<void> => {
    await axiosInstance.delete(`${base(contractId)}/${documentId}`)
  },
}
