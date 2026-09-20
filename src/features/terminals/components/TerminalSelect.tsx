import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'

interface TerminalSelectProps {
  value: number | null
  onChange: (terminalId: number | null) => void
  portId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

export function TerminalSelect({
  value,
  onChange,
  portId,
  disabled,
  allowEmpty = false,
  emptyLabel = t('— اختر المحطة —'),
  className = 'input w-full',
}: TerminalSelectProps) {
  const selectedPortId = portId && portId > 0 ? portId : undefined
  return (
    <ResourceOptionSelect
      resourcePath="terminals"
      value={value}
      onChange={onChange}
      params={selectedPortId ? { port_id: selectedPortId } : undefined}
      disabled={disabled}
      allowEmpty={allowEmpty}
      emptyLabel={emptyLabel}
      className={className}
      skipGlobalErrorHandler
      loadingLabel={t('جارٍ تحميل المحطات...')}
      errorMessage={t('تعذر تحميل المحطات. تأكد من صلاحية عرض المحطات أو إنشاء الشحنات.')}
    />
  )
}
