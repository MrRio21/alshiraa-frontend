import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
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

export function SubClientSelect({
  clientId,
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— بدون عميل فرعي —'),
  className = 'input w-full',
}: SubClientSelectProps) {
  if (!clientId) {
    return (
      <select className={className} disabled>
        <option value="">{t('اختر العميل أولاً')}</option>
      </select>
    )
  }

  return (
    <ResourceOptionSelect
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
