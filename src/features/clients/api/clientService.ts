import { createCrudService } from '@/lib/genericCrudService'
import type { Client, CreateClientInput, UpdateClientInput } from '../types/client.type'

export const clientService = createCrudService<
  Client,
  CreateClientInput,
  UpdateClientInput
>('/clients')
