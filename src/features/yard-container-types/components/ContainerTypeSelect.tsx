import { useYardContainerTypeOptions } from '../hooks/useYardContainerTypes'
import type { YardContainerType } from '../types/yardContainerType.type'
import { t } from '@/i18n/t'

/** The active container types; `saved` keeps an entry's own type listed after it is switched off. */
export function ContainerTypeSelect({
  id,
  value,
  onChange,
  saved,
}: {
  id: string
  value: number | null
  onChange: (id: number | null) => void
  saved?: YardContainerType | null
}) {
  const { data: options = [], isLoading } = useYardContainerTypeOptions()
  const types = saved && !options.some((type) => type.id === saved.id) ? [...options, saved] : options

  return (
    <select
      id={id}
      className="input w-full"
      value={value ?? ''}
      disabled={isLoading}
      onChange={(event) => onChange(Number(event.target.value) || null)}
    >
      <option value="">{t('— اختر نوع الحاوية —')}</option>
      {types.map((type) => (
        <option key={type.id} value={type.id}>
          {type.name}
        </option>
      ))}
    </select>
  )
}
