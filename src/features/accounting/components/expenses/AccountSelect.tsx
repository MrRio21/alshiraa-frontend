import { t } from '@/i18n/t'
import { useAccountOptions } from '../../hooks/useAccounts'
import type { AccountKind } from '../../types/account.type'

interface AccountSelectProps {
  id: string
  kinds: AccountKind[]
  value: number | null
  onChange: (id: number | null) => void
  placeholder?: string
}

/** Active leaf accounts of the given kinds (from the chart). */
export function AccountSelect({ id, kinds, value, onChange, placeholder }: AccountSelectProps) {
  const { data: options = [], isLoading } = useAccountOptions(kinds)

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
