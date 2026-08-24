import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** DocumentTypeResource */
export interface DocumentType extends BaseEntity {
  code: string | null
  name_ar: string
  name_en: string | null
  module_name: string | null
  is_active: boolean
  created_by: number | null
}

export type DocumentTypeListParams = PaginationParams

/** StoreDocumentTypeRequest / Postman */
export interface CreateDocumentTypeInput {
  code?: string | null
  name_ar: string
  name_en?: string | null
  module_name?: string | null
  is_active?: boolean
}

export type UpdateDocumentTypeInput = Partial<CreateDocumentTypeInput>
