import { StatusBadge } from '@/components/shared/StatusBadge'
import { getSeverityLabel, isKnownSeverity } from '../../utils/managementLabels'

const SEVERITY_VARIANT = {
  critical: 'danger',
  high: 'warning',
  medium: 'info',
  low: 'neutral',
} as const

export function SeverityBadge({ severity }: { severity: string }) {
  const variant = isKnownSeverity(severity) ? SEVERITY_VARIANT[severity] : 'neutral'
  return <StatusBadge variant={variant} label={getSeverityLabel(severity)} />
}
