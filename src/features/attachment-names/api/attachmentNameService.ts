import { createCrudService } from '@/lib/genericCrudService'
import type {
  AttachmentName,
  CreateAttachmentNameInput,
  UpdateAttachmentNameInput,
} from '../types/attachmentName.type'

export const attachmentNameService = createCrudService<
  AttachmentName,
  CreateAttachmentNameInput,
  UpdateAttachmentNameInput
>('/attachment-names')
