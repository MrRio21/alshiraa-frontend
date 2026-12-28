import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import type {
  YardServiceItem,
  CreateYardServiceInput,
  UpdateYardServiceInput,
} from '../types/yardService.type'

export const yardServiceCatalogService = {
  ...createCrudService<YardServiceItem, CreateYardServiceInput, UpdateYardServiceInput>('/yard-services'),

  /** Active services for pickers (any signed-in user); with a yard, at that yard's prices. */
  options: async (yardId?: number): Promise<YardServiceItem[]> => {
    const res = await axiosInstance.get<YardServiceItem[]>('/yard-services/options', {
      params: yardId ? { yard_id: yardId } : undefined,
    })
    return res.data
  },
}
