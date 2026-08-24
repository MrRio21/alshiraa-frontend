import { createCrudService } from '@/lib/genericCrudService'
import type {
  DocumentType,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
} from '../types/documentType.type'

export const documentTypeService = createCrudService<
  DocumentType,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput
>('/document-types')
