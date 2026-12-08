import { createCrudService } from '@/lib/genericCrudService'
import type {
  CreateServiceInput,
  Service,
  UpdateServiceInput,
} from '../types/service.type'

export const serviceCatalogService = createCrudService<
  Service,
  CreateServiceInput,
  UpdateServiceInput
>('/services')
