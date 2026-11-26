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
  /** Suggested code for a new client (e.g. CLI-008); the user can still edit it. */
  getNextCode: async (): Promise<string> => {
    const res = await axiosInstance.get<{ code?: string }>(API_ROUTES.clientNextCode)
    return res.data?.code ?? ''
  },
  bulkAssignFollowUp: async (
    data: BulkAssignClientFollowUpInput
  ): Promise<BulkAssignClientFollowUpResult> => {
    const res = await axiosInstance.post<unknown>(API_ROUTES.clientBulkAssignFollowUp, data)
    return { updated_count: parseBulkAssignFollowUpUpdatedCount(res.data) }
  },
}
