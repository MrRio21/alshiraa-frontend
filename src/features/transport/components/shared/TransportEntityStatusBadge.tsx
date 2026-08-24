import { StatusBadge } from '@/components/shared/StatusBadge'
import { getActiveLabel, getActiveVariant } from '../../utils/transportEnums'

interface TransportEntityStatusBadgeProps {
  isActive: boolean
  label?: string
}

export function TransportEntityStatusBadge({ isActive, label }: TransportEntityStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getActiveVariant(isActive)}
      label={label ?? getActiveLabel(isActive)}
    />
  )
}
