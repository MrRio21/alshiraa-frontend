import { StatusBadge } from '@/components/shared/StatusBadge'
import type { TransportDriverStatus } from '../../types/transportDriver.types'
import {
  getTransportDriverStatusLabel,
  getTransportDriverStatusVariant,
} from '../../utils/transportEnums'

interface TransportDriverStatusBadgeProps {
  status: TransportDriverStatus
  label?: string
}

export function TransportDriverStatusBadge({ status, label }: TransportDriverStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportDriverStatusVariant(status)}
      label={label ?? getTransportDriverStatusLabel(status)}
    />
  )
}
