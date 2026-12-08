import { getPaginatedItems } from '@/lib/normalizePagination'
import { useTransportCarriers } from '../../hooks/useTransportCarriers'
import { selectClassName } from './formUtils'
import { t } from '@/i18n/t'

interface CarrierSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  required?: boolean
  activeOnly?: boolean
  /** Trip pickers: only carriers with an active contract today (the trip cost comes from it). */
  withActiveContract?: boolean
}

/** Alias: TransportCarrierSelect */
export function CarrierSelect({
  value,
  onChange,
  disabled,
  required,
  activeOnly = true,
  withActiveContract = false,
}: CarrierSelectProps) {
  const { data, isLoading, error } = useTransportCarriers({
    per_page: 200,
    status: activeOnly ? 'active' : undefined,
    ...(withActiveContract ? { has_active_contract: 1 } : {}),
  })

  const carriers = getPaginatedItems(data)

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        
        {t('تعذر تحميل شركات النقل — تحقق من صلاحية transport-carriers.index')}
      </p>
    )
  }

  return (
    <select
      className={selectClassName}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      disabled={disabled || isLoading}
      required={required}
    >
      <option value="">{isLoading ? t('جارٍ التحميل...') : t('اختر شركة النقل')}</option>
      {!isLoading && carriers.length === 0 ? (
        <option value="" disabled>
          {withActiveContract ? t('لا توجد شركات نقل لها عقد ساري') : t('لا توجد شركات نقل')}
        </option>
      ) : null}
      {carriers.map((carrier) => (
        <option key={carrier.id} value={carrier.id}>
          {carrier.name_ar} ({carrier.carrier_code})
        </option>
      ))}
    </select>
  )
}

export const TransportCarrierSelect = CarrierSelect
