import { axiosInstance } from '@/lib/axios'
import type {
  Account,
  AccountCreateInput,
  AccountKind,
  AccountOption,
  AccountUpdateInput,
} from '../types/account.type'

const BASE = '/accounting/accounts'

/** Chart of accounts. */
export const accountsService = {
  tree: async (): Promise<Account[]> => {
    const res = await axiosInstance.get<Account[]>(BASE)
    return res.data
  },

  /** Active leaf accounts of the given kinds, for pickers. */
  options: async (kinds: AccountKind[]): Promise<AccountOption[]> => {
    const res = await axiosInstance.get<AccountOption[]>(`${BASE}/options`, { params: { kinds: kinds.join(',') } })
    return res.data
  },

  create: async (data: AccountCreateInput): Promise<Account> => {
    const res = await axiosInstance.post<Account>(BASE, data)
    return res.data
  },

  update: async (id: number, data: AccountUpdateInput): Promise<Account> => {
    const res = await axiosInstance.put<Account>(`${BASE}/${id}`, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`${BASE}/${id}`)
  },
}
