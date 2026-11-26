import { SearchableResourceSelect } from '@/components/shared/SearchableResourceSelect'
import { t } from '@/i18n/t'

interface SubClientSelectProps {
  clientId: number | null | undefined
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

/**
 * Searchable: a main client (e.g. Global Sail) can have hundreds of
 * sub-clients, so the list filters by name or code as you type.
 */
export function SubClientSelect({
  clientId,
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— بدون عميل فرعي —'),
  className,
}: SubClientSelectProps) {
  if (!clientId) {
    return (
      <select className={className ?? 'input w-full'} disabled>
        <option value="">{t('اختر العميل أولاً')}</option>
      </select>
    )
  }

  return (
    <SearchableResourceSelect
      resourcePath="sub-clients"
      value={value}
      onChange={onChange}
      params={{ client_id: clientId }}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
      errorMessage={t('تعذر تحميل العملاء الفرعيين — تحقق من صلاحية sub-clients.index')}
    />
  )
}
