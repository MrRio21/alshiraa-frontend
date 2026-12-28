import { usePlaceOptions } from '@/features/places/hooks/usePlaceOptions'
import { t } from '@/i18n/t'

interface EmployeeYardSelectProps {
  id: string
  value: number | null
  onChange: (yardId: number | null) => void
  /** The saved yard, in case it is no longer offered. */
  saved?: { id: number; name: string } | null
}

/** The company's own staff, or one yard. HR staff see every yard's name without access to the yards. */
export function EmployeeYardSelect({ id, value, onChange, saved }: EmployeeYardSelectProps) {
  const { data: yards = [], isLoading } = usePlaceOptions('yard')
  const missing = saved && !yards.some((yard) => yard.source_id === saved.id)

  return (
    <select id={id} className="input w-full" disabled={isLoading} value={value ?? ''} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}>
      <option value="">{t('الإدارة العامة')}</option>
      {missing ? <option value={saved.id}>{saved.name}</option> : null}
      {yards.map((yard) => (yard.source_id ? <option key={yard.id} value={yard.source_id}>{yard.name}</option> : null))}
    </select>
  )
}
