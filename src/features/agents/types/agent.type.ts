import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface Agent extends BaseEntity {
  code: string
  name?: string
  name_ar: string
  name_en: string | null
  phone: string | null
  email: string | null
  commission_rate: number | null
  is_active: boolean
}

export type AgentListParams = PaginationParams

export interface CreateAgentInput {
  code: string
  name_ar: string
  name_en?: string | null
  phone: string
  email?: string | null
  commission_rate?: number | null
  is_active?: boolean
}

export type UpdateAgentInput = Partial<CreateAgentInput>
