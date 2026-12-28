import { useCurrentYard } from '../hooks/useCurrentYard'
import { t } from '@/i18n/t'

interface YardSelectProps {
  id?: string
  label?: string
  value: number | null
  onChange: (yardId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  /** Name of the saved yard, in case it is no longer active. */
  savedName?: string | null
}

/** Active yards picker for operational yard flows (entries / slots / rates). */
export function YardSelect({
  id,
  label,
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر الساحة —'),
  className = 'input w-full',
  savedName,
}: YardSelectProps) {
  const { yards, isLoading } = useCurrentYard()
  const missing = value != null && savedName && !yards.some((yard) => yard.id === value)

  return (
    <select
      id={id}
      aria-label={label}
      className={className}
      disabled={disabled || isLoading}
      value={value ?? ''}
      onChange={(e) => {
        const raw = e.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && <option value="">{emptyLabel}</option>}
      {missing && <option value={value}>{savedName}</option>}
      {yards.map((yard) => (
        <option key={yard.id} value={yard.id}>
          {yard.code} — {yard.name}
        </option>
      ))}
    </select>
  )
}
