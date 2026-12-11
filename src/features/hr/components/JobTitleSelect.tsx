import { useJobTitles } from '../hooks/useHr'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { t } from '@/i18n/t'

interface JobTitleSelectProps {
  value: number | null | undefined
  onChange: (id: number | null) => void
  className?: string
  excludeDriver?: boolean
}

/** Active job titles (الصفات الوظيفية). */
export function JobTitleSelect({ value, onChange, className = 'input w-full', excludeDriver = false }: JobTitleSelectProps) {
  const { data, isLoading } = useJobTitles({ per_page: 200, is_active: 1 })
  const titles = getPaginatedItems(data).filter((title) => !excludeDriver || title.code !== 'DRIVER')

  return (
    <select
      className={className}
      disabled={isLoading}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
    >
      <option value="">{isLoading ? t('جارٍ التحميل...') : t('— اختر الصفة الوظيفية —')}</option>
      {titles.map((title) => (
        <option key={title.id} value={title.id}>
          {title.name}
        </option>
      ))}
    </select>
  )
}
