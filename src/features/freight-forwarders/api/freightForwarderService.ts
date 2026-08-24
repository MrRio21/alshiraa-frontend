import { createCrudService } from '@/lib/genericCrudService'
import type {
  FreightForwarder,
  CreateFreightForwarderInput,
  UpdateFreightForwarderInput,
} from '../types/freightForwarder.type'

export const freightForwarderService = createCrudService<
  FreightForwarder,
  CreateFreightForwarderInput,
  UpdateFreightForwarderInput
>('/freight-forwarders')
