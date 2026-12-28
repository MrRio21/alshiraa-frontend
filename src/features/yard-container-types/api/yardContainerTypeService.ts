import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import type { CreateYardContainerTypeInput, YardContainerType } from '../types/yardContainerType.type'

export const yardContainerTypeService = {
  ...createCrudService<YardContainerType, CreateYardContainerTypeInput, Partial<CreateYardContainerTypeInput>>('/yard-container-types'),

  /** Active types for the check-in form (any signed-in user). */
  options: async (): Promise<YardContainerType[]> => {
    const res = await axiosInstance.get<YardContainerType[]>('/yard-container-types/options')
    return res.data
  },
}
