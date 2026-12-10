import { axiosInstance } from '@/lib/axios'
import { downloadAuthorizedFile } from '@/lib/authorizedDownload'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ContractDocument,
  ContractDocumentOwner,
  NestedRateListParams,
  UpdateContractDocumentInput,
  UploadContractDocumentInput,
} from '../types/contract.type'

/** Backend ContractDocumentFiles::MAX_KB: 20480 KB = 20 MB */
export const CONTRACT_DOCUMENT_MAX_BYTES = 20 * 1024 * 1024

/** Backend ContractDocumentFiles::EXTENSIONS */
export const CONTRACT_DOCUMENT_EXTENSIONS = [
  'pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx', 'xls', 'xlsx',
] as const

export function isAllowedContractDocument(fileName: string): boolean {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? ''
  return (CONTRACT_DOCUMENT_EXTENSIONS as readonly string[]).includes(extension)
}

function base(contractId: number, owner: ContractDocumentOwner) {
  return owner === 'carrier-contract'
    ? `/carrier-contracts/${contractId}/documents`
    : `/contracts/${contractId}/documents`
}

export const contractDocumentService = {
  getAll: async (
    contractId: number,
    params?: NestedRateListParams,
    owner: ContractDocumentOwner = 'contract'
  ): Promise<PaginatedResponse<ContractDocument>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ContractDocument>>(
      base(contractId, owner),
      { params }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (
    contractId: number,
    documentId: number,
    owner: ContractDocumentOwner = 'contract'
  ): Promise<ContractDocument> => {
    const res = await axiosInstance.get<ContractDocument>(`${base(contractId, owner)}/${documentId}`)
    return res.data
  },

  /** Name, type and size are read from the file by the server. */
  upload: async (
    contractId: number,
    data: UploadContractDocumentInput,
    owner: ContractDocumentOwner = 'contract'
  ): Promise<ContractDocument> => {
    const form = new FormData()
    form.append('file', data.file)
    if (data.document_status) form.append('document_status', data.document_status)
    const res = await axiosInstance.post<ContractDocument>(base(contractId, owner), form)
    return res.data
  },

  updateStatus: async (
    contractId: number,
    documentId: number,
    data: UpdateContractDocumentInput,
    owner: ContractDocumentOwner = 'contract'
  ): Promise<ContractDocument> => {
    const res = await axiosInstance.put<ContractDocument>(
      `${base(contractId, owner)}/${documentId}`,
      data
    )
    return res.data
  },

  /** Private file: fetched with the user's token from the document's download_url. */
  download: (document: Pick<ContractDocument, 'download_url'>): Promise<Blob> =>
    downloadAuthorizedFile(document.download_url),

  remove: async (
    contractId: number,
    documentId: number,
    owner: ContractDocumentOwner = 'contract'
  ): Promise<void> => {
    await axiosInstance.delete(`${base(contractId, owner)}/${documentId}`)
  },
}
