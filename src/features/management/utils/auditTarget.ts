import type { AuditLog, AuditTarget } from '../types/audit.type'
import { getAuditEntityLabel } from './auditLabels'
import { getAuditShipmentPath, getAuditTargetPath } from './auditRoutes'
import { t } from '@/i18n/t'

export function getAuditTargetTitle(target: AuditTarget | null | undefined): string {
  if (!target) return t('عنصر غير محدد')
  if (target.label?.trim()) return target.label.trim()
  if (target.id) return `${getAuditEntityLabel(target.type)} #${target.id}`
  return getAuditEntityLabel(target.type)
}

export function getAuditTargetSubtitle(target: AuditTarget | null | undefined): string | null {
  if (!target?.id) return null
  if (target.label?.trim()) return `${getAuditEntityLabel(target.type)} #${target.id}`
  return null
}

export function getPrimaryAuditPath(item: Pick<AuditLog, 'target' | 'shipment_id'>): string | null {
  return getAuditTargetPath(item.target) ?? getAuditShipmentPath(item.shipment_id)
}

export function looksLikeIdentifier(value: string | null | undefined): boolean {
  if (!value) return false
  return /[A-Za-z0-9]/.test(value) && /[\d./:-]/.test(value)
}
