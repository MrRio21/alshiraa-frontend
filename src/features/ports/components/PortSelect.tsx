import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface PortSelectProps {
  value: number | null
  onChange: (portId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

export function PortSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر الميناء —'),
  className = 'input w-full',
}: PortSelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="ports"
      value={value}
      onChange={onChange}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
      skipGlobalErrorHandler
      loadingLabel={t('جارٍ تحميل الموانئ...')}
      errorMessage={t('تعذر تحميل الموانئ. تأكد من صلاحية عرض الموانئ أو إنشاء الشحنات.')}
    />
  )
}
