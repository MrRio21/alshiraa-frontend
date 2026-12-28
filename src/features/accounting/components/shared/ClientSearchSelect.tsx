import { SelectField } from '@/components/ui/select-field'
import { useResourceOptions } from '@/lib/resourceOptions'
import { t } from '@/i18n/t'
import type { ClientActivity } from '@/features/clients/types/clientActivity'

/** Pick a client from a searchable list (search by name); `activity` keeps one side's clients. */
export function ClientSearchSelect({ id, value, onChange, invalid, activity }: { activity?: ClientActivity; id?: string; value: number | null; onChange: (id: number | null) => void; invalid?: boolean }) {
  const { data: clients = [], isLoading } = useResourceOptions('clients', activity ? { activity } : undefined, { skipGlobalErrorHandler: true })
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
