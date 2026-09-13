import { useTerminals } from '../hooks/useTerminals'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface TerminalSelectProps {
  value: number | null
  onChange: (terminalId: number | null) => void
  /** When set, filters via GET /terminals?port_id= */
  portId?: number | null
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

function terminalLabel(terminal: {
  id: number
  name_ar?: string | null
  name?: string | null
  name_en?: string | null
  code?: string | null
  port?: { name_ar?: string | null; name?: string | null } | null
}): string {
  const name =
    terminal.name_ar?.trim() || terminal.name?.trim() || terminal.name_en?.trim() || `#${terminal.id}`
  const portName = terminal.port?.name_ar?.trim() || terminal.port?.name?.trim()
  const withPort = portName ? `${name} — ${portName}` : name
  return terminal.code ? `${withPort} (${terminal.code})` : withPort
}

/** Simple reusable terminal picker; supports optional port_id filter. */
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
  const { data, isLoading, error } = useTerminals({
    per_page: 200,
    status: 'active',
    port_id: selectedPortId,
  })
  const terminals = getPaginatedItems(data)

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        
        {t('تعذر تحميل المحطات. تأكد من صلاحية عرض المحطات أو إنشاء الشحنات.')}
      </p>
    )
  }

  const emptyHint = selectedPortId
    ? t('لا توجد محطات نشطة لميناء الوصول المختار')
    : t('لا توجد محطات نشطة')

  return (
    <div className="space-y-1">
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
          <option value="">{isLoading ? t('جارٍ تحميل المحطات...') : emptyLabel}</option>
        )}
        {!isLoading && terminals.length === 0 && (
          <option value="" disabled>
            {emptyHint}
          </option>
        )}
        {terminals.map((terminal) => (
          <option key={terminal.id} value={terminal.id}>
            {terminalLabel(terminal)}
          </option>
        ))}
      </select>
      {!isLoading && selectedPortId != null && terminals.length === 0 && (
        <p className="text-xs text-slate-500">
          
          {t('لا توجد محطة مرتبطة بميناء الوصول. أضف محطة لهذا الميناء من شاشة المحطات.')}
        </p>
      )}
    </div>
  )
}
