import { createCrudService } from '@/lib/genericCrudService'
import type {
  ClientBranch,
  CreateClientBranchInput,
  UpdateClientBranchInput,
} from '../types/clientBranch.type'

export const clientBranchService = createCrudService<
  ClientBranch,
  CreateClientBranchInput,
  UpdateClientBranchInput
>('/sub-clients')
