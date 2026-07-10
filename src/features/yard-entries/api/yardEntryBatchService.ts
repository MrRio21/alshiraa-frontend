import { axiosInstance } from '@/lib/axios'
import type {
  CreateYardEntryBatchInput,
  CreateYardEntryBatchResponse,
} from '../types/yardEntryBatch.type'

export const yardEntryBatchService = {
  /**
   * Creates every pallet/entry of a shipment in a single atomic request.
   * The backend wraps the whole operation in one DB transaction — no
   * client-side looping or partial-rollback handling is needed here.
   */
  create: async (data: CreateYardEntryBatchInput): Promise<CreateYardEntryBatchResponse> => {
    const res = await axiosInstance.post<CreateYardEntryBatchResponse>('/yard-entries/batch', data)
    return res.data
  },
}
