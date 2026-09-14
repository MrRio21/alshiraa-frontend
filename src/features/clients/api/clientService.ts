import { createCrudService } from '@/lib/genericCrudService'
import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import { parseBulkAssignFollowUpUpdatedCount } from '../utils/clientFollowUp'
import type {
  BulkAssignClientFollowUpInput,
  BulkAssignClientFollowUpResult,
  Client,
  CreateClientInput,
  UpdateClientInput,
} from '../types/client.type'

const crud = createCrudService<Client, CreateClientInput, UpdateClientInput>(API_ROUTES.clients)

export const clientService = {
  ...crud,
  bulkAssignFollowUp: async (
    data: BulkAssignClientFollowUpInput
  ): Promise<BulkAssignClientFollowUpResult> => {
    const res = await axiosInstance.post<unknown>(API_ROUTES.clientBulkAssignFollowUp, data)
    return { updated_count: parseBulkAssignFollowUpUpdatedCount(res.data) }
  },
}
