import { useEffect } from 'react'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { TransportFilterField } from '@/features/transport/components/shared/TransportListFilters'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useYardAccountingOptions, type YardListFilter } from '../../hooks/useYardAccounting'
import { PAYMENT_SOURCE_KINDS, servesYard } from '../../types/account.type'
import type { YardRef } from '../../types/yardInvoice.type'
import { AccountSelect } from '../expenses/AccountSelect'

/** The list's yard filter; nothing to choose with a single yard. */
export function YardFilterField({ filter, onChange }: { filter: YardListFilter; onChange: () => void }) {
  const { yards, yardId, choose } = filter
  if (yards.length < 2) return null

  return (
    <TransportFilterField label={t('الساحة')}>
      <SelectField
        size="sm"
        aria-label={t('الساحة')}
        className="lg:w-44"
        placeholder={t('كل الساحات')}
        options={yards.map((yard) => ({ value: yard.id, label: localizedName(yard) }))}
        value={yardId ?? null}
        allowEmpty
        onChange={(next) => {
          choose(next ?? undefined)
          onChange()
        }}
      />
    </TransportFilterField>
  )
}

/** The yard a new document belongs to; fixed (its name) on edit. */
export function YardField({ id, value, onChange, fixed, error }: { id: string; value: number | null; onChange: (yardId: number | null) => void; fixed?: YardRef | null; error?: string }) {
  const { data, isLoading } = useYardAccountingOptions(!fixed)

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{t('الساحة')} <span className="text-red-500">*</span></Label>
      {fixed ? (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{localizedName(fixed)}</p>
      ) : (
        <SelectField
          id={id}
          options={(data?.yards ?? []).map((yard) => ({ value: yard.id, label: localizedName(yard) }))}
          value={value}
          loading={isLoading}
          invalid={Boolean(error)}
          placeholder={t('اختر الساحة')}
          onChange={onChange}
        />
      )}
      {error ? <p className="text-sm text-red-500">{error}</p> : null}
    </div>
  )
}

/** An account the yard may use: where the money is (`cash`), or what it is spent on (`expense`). */
export function YardAccountSelect({ id, of, yardId, value, onChange, placeholder }: { id: string; of: 'cash' | 'expense'; yardId?: number | null; value: number | null; onChange: (id: number | null) => void; placeholder?: string }) {
  const { data, isLoading } = useYardAccountingOptions()
  const all = (of === 'cash' ? data?.cash_accounts : data?.expense_accounts) ?? []
  const accounts = all.filter((account) => servesYard(account, yardId))
  const isAnotherYards = all.some((account) => account.id === value) && !accounts.some((account) => account.id === value)
  // The yard changed after the account was chosen.
  useEffect(() => {
    if (isAnotherYards) onChange(null)
  }, [isAnotherYards, onChange])

  return (
    <>
      <SelectField
        id={id}
        options={accounts.map((account) => ({ value: account.id, label: account.name }))}
        value={value}
        loading={isLoading}
        onChange={onChange}
        placeholder={placeholder ?? t('— اختر الحساب —')}
        searchPlaceholder={t('ابحث برقم الحساب أو اسمه...')}
      />
      {of === 'cash' && data && accounts.length === 0 ? (
        <p className="text-xs text-amber-700">{t('لا توجد خزنة أو بنك لهذه الساحة. يُرجى إضافتها من دليل حسابات الساحات.')}</p>
      ) : null}
    </>
  )
}

/** The treasury / bank the money goes into or comes from, on either side. */
export function CashAccountField({ side, yardId, ...props }: { side: InvoiceSide; yardId?: number | null; id: string; value: number | null; onChange: (id: number | null) => void }) {
  return side === 'yards' ? <YardAccountSelect of="cash" yardId={yardId} {...props} /> : <AccountSelect kinds={PAYMENT_SOURCE_KINDS} {...props} />
}

/** Under a party's name in the yards' lists. */
export function YardName({ yard }: { yard?: YardRef | null }) {
  return yard ? <span className="block text-xs text-slate-500">{localizedName(yard)}</span> : null
}
