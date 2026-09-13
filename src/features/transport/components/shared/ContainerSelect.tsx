import { useMemo } from 'react'
import { useContainers } from '@/features/shipments/hooks/useContainers'
import { selectClassName } from './formUtils'
import { t } from '@/i18n/t'

interface ContainerSelectProps {
  shipmentId: number | null | undefined
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
}

export function ContainerSelect({ shipmentId, value, onChange, disabled }: ContainerSelectProps) {
  const { data: containers, isLoading, error } = useContainers(shipmentId ?? 0)

  const options = useMemo(
    () =>
      (containers ?? []).map((container) => ({
        value: container.id,
        label: container.container_number || `#${container.id}`,
      })),
    [containers]
  )

  if (!shipmentId) {
    return (
      <select className={selectClassName} disabled>
        <option value="">{t('اختر الشحنة أولاً')}</option>
      </select>
    )
  }

  if (error) {
    return (
      <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
        
        {t('تعذر تحميل حاويات الشحنة')}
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
      <option value="">{isLoading ? t('جارٍ التحميل...') : t('— اختر حاوية الشحنة —')}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {t(option.label)}
        </option>
      ))}
    </select>
  )
}
