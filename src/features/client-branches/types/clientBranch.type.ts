import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Client } from '@/features/clients/types/client.type'

/**
 * Sub Client (عميل فرعي) — Backend V5 `SubClientResource`.
 * API path: `/sub-clients`
 */
export interface SubClient extends BaseEntity {
  client_id: number
  name: string
  name_ar: string
  name_en: string | null
  client?: Client | null
}

export interface SubClientListParams extends PaginationParams {
  client_id?: number
}

export interface CreateSubClientInput {
  client_id: number
  name_ar: string
  name_en?: string | null
}

export type UpdateSubClientInput = Partial<CreateSubClientInput>

/** @deprecated Use SubClient — kept for gradual rename of feature folder. */
export type ClientBranch = SubClient
export type CreateClientBranchInput = CreateSubClientInput
export type UpdateClientBranchInput = UpdateSubClientInput
