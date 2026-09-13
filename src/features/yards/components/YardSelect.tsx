import { useYards } from '../hooks/useYards'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface YardSelectProps {
  value: number | null
  onChange: (yardId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  activeOnly?: boolean
}

/** Yards picker for operational yard flows (entries / slots / rates). */
export function YardSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر الساحة —'),
  className = 'input w-full',
  activeOnly = true,
}: YardSelectProps) {
  const { data, isLoading } = useYards({ per_page: 200, status: activeOnly ? 'active' : 'all' })
  const yards = getPaginatedItems(data).filter((y) => (activeOnly ? y.is_active : true))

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
