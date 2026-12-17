import { SelectField } from '@/components/ui/select-field'
import { useResourceOptions } from '@/lib/resourceOptions'
import { t } from '@/i18n/t'

/** Pick a client from a searchable list (search by name). */
export function ClientSearchSelect({ id, value, onChange, invalid }: { id?: string; value: number | null; onChange: (id: number | null) => void; invalid?: boolean }) {
  const { data: clients = [], isLoading } = useResourceOptions('clients', undefined, { skipGlobalErrorHandler: true })
  return (
    <SelectField
      id={id}
      options={clients.map((client) => ({ value: client.id, label: client.name }))}
      value={value}
      onChange={(next) => onChange(next === null ? null : Number(next))}
      placeholder={isLoading ? t('جارٍ التحميل...') : t('— اختر العميل —')}
      searchPlaceholder={t('ابحث باسم العميل...')}
      invalid={invalid}
    />
  )
}
