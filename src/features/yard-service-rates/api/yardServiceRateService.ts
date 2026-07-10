import { createCrudService } from '@/lib/genericCrudService'
import type {
  YardServiceRate,
  CreateYardServiceRateInput,
  UpdateYardServiceRateInput,
} from '../types/yardServiceRate.type'

export const yardServiceRateService = createCrudService<
  YardServiceRate,
  CreateYardServiceRateInput,
  UpdateYardServiceRateInput
>('/yard-service-rates')
