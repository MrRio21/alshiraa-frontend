import { useMemo, useState } from 'react'
import { Landmark, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { FINANCE_PERMISSIONS, todayIsoDate } from '../constants/finance.constants'
import { useOpeningBalances, useStoreOpeningBalance } from '../hooks/useOpeningBalances'
import { formatFinancePartyName, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type { OpeningBalanceRow } from '../types/openingBalance.type'
import { t } from '@/i18n/t'

function accountLabel(row: OpeningBalanceRow) {
  const name = formatFinancePartyName(row.account)
  const parent =
    row.account.parent_name_ar || row.account.parent_name_en || row.account.parent_code || ''
  return parent ? `${parent} — ${name}` : name
}

export function OpeningBalancesPage() {
  const query = useOpeningBalances()
  const store = useStoreOpeningBalance()
  const rows = query.data ?? []
  const unset = useMemo(() => rows.filter((row) => !row.has_opening), [rows])
  const [accountId, setAccountId] = useState<number | ''>('')
  const [amount, setAmount] = useState('')
  const [entryDate, setEntryDate] = useState(() => todayIsoDate())
  const [notes, setNotes] = useState('')

  if (query.isError) {
    return (
      <FinanceQueryError
        error={query.error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض الأرصدة الافتتاحية')}
        errorMessage={t('تعذر تحميل الأرصدة الافتتاحية')}
        onRetry={() => query.refetch()}
      />
    )
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (accountId === '' || !amount) return
    store.mutate(
      {
        account_id: Number(accountId),
        amount: Number(amount),
        entry_date: entryDate || undefined,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          setAccountId('')
          setAmount('')
          setNotes('')
        },
      }
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Landmark className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('الأرصدة الافتتاحية')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('رصيد افتتاحي لحسابات الصندوق والبنك — يُقيَّد مديناً على الحساب ودائناً على الأرباح المحتجزة')}
          </p>
        </div>
      </div>

      <Can permission={FINANCE_PERMISSIONS.openingBalancesStore}>
        <form onSubmit={onSubmit} className="card space-y-4 p-5">
          <h2 className="font-semibold text-slate-800">{t('تسجيل رصيد افتتاحي')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="ob-account">{t('حساب الصندوق / البنك')}</Label>
              <select
                id="ob-account"
                className="input mt-1 w-full"
                value={accountId === '' ? '' : String(accountId)}
                onChange={(e) =>
                  setAccountId(e.target.value ? Number(e.target.value) : '')
                }
                required
              >
                <option value="">{t('اختر الحساب')}</option>
                {unset.map((row) => (
                  <option key={row.account.id} value={row.account.id}>
                    {row.account.code} — {accountLabel(row)}
                  </option>
                ))}
              </select>
              {unset.length === 0 && !query.isLoading ? (
                <p className="mt-1 text-xs text-slate-500">
                  {t('كل حسابات الصندوق والبنك لديها رصيد افتتاحي بالفعل')}
                </p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="ob-amount">{t('المبلغ')}</Label>
              <input
                id="ob-amount"
                type="number"
                min="0.01"
                step="0.01"
                className="input mt-1 w-full"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                dir="ltr"
              />
            </div>
            <div>
              <Label htmlFor="ob-date">{t('تاريخ القيد')}</Label>
              <input
                id="ob-date"
                type="date"
                className="input mt-1 w-full"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ob-notes">{t('ملاحظات')}</Label>
              <input
                id="ob-notes"
                type="text"
                className="input mt-1 w-full"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
              />
            </div>
          </div>
          <button
            type="submit"
            className="btn-primary"
            disabled={store.isPending || accountId === '' || !amount}
          >
            {store.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              t('حفظ الرصيد الافتتاحي')
            )}
          </button>
        </form>
      </Can>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الحساب')}</th>
                <th className="table-cell">{t('النوع')}</th>
                <th className="table-cell">{t('الحالة')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('تاريخ القيد')}</th>
                <th className="table-cell">{t('رقم القيد')}</th>
              </tr>
            </thead>
            <tbody>
              {query.isLoading ? (
                <tr>
                  <td colSpan={6} className="table-cell py-10 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-navy-700" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-cell py-10 text-center text-slate-500">
                    {t('لا توجد حسابات صندوق أو بنك ترحيلية. أضفها من دليل الحسابات أولاً.')}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.account.id} className="table-row">
                    <td className="table-cell">
                      <span className="font-mono text-xs text-slate-500" dir="ltr">
                        {row.account.code}
                      </span>
                      <div>{formatFinancePartyName(row.account)}</div>
                    </td>
                    <td className="table-cell">
                      {row.account.parent_code === '1110'
                        ? t('صندوق')
                        : row.account.parent_code === '1120'
                          ? t('بنك')
                          : (row.account.parent_name_ar ?? '—')}
                    </td>
                    <td className="table-cell">
                      {row.has_opening ? (
                        <span className="text-emerald-700">{t('مُسجَّل')}</span>
                      ) : (
                        <span className="text-amber-700">{t('بدون رصيد افتتاحي')}</span>
                      )}
                    </td>
                    <td className="table-cell" dir="ltr">
                      {row.has_opening ? formatInvoiceMoney(row.amount) : '—'}
                    </td>
                    <td className="table-cell" dir="ltr">
                      {row.entry_date ?? '—'}
                    </td>
                    <td className="table-cell" dir="ltr">
                      {row.entry_number ?? '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
