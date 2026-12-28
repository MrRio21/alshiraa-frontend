import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'

export interface UserYards {
  /** Holds «كل الساحات»: sees every yard whatever is assigned here. */
  sees_all: boolean
  yards: { id: number; code: string; name: string; is_active: boolean }[]
}

export const userYardsApi = {
  get: async (userId: number): Promise<UserYards> =>
    (await axiosInstance.get<UserYards>(API_ROUTES.users.yards(userId))).data,

  /** Replaces the user's yards. */
  update: async (userId: number, yardIds: number[]): Promise<UserYards> =>
    (await axiosInstance.put<UserYards>(API_ROUTES.users.yards(userId), { yard_ids: yardIds })).data,
}
