import { StatusBadge } from '@/components/shared/StatusBadge'
import type { TransportTripStatus } from '../../types/transportTrip.type'
import {
  getTransportTripStatusLabel,
  getTransportTripStatusVariant,
} from '../../constants/transportTrip.constants'

interface TransportTripStatusBadgeProps {
  status: TransportTripStatus | string
  label?: string
}

export function TransportTripStatusBadge({ status, label }: TransportTripStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportTripStatusVariant(status)}
      label={label ?? getTransportTripStatusLabel(status)}
    />
  )
}
