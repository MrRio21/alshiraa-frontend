import { TransactionType } from '@/features/shipments/types/shipment.type'
import { StatusBadge } from './StatusBadge'

const TRANSACTION_VARIANTS: Record<TransactionType, { label: string; variant: 'navy' | 'info' | 'warning' }> = {
  [TransactionType.Import]: { label: 'استيراد', variant: 'navy' },
  [TransactionType.Export]: { label: 'تصدير', variant: 'info' },
  [TransactionType.Transit]: { label: 'ترانزيت', variant: 'warning' },
}

interface TransactionBadgeProps {
  type: TransactionType
}

export function TransactionBadge({ type }: TransactionBadgeProps) {
  const config = TRANSACTION_VARIANTS[type] ?? { label: '—', variant: 'neutral' as const }

  return <StatusBadge variant={config.variant} label={config.label} />
}
