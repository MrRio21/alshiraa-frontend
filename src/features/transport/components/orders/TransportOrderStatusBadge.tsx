import { StatusBadge } from '@/components/shared/StatusBadge'
import type { TransportOrderStatus } from '../../types/transportOrder.type'
import {
  getTransportOrderStatusLabel,
  getTransportOrderStatusVariant,
} from '../../constants/transportOrder.constants'

interface TransportOrderStatusBadgeProps {
  status: TransportOrderStatus | string
  label?: string
}

export function TransportOrderStatusBadge({ status, label }: TransportOrderStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportOrderStatusVariant(status)}
      label={label ?? getTransportOrderStatusLabel(status)}
    />
  )
}
