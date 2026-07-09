export type ShipmentAttachmentFile = {
  attachment_name_id: number
  file: File | null
  attachmentName: { name_ar: string; name_en: string; is_required: boolean }
}
