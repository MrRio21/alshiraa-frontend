import { useClients } from '../hooks/useClients'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface ClientSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  /** When true, only active clients (Backend status=active). */
  activeOnly?: boolean
}

export function ClientSelect({
  value,
  onChange,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— اختر العميل —'),
  className = 'input w-full',
  activeOnly = true,
}: ClientSelectProps) {
  const { data, isLoading, error } = useClients(
    {
      per_page: 200,
      status: activeOnly ? 'active' : undefined,
    },
    { skipGlobalErrorHandler: true }
  )
  const clients = getPaginatedItems(data)

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        
        {t('تعذر تحميل قائمة العملاء. تأكد أن لديك صلاحية عرض العملاء أو صلاحية مالية تتيح اختيار العميل.')}
      </p>
    )
  }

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
      {(allowEmpty || value == null) && (
        <option value="">{isLoading ? t('جارٍ التحميل...') : emptyLabel}</option>
      )}
      {clients.map((client) => (
        <option key={client.id} value={client.id}>
          {client.name_ar || client.name} ({client.code ?? client.id})
        </option>
      ))}
    </select>
  )
}
