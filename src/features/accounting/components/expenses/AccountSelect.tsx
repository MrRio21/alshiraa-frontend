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
    <select
      id={id}
      className="input w-full"
      value={value ?? ''}
      disabled={isLoading}
      onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
    >
      <option value="">{placeholder ?? t('— اختر الحساب —')}</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  )
}
