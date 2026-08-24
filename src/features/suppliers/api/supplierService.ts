import { createCrudService } from '@/lib/genericCrudService'
import type {
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput,
} from '../types/supplier.type'

export const supplierService = createCrudService<
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput
>('/suppliers')
