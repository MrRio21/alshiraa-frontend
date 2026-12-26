import { axiosInstance } from '@/lib/axios'
import { hasFiles, toFormData } from '@/lib/formData'
import type {
  CreateYardEntryBatchInput,
  CreateYardEntryBatchResponse,
} from '../types/yardEntryBatch.type'

const UPLOAD_TIMEOUT = 120_000

export const yardEntryBatchService = {
  /**
   * Creates every pallet/entry of a shipment in a single atomic request.
   * The backend wraps the whole operation in one DB transaction — no
   * client-side looping or partial-rollback handling is needed here.
   * Multipart when it carries the driver's ID copy.
   */
  create: async (data: CreateYardEntryBatchInput): Promise<CreateYardEntryBatchResponse> => {
    const res = hasFiles(data)
      ? await axiosInstance.post<CreateYardEntryBatchResponse>('/yard-entries/batch', toFormData(data), { timeout: UPLOAD_TIMEOUT })
      : await axiosInstance.post<CreateYardEntryBatchResponse>('/yard-entries/batch', data)
    return res.data
  },
}
