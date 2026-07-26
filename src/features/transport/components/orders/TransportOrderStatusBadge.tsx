import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  TransportBillingStatus,
  TransportOrderStatus,
} from '../../types/transportOrder.type'
import {
  getTransportBillingStatusLabel,
  getTransportBillingStatusVariant,
  getTransportOrderStatusLabel,
  getTransportOrderStatusVariant,
} from '../../constants/transportOrder.constants'

interface TransportOrderStatusBadgeProps {
  status: TransportOrderStatus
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

interface TransportBillingStatusBadgeProps {
  status: TransportBillingStatus
  label?: string
}

export function TransportBillingStatusBadge({ status, label }: TransportBillingStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportBillingStatusVariant(status)}
      label={label ?? getTransportBillingStatusLabel(status)}
    />
  )
}
