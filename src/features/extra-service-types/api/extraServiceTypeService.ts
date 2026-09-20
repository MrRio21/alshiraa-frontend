import { createCrudService } from '@/lib/genericCrudService'
import type {
  CreateExtraServiceTypeInput,
  ExtraServiceType,
  UpdateExtraServiceTypeInput,
} from '../types/extraServiceType.type'

export const extraServiceTypeService = createCrudService<
  ExtraServiceType,
  CreateExtraServiceTypeInput,
  UpdateExtraServiceTypeInput
>('/shipment-extra-service-types')
