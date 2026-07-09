import { createCrudService } from '@/lib/genericCrudService'
import type {
  YardEntry,
  CreateYardEntryInput,
  UpdateYardEntryInput,
} from '../types/yardEntry.type'

export const yardEntryService = createCrudService<
  YardEntry,
  CreateYardEntryInput,
  UpdateYardEntryInput
>('/yard-entries')
