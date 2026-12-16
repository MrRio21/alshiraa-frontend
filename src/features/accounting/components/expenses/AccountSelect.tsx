import { SelectField } from '@/components/ui/select-field'
import { t } from '@/i18n/t'
import { useAccountOptions } from '../../hooks/useAccounts'
import type { AccountKind, AccountType } from '../../types/account.type'

interface AccountSelectProps {
  id: string
  kinds: AccountKind[]
  /** Only these account types, when set. */
  types?: AccountType[]
  value: number | null
  onChange: (id: number | null) => void
  placeholder?: string
}

/** Active leaf accounts of the given kinds (from the chart). */
export function AccountSelect({ id, kinds, types, value, onChange, placeholder }: AccountSelectProps) {
  const { data: options = [], isLoading } = useAccountOptions(kinds, true, types)

  return (
    <SelectField
      id={id}
      options={options.map((option) => ({ value: option.id, label: option.name }))}
      value={value}
      loading={isLoading}
      onChange={onChange}
      placeholder={placeholder ?? t('— اختر الحساب —')}
      searchPlaceholder={t('ابحث برقم الحساب أو اسمه...')}
    />
  )
}
