import { StatusBadge } from '@/components/shared/StatusBadge'
import type { TransportVehicleStatus } from '../../types/transportVehicle.types'
import {
  getTransportVehicleStatusLabel,
  getTransportVehicleStatusVariant,
} from '../../utils/transportEnums'

interface TransportVehicleStatusBadgeProps {
  status: TransportVehicleStatus
  label?: string
}

export function TransportVehicleStatusBadge({ status, label }: TransportVehicleStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportVehicleStatusVariant(status)}
      label={label ?? getTransportVehicleStatusLabel(status)}
    />
  )
}
