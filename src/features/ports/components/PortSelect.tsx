import { usePorts } from '../hooks/usePorts'
import { getPaginatedItems } from '@/lib/normalizePagination'

interface PortSelectProps {
  value: number | null
  onChange: (portId: number | null) => void
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
}

function portLabel(port: {
  name_ar?: string | null
  name?: string | null
  name_en?: string | null
  code?: string | null
  id: number
}): string {
  const name = port.name_ar?.trim() || port.name?.trim() || port.name_en?.trim() || `#${port.id}`
  return port.code ? `${name} (${port.code})` : name
}

/** Simple reusable port picker backed by GET /ports. */
export function PortSelect({
  value,
  onChange,
  disabled,
  allowEmpty = false,
  emptyLabel = '— اختر الميناء —',
  className = 'input w-full',
}: PortSelectProps) {
  const { data, isLoading, error } = usePorts({ per_page: 200, status: 'active' })
  const ports = getPaginatedItems(data)

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        تعذر تحميل الموانئ. تأكد من صلاحية عرض الموانئ أو إنشاء الشحنات.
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
        <option value="">{isLoading ? 'جارٍ تحميل الموانئ...' : emptyLabel}</option>
      )}
      {!isLoading && ports.length === 0 && (
        <option value="" disabled>
          لا توجد موانئ نشطة
        </option>
      )}
      {ports.map((port) => (
        <option key={port.id} value={port.id}>
          {portLabel(port)}
        </option>
      ))}
    </select>
  )
}
