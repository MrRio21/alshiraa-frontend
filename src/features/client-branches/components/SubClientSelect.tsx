import { useQuery } from '@tanstack/react-query'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import { getPaginatedItems } from '@/lib/normalizePagination'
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
  const params = clientId
    ? { client_id: clientId, per_page: 200, status: 'active' as const }
    : undefined
  const { data, isLoading, error } = useQuery({
    queryKey: clientBranchKeys.list(params),
    queryFn: () => clientBranchService.getAll(params),
    enabled: !!clientId,
  })
  const branches = getPaginatedItems(data)

  if (!clientId) {
    return (
      <select className={className} disabled>
        <option value="">{t('اختر العميل أولاً')}</option>
      </select>
    )
  }

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        
        {t('تعذر تحميل العملاء الفرعيين — تحقق من صلاحية sub-clients.index')}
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
      {branches.map((branch) => (
        <option key={branch.id} value={branch.id}>
          {branch.name_ar || branch.name || `#${branch.id}`}
        </option>
      ))}
    </select>
  )
}
