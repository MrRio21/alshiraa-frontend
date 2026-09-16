import type { DocumentType } from '@/features/document-types/types/documentType.type'
import type { ShipmentDocument } from '../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

export type EntryDocumentKind = 'bayan' | 'bl'

export function formatDocumentBytes(size: number | null | undefined): string {
  if (size == null) return '—'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export const ENTRY_DOCUMENT_SLOTS: {
  kind: EntryDocumentKind
  title: string
  description: string
}[] = [
  {
    kind: 'bayan',
    title: 'البيان المبدئي',
    description: 'ارفق ملف البيان المبدئي لهذه المعاملة.',
  },
  {
    kind: 'bl',
    title: 'البوليصة',
    description: 'ارفق بوليصة الشحن أو AWB.',
  },
]

function typeHaystack(type: {
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
}): string {
  return `${type.code ?? ''} ${type.name_ar ?? ''} ${type.name_en ?? ''}`.toLowerCase()
}

export function isBillOfLadingDocumentType(type: {
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
} | null | undefined): boolean {
  if (!type) return false
  const hay = typeHaystack(type)
  return (
    hay.includes(t('بوليصة')) ||
    hay.includes('bill of lading') ||
    hay.includes('bill_of_lading') ||
    hay.includes('bill-of-lading') ||
    hay.includes('b/l') ||
    hay.includes('air waybill') ||
    hay.includes('airway bill') ||
    hay.includes('air_waybill') ||
    /\b(bl|bol|awb)\b/.test(hay)
  )
}

export function isCustomsDeclarationDocumentType(type: {
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
} | null | undefined): boolean {
  if (!type) return false
  if (isBillOfLadingDocumentType(type)) return false
  const hay = typeHaystack(type)
  return (
    hay.includes(t('بيان')) ||
    hay.includes('bayan') ||
    hay.includes('customs declaration') ||
    hay.includes('customs_declaration') ||
    hay.includes('customs-declaration')
  )
}

export function entryDocumentKindOf(type: {
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
} | null | undefined): EntryDocumentKind | null {
  if (isBillOfLadingDocumentType(type)) return 'bl'
  if (isCustomsDeclarationDocumentType(type)) return 'bayan'
  return null
}

function typeScore(type: DocumentType, kind: EntryDocumentKind): number {
  const hay = typeHaystack(type)
  if (kind === 'bl') {
    if (hay.includes(t('بوليصة')) || hay.includes('bill of lading') || hay.includes('bill_of_lading')) return 3
    if (hay.includes('b/l') || hay.includes('awb') || hay.includes('air waybill')) return 2
    return 1
  }
  if (hay.includes(t('بيان جمرك')) || hay.includes(t('البيان الجمركي')) || hay.includes('customs declaration')) return 3
  if (hay.includes(t('جمرك')) && hay.includes(t('بيان'))) return 2
  return 1
}

export function findEntryDocumentType(
  types: DocumentType[],
  kind: EntryDocumentKind
): DocumentType | undefined {
  const matches = types.filter((type) =>
    kind === 'bl' ? isBillOfLadingDocumentType(type) : isCustomsDeclarationDocumentType(type)
  )
  return matches.sort((a, b) => typeScore(b, kind) - typeScore(a, kind))[0]
}

export function findEntryDocument(
  documents: ShipmentDocument[],
  kind: EntryDocumentKind
): ShipmentDocument | undefined {
  return documents.find((doc) => entryDocumentKindOf(doc.document_type) === kind)
}
