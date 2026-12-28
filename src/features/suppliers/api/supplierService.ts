import { createCrudService } from '@/lib/genericCrudService'
import { axiosInstance } from '@/lib/axios'
import type {
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput,
} from '../types/supplier.type'

const crud = createCrudService<
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput
>('/suppliers')

export const supplierService = {
  ...crud,
  /** Suggested code for a new supplier (e.g. SUP-008); the user can still edit it. */
  getNextCode: async (): Promise<string> => {
    const res = await axiosInstance.get<{ code?: string }>('/suppliers/next-code')
    return res.data?.code ?? ''
  },
}
