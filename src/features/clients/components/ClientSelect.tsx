import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'
import type { ClientActivity } from '../types/clientActivity'

interface ClientSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  /** Kept for call-site compatibility; options already return active records. */
  activeOnly?: boolean
  /** Only clients dealing with this side of the business; all clients when omitted. */
  activity?: ClientActivity
}

export function ClientSelect({
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— اختر العميل —'),
  className = 'input w-full',
  activity,
}: ClientSelectProps) {
  return (
    <ResourceOptionSelect
      resourcePath="clients"
      params={activity ? { activity } : undefined}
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
