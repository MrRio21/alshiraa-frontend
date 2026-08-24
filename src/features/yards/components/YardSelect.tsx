import { useYards } from '../hooks/useYards'
import { getPaginatedItems } from '@/lib/normalizePagination'

interface YardSelectProps {
  value: number | null
  onChange: (yardId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

/** Active yards picker for operational yard flows (entries / slots). */
export function YardSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = '— اختر الساحة —',
  className = 'input w-full',
}: YardSelectProps) {
  const { data, isLoading } = useYards({ per_page: 200 })
  const yards = getPaginatedItems(data).filter((y) => y.is_active)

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
      {yards.map((yard) => (
        <option key={yard.id} value={yard.id}>
          {yard.code} — {yard.name ?? yard.name_ar}
        </option>
      ))}
    </select>
  )
}
