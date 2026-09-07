import { axiosInstance } from '@/lib/axios'
import type {
  AccessControlOverviewResponse,
  AccessControlUserDetail,
  AccessControlUserListParams,
  AccessControlUsersResponse,
  AccessRoleCompareResponse,
} from '../types/accessControl.type'

export const accessControlService = {
  getOverview: async (): Promise<AccessControlOverviewResponse> => {
    const res = await axiosInstance.get<AccessControlOverviewResponse>(
      '/management/access-control/overview',
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },

  getUsers: async (params?: AccessControlUserListParams): Promise<AccessControlUsersResponse> => {
    const res = await axiosInstance.get<AccessControlUsersResponse>('/management/access-control/users', {
      params,
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  getUser: async (id: number): Promise<AccessControlUserDetail> => {
    const res = await axiosInstance.get<AccessControlUserDetail>(
      `/management/access-control/users/${id}`,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },

  compareRoles: async (roles: string[]): Promise<AccessRoleCompareResponse> => {
    const search = new URLSearchParams()
    for (const role of roles) {
      search.append('roles[]', role)
    }
    const res = await axiosInstance.get<AccessRoleCompareResponse>(
      `/management/access-control/roles/compare?${search.toString()}`,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },
}
