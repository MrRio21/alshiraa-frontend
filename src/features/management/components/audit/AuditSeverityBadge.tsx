import { StatusBadge } from '@/components/shared/StatusBadge'
import { getAuditSeverityLabel, isKnownAuditSeverity } from '../../utils/auditLabels'

const SEVERITY_VARIANT = {
  critical: 'danger',
  high: 'warning',
  warning: 'info',
  info: 'neutral',
} as const

export function AuditSeverityBadge({ severity }: { severity: string }) {
  const variant = isKnownAuditSeverity(severity) ? SEVERITY_VARIANT[severity] : 'neutral'
  return <StatusBadge variant={variant} label={getAuditSeverityLabel(severity)} />
}
