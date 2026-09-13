import type {
  CargoCategory,
  ContractDocumentStatus,
  ContractStatus,
} from '../types/contract.type'
import { getDateLocale } from '@/i18n/locale'

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  draft: 'مسودة',
  pending_approval: 'بانتظار الاعتماد',
  active: 'ساري',
  expired: 'منتهي',
  cancelled: 'ملغى',
}

export const CARGO_CATEGORY_LABELS: Record<CargoCategory, string> = {
  mixed_container: 'حاويات مختلطة',
  packages: 'طرود',
  bulk: 'فرط',
}

export const DOCUMENT_STATUS_LABELS: Record<ContractDocumentStatus, string> = {
  generated: 'مُنشأ',
  sent: 'مُرسل',
  approved: 'معتمد',
  signed: 'موقّع',
  archived: 'مؤرشف',
}

export const CONTRACT_STATUSES: ContractStatus[] = [
  'draft',
  'pending_approval',
  'active',
  'expired',
  'cancelled',
]

export const CARGO_CATEGORIES: CargoCategory[] = [
  'mixed_container',
  'packages',
  'bulk',
]

export const DOCUMENT_STATUSES: ContractDocumentStatus[] = [
  'generated',
  'sent',
  'approved',
  'signed',
  'archived',
]

export function formatMoney(value: number | string | null | undefined): string {
  if (value == null || value === '') return '—'
  const n = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(getDateLocale(), { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}
