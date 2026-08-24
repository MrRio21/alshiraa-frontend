import { getPaginatedItems } from '@/lib/normalizePagination'
import { useClients } from '@/features/clients/hooks/useClients'
import { selectClassName } from './formUtils'

interface ClientSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
}

export function ClientSelect({ value, onChange, disabled }: ClientSelectProps) {
  const { data, isLoading, error } = useClients({ per_page: 200 })

  const clients = getPaginatedItems(data)

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        تعذر تحميل العملاء — تحقق من صلاحية clients.index
      </p>
    )
  }

  return (
    <select
      className={selectClassName}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      disabled={disabled || isLoading}
    >
      <option value="">{isLoading ? 'جارٍ التحميل...' : 'بدون عميل'}</option>
      {clients.map((client) => (
        <option key={client.id} value={client.id}>
                      {client.name_ar || client.name} ({client.code ?? client.id})
        </option>
      ))}
    </select>
  )
}
