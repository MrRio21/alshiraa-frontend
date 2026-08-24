import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Port } from '@/features/ports/types/port.type'

export interface Terminal extends BaseEntity {
  port_id: number
  code: string | null
  name?: string
  name_ar: string
  name_en: string | null
  is_active: boolean
  port?: Pick<Port, 'id' | 'code' | 'name_ar' | 'name_en' | 'port_type'> | null
}

export interface TerminalListParams extends PaginationParams {
  port_id?: number
}

export interface CreateTerminalInput {
  port_id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  is_active?: boolean
}

export type UpdateTerminalInput = Partial<CreateTerminalInput>
