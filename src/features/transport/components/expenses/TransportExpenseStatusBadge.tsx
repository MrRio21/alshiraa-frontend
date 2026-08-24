import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  getTransportExpenseStatusLabel,
  getTransportExpenseStatusVariant,
} from '../../constants/transportExpense.constants'
import type { TransportExpenseStatus } from '../../types/transportExpense.type'

interface TransportExpenseStatusBadgeProps {
  status: TransportExpenseStatus | string
  label?: string
}

export function TransportExpenseStatusBadge({ status, label }: TransportExpenseStatusBadgeProps) {
  return (
    <StatusBadge
      variant={getTransportExpenseStatusVariant(status)}
      label={label ?? getTransportExpenseStatusLabel(status)}
    />
  )
}
