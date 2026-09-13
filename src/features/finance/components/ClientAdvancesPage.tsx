import { useEffect, useMemo, useState } from 'react'
import { Loader2, Wallet } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FINANCE_PERMISSIONS, todayIsoDate } from '../constants/finance.constants'
import { useClientAdvances, useCreateClientAdvance } from '../hooks/useClientAdvances'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import {
  formatFinancePartyName,
  formatInvoiceDate,
  formatInvoiceMoney,
} from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type { FinanceAccount } from '../types/financeAccount.type'
import { t } from '@/i18n/t'

export function ClientAdvancesPage() {
  const [page, setPage] = useState(1)
  const [clientId, setClientId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const { data, isLoading, isError, error, refetch } = useClientAdvances({
    page,
    per_page: 20,
    client_id: clientId ?? undefined,
  })
  const advances = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض الدفعات المقدمة')}
        errorMessage={t('حدث خطأ في تحميل الدفعات المقدمة')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Wallet className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('الدفعات المقدمة')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('عهدة العملاء — تُقيَّد على حساب صندوق أو بنك ترحيلي')}
            </p>
          </div>
        </div>
        <Can permission={FINANCE_PERMISSIONS.advancesStore}>
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            
            {t('تسجيل دفعة مقدمة')}
          </button>
        </Can>
      </div>

      <div className="card max-w-sm px-4 py-3">
        <label className="mb-1 block text-xs text-slate-500">{t('العميل')}</label>
        <ClientSelect
          value={clientId}
          onChange={(id) => {
            setClientId(id)
            setPage(1)
          }}
          emptyLabel={t('كل العملاء')}
        />
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الرقم')}</th>
                <th className="table-cell">{t('العميل')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('غير المطبق')}</th>
                <th className="table-cell">{t('الحساب')}</th>
                <th className="table-cell">{t('التاريخ')}</th>
                <th className="table-cell">{t('المرجع')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : advances.length === 0 ? (
                <EmptyState title={t('لا توجد دفعات مقدمة')} colSpan={7} />
              ) : (
                advances.map((advance) => (
                  <tr key={advance.id} className="table-row">
                    <td className="table-cell font-mono" dir="ltr">
                      {advance.advance_number}
                    </td>
                    <td className="table-cell">{formatFinancePartyName(advance.client)}</td>
                    <td className="table-cell">{formatInvoiceMoney(advance.amount)}</td>
                    <td className="table-cell">{formatInvoiceMoney(advance.unapplied_amount)}</td>
                    <td className="table-cell text-sm">
                      {advance.account
                        ? `${advance.account.code} — ${advance.account.name_ar || advance.account.code}`
                        : '—'}
                    </td>
                    <td className="table-cell">{formatInvoiceDate(advance.received_at)}</td>
                    <td className="table-cell">{advance.reference || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination meta={data?.meta} onPageChange={setPage} />
      <CreateAdvanceDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}

function CreateAdvanceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [clientId, setClientId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [receivedAt, setReceivedAt] = useState(() => todayIsoDate())
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = useCreateClientAdvance()
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(open)

  const selectedHeader = useMemo(
    () => headers.find((h) => h.id === headerId) ?? null,
    [headers, headerId]
  )
  const children: FinanceAccount[] = useMemo(() => {
    const list = selectedHeader?.children ?? []
    return list.filter((c) => !c.is_header && c.is_active !== false)
  }, [selectedHeader])

  useEffect(() => {
    if (!open) return
    setClientId(null)
    setAmount('')
    setHeaderId('')
    setAccountId('')
    setReceivedAt(todayIsoDate())
    setReference('')
    setNotes('')
  }, [open])

  useEffect(() => {
    if (accountId === '') return
    if (!children.some((c) => c.id === accountId)) {
      setAccountId('')
    }
  }, [children, accountId])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!clientId || accountId === '') return
    const numeric = Number(amount)
    if (!Number.isFinite(numeric) || numeric <= 0) return
    mutate(
      {
        client_id: clientId,
        amount: numeric,
        account_id: accountId,
        received_at: receivedAt || undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => onOpenChange(false),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('تسجيل دفعة مقدمة')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <Label>{t('العميل')}</Label>
            <ClientSelect
              value={clientId}
              onChange={setClientId}
              allowEmpty={false}
              className="input mt-1 w-full"
            />
          </div>
          <div>
            <Label htmlFor="advance-amount">{t('المبلغ')}</Label>
            <input
              id="advance-amount"
              type="number"
              min="0.01"
              step="0.01"
              className="input mt-1 w-full"
              dir="ltr"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="advance-header">{t('الحساب الرئيسي')}</Label>
            <select
              id="advance-header"
              className="input mt-1 w-full"
              value={headerId === '' ? '' : String(headerId)}
              disabled={accountsLoading}
              onChange={(e) => {
                const v = e.target.value
                setHeaderId(v ? Number(v) : '')
                setAccountId('')
              }}
            >
              <option value="">
                {accountsLoading ? t('جاري التحميل...') : t('اختر الصندوق أو البنك')}
              </option>
              {headers.map((header) => (
                <option key={header.id} value={header.id}>
                  {header.code} — {header.name_ar || header.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="advance-account">{t('الحساب الفرعي (ترحيل)')}</Label>
            <select
              id="advance-account"
              className="input mt-1 w-full"
              value={accountId === '' ? '' : String(accountId)}
              disabled={!selectedHeader || children.length === 0}
              onChange={(e) => {
                const v = e.target.value
                setAccountId(v ? Number(v) : '')
              }}
            >
              <option value="">
                {!selectedHeader
                  ? t('اختر الحساب الرئيسي أولاً')
                  : children.length === 0
                    ? t('لا توجد حسابات فرعية')
                    : t('اختر حساب الترحيل')}
              </option>
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.code} — {child.name_ar || child.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="advance-date">{t('تاريخ الاستلام')}</Label>
            <input
              id="advance-date"
              type="date"
              className="input mt-1 w-full"
              value={receivedAt}
              onChange={(e) => setReceivedAt(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="advance-ref">{t('المرجع')}</Label>
            <input
              id="advance-ref"
              className="input mt-1 w-full"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="advance-notes">{t('ملاحظات')}</Label>
            <textarea
              id="advance-notes"
              className="input mt-1 min-h-[72px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending || !clientId || !amount || accountId === ''}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('حفظ')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
