import { createCrudService } from '@/lib/genericCrudService'
import type {
  ShippingLine,
  CreateShippingLineInput,
  UpdateShippingLineInput,
} from '../types/shippingLine.type'

export const shippingLineService = createCrudService<
  ShippingLine,
  CreateShippingLineInput,
  UpdateShippingLineInput
>('/shipping-lines')
