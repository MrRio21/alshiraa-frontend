import { useTerminals } from '../hooks/useTerminals'
import { getPaginatedItems } from '@/lib/normalizePagination'

interface TerminalSelectProps {
  value: number | null
  onChange: (terminalId: number | null) => void
  /** When set, filters via GET /terminals?port_id= */
  portId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

/** Simple reusable terminal picker; supports optional port_id filter. */
export function TerminalSelect({
  value,
  onChange,
  portId,
  disabled,
  allowEmpty = false,
  emptyLabel = '— اختر المحطة —',
  className = 'input w-full',
}: TerminalSelectProps) {
  const { data, isLoading } = useTerminals({
    per_page: 100,
    status: 'active',
    port_id: portId ?? undefined,
  })
  const terminals = getPaginatedItems(data)

  return (
    <select
      className={className}
      disabled={disabled || isLoading || (portId != null && portId <= 0)}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {terminals.map((terminal) => (
        <option key={terminal.id} value={terminal.id}>
          {terminal.name_ar}
          {terminal.code ? ` (${terminal.code})` : ''}
        </option>
      ))}
    </select>
  )
}
