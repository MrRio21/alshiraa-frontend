import { usePorts } from '../hooks/usePorts'
import { getPaginatedItems } from '@/lib/normalizePagination'

interface PortSelectProps {
  value: number | null
  onChange: (portId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

/** Simple reusable port picker backed by GET /ports. */
export function PortSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = '— اختر الميناء —',
  className = 'input w-full',
}: PortSelectProps) {
  const { data, isLoading } = usePorts({ per_page: 100, status: 'active' })
  const ports = getPaginatedItems(data)

  return (
    <select
      className={className}
      disabled={disabled || isLoading}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {ports.map((port) => (
        <option key={port.id} value={port.id}>
          {port.name_ar}
          {port.code ? ` (${port.code})` : ''}
        </option>
      ))}
    </select>
  )
}
