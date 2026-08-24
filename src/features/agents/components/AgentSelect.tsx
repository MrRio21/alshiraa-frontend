import { useAgents } from '../hooks/useAgents'
import { getPaginatedItems } from '@/lib/normalizePagination'

interface AgentSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

export function AgentSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = '— اختر الوكيل —',
  className = 'input w-full',
}: AgentSelectProps) {
  const { data, isLoading } = useAgents({ per_page: 100, status: 'active' })
  const items = getPaginatedItems(data)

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
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name_ar}
        </option>
      ))}
    </select>
  )
}
