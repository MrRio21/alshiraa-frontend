
import { t } from '@/i18n/t'

export type ActiveStatusFilterValue = 'all' | 'active' | 'inactive'

interface ActiveStatusFilterProps {
  value: ActiveStatusFilterValue
  onChange: (value: ActiveStatusFilterValue) => void
  className?: string
}

/** List-page filter for V5 `?status=active|inactive|all`. */
export function ActiveStatusFilter({
  value,
  onChange,
  className = 'input w-full sm:w-40',
}: ActiveStatusFilterProps) {
  return (
    <select
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value as ActiveStatusFilterValue)}
    >
      <option value="all">{t('كل الحالات')}</option>
      <option value="active">{t('نشط')}</option>
      <option value="inactive">{t('غير نشط')}</option>
    </select>
  )
}
