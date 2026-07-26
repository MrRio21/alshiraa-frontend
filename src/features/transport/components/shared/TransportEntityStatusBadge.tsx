import { StatusBadge } from '@/components/shared/StatusBadge'
import { EntityStatus } from '@/features/master-data/types'
import {
  getTransportEntityStatusLabel,
  getTransportEntityStatusVariant,
} from '../../utils/transportEnums'

interface TransportEntityStatusBadgeProps {
  status: EntityStatus
  label?: string
}

export function TransportEntityStatusBadge({ status, label }: TransportEntityStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportEntityStatusVariant(status)}
      label={label ?? getTransportEntityStatusLabel(status)}
    />
  )
}
