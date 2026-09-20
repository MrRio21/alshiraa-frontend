import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface ClientSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  /** Kept for call-site compatibility; options already return active records. */
  activeOnly?: boolean
}

export function ClientSelect({
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— اختر العميل —'),
  className = 'input w-full',
}: ClientSelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="clients"
      value={value}
      onChange={onChange}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
      skipGlobalErrorHandler
      errorMessage={t(
        'تعذر تحميل قائمة العملاء. تأكد أن لديك صلاحية عرض العملاء أو صلاحية مالية تتيح اختيار العميل.'
      )}
    />
  )
}
