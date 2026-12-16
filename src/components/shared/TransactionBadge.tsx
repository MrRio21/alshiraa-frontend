import { StatusBadge } from './StatusBadge'
import type { OperationType } from '@/features/transport/types/shipment.type'
import { OPERATION_TYPE_LABELS } from '@/features/transport/utils/shipmentLabels'
import { TransactionType } from '@/features/transport/types/shipment.type'
import { t } from '@/i18n/t'


const STRING_VARIANTS: Record<OperationType, { label: string; variant: 'navy' | 'info' | 'warning' }> = {
  import: { get label() { return t(OPERATION_TYPE_LABELS.import) }, variant: 'navy' },
  export: { get label() { return t(OPERATION_TYPE_LABELS.export) }, variant: 'info' },
  transit: { get label() { return t(OPERATION_TYPE_LABELS.transit) }, variant: 'warning' },
}

const LEGACY_MAP: Record<number, OperationType> = {
  [TransactionType.Import]: 'import',
  [TransactionType.Export]: 'export',
  [TransactionType.Transit]: 'transit',
}

interface TransactionBadgeProps {
  type: OperationType | TransactionType | number | string | null | undefined
}

export function TransactionBadge({ type }: TransactionBadgeProps) {
  let key: OperationType | undefined
  if (typeof type === 'string' && type in STRING_VARIANTS) {
    key = type as OperationType
  } else if (typeof type === 'number') {
    key = LEGACY_MAP[type]
  }

  const config = key
    ? STRING_VARIANTS[key]
    : { label: '—', variant: 'neutral' as const }

  return <StatusBadge variant={config.variant} label={t(config.label)} />
}
