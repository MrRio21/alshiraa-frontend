import { createCrudService } from '@/lib/genericCrudService'
import type {
  ChargeType,
  CreateChargeTypeInput,
  UpdateChargeTypeInput,
} from '../types/chargeType.type'

export const chargeTypeService = createCrudService<
  ChargeType,
  CreateChargeTypeInput,
  UpdateChargeTypeInput
>('/shipment-charge-types')
