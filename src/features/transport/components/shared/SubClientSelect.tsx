import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { clientBranchService } from '@/features/client-branches/api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { selectClassName } from './formUtils'

interface SubClientSelectProps {
  clientId: number | null | undefined
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
}

export function SubClientSelect({ clientId, value, onChange, disabled }: SubClientSelectProps) {
  const params = clientId ? { client_id: clientId, per_page: 200 } : undefined
  const { data, isLoading, error } = useQuery({
    queryKey: clientBranchKeys.list(params),
    queryFn: () => clientBranchService.getAll(params),
    enabled: !!clientId,
  })

  const branches = getPaginatedItems(data)
  const options = useMemo(
    () =>
      branches.map((branch) => ({
        value: branch.id,
        label: branch.name_ar || branch.name || `#${branch.id}`,
      })),
    [branches]
  )

  if (!clientId) {
    return (
      <select className={selectClassName} disabled>
        <option value="">اختر العميل أولاً</option>
      </select>
    )
  }

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        تعذر تحميل العملاء الفرعيين
      </p>
    )
  }

  return (
    <select
      className={selectClassName}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
      disabled={disabled || isLoading}
    >
      <option value="">{isLoading ? 'جارٍ التحميل...' : 'بدون عميل فرعي'}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
