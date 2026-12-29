import { axiosInstance } from '@/lib/axios'
import type {
  Account,
  AccountCreateInput,
  AccountKind,
  AccountOption,
  AccountType,
  AccountUpdateInput,
  BankDetailsInput,
} from '../types/account.type'

/** The company's whole chart, or the yards' own accounts only. */
export type ChartOf = 'company' | 'yards'

const COMPANY = '/accounting/accounts'

const chartApi = (BASE: string) => ({
  tree: async (): Promise<Account[]> => {
    const res = await axiosInstance.get<Account[]>(BASE)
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

  /** IBAN, number, SWIFT and visibility of a bank account. */
  saveBank: async (id: number, data: BankDetailsInput): Promise<Account> => {
    const res = await axiosInstance.put<Account>(`${BASE}/${id}/bank`, data)
    return res.data
  },

  uploadBankLogo: async (id: number, logo: File): Promise<Account> => {
    const form = new FormData()
    form.append('logo', logo)
    const res = await axiosInstance.post<Account>(`${BASE}/${id}/bank/logo`, form, { timeout: 60_000 })
    return res.data
  },

  removeBankLogo: async (id: number): Promise<Account> => {
    const res = await axiosInstance.delete<Account>(`${BASE}/${id}/bank/logo`)
    return res.data
  },

  bankLogoBlob: async (id: number): Promise<Blob> => {
    const res = await axiosInstance.get<Blob>(`${BASE}/${id}/bank/logo`, { responseType: 'blob', params: { _: Date.now() }, skipGlobalErrorHandler: true })
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`${BASE}/${id}`)
  },
})

/** Chart of accounts. */
export const accountsService = {
  ...chartApi(COMPANY),

  /** Active leaf accounts of the given kinds, for pickers. */
  options: async (kinds: AccountKind[], types?: AccountType[]): Promise<AccountOption[]> => {
    const params = types?.length ? { kinds: kinds.join(','), types: types.join(',') } : { kinds: kinds.join(',') }
    const res = await axiosInstance.get<AccountOption[]>(`${COMPANY}/options`, { params })
    return res.data
  },
}

export const yardAccountsService = chartApi('/accounting/yard-accounts')

export const chartService = (of: ChartOf) => (of === 'yards' ? yardAccountsService : accountsService)
