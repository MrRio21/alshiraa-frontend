import { useEffect, useMemo, useState } from 'react'
import { Loader2, Wallet } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { EmployeeUserSelect } from '@/features/transport/components/shared/EmployeeUserSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FINANCE_PERMISSIONS,
  todayIsoDate,
} from '../constants/finance.constants'
import {
  useCreateEmployeeAdvance,
  useEmployeeAdvances,
  useSettleEmployeeAdvance,
} from '../hooks/useEmployeeAdvances'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import { formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type { FinanceAccount } from '../types/financeAccount.type'
import type {
  EmployeeAdvance,
  EmployeeAdvanceSettlementType,
} from '../types/employeeAdvance.type'
import { t } from '@/i18n/t'

const SETTLEMENT_TYPE_LABELS: Record<EmployeeAdvanceSettlementType, string> = {
  return: 'رد للصندوق / البنك',
  general_expense: 'تحويل لمصروف عام',
}

function outstandingNumber(advance: EmployeeAdvance): number {
  const n = Number(advance.outstanding_amount)
  return Number.isFinite(n) ? n : 0
}

export function EmployeeAdvancesPage() {
  const [page, setPage] = useState(1)
  const [userId, setUserId] = useState<number | null>(null)
  const [openOnly, setOpenOnly] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [settleTarget, setSettleTarget] = useState<EmployeeAdvance | null>(null)

  const { data, isLoading, isError, error, refetch } = useEmployeeAdvances({
    page,
    per_page: 20,
    user_id: userId ?? undefined,
    open_only: openOnly ? 1 : undefined,
  })
  const advances = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض عهدة الموظفين')}
        errorMessage={t('حدث خطأ في تحميل عهدة الموظفين')}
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
            <h1 className="text-xl font-bold text-slate-800">{t('عهدة الموظفين')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('صرف عهدة من الصندوق أو البنك، ثم تسويتها برد نقدي أو تحويل لمصروف')}
            </p>
          </div>
        </div>
        <Can permission={FINANCE_PERMISSIONS.employeeAdvancesStore}>
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            
            {t('صرف عهدة')}
          </button>
        </Can>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="card max-w-sm px-4 py-3">
          <label className="mb-1 block text-xs text-slate-500">{t('الموظف')}</label>
          <EmployeeUserSelect
            value={userId}
            onChange={(id) => {
              setUserId(id)
              setPage(1)
            }}
            skipGlobalErrorHandler
          />
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={openOnly}
            onChange={(e) => {
              setOpenOnly(e.target.checked)
              setPage(1)
            }}
          />
          
          {t('المفتوحة فقط')}
        </label>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الرقم')}</th>
                <th className="table-cell">{t('الموظف')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('المتبقي')}</th>
                <th className="table-cell">{t('الحساب')}</th>
                <th className="table-cell">{t('التاريخ')}</th>
                <th className="table-cell">{t('المرجع')}</th>
                <th className="table-cell">{t('إجراء')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : advances.length === 0 ? (
                <EmptyState title={t('لا توجد عهد موظفين')} colSpan={8} />
              ) : (
                advances.map((advance) => {
                  const outstanding = outstandingNumber(advance)
                  return (
                    <tr key={advance.id} className="table-row">
                      <td className="table-cell font-mono" dir="ltr">
                        {advance.advance_number}
                      </td>
                      <td className="table-cell">{advance.user?.name ?? '—'}</td>
                      <td className="table-cell">{formatInvoiceMoney(advance.amount)}</td>
                      <td className="table-cell">{formatInvoiceMoney(advance.outstanding_amount)}</td>
                      <td className="table-cell text-sm">
                        {advance.account
                          ? `${advance.account.code} — ${advance.account.name_ar || advance.account.code}`
                          : '—'}
                      </td>
                      <td className="table-cell">{formatInvoiceDate(advance.issued_at)}</td>
                      <td className="table-cell">{advance.reference || '—'}</td>
                      <td className="table-cell">
                        <Can permission={FINANCE_PERMISSIONS.employeeAdvancesSettle}>
                          {outstanding > 0 ? (
                            <Button
                              type="button"
                              variant="outline"
                              className="btn-sm"
                              onClick={() => setSettleTarget(advance)}
                            >
                              
                              {t('تسوية')}
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-400">{t('مُسوّاة')}</span>
                          )}
                        </Can>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination meta={data?.meta} onPageChange={setPage} />
      <CreateEmployeeAdvanceDialog open={createOpen} onOpenChange={setCreateOpen} />
      <SettleEmployeeAdvanceDialog
        advance={settleTarget}
        open={settleTarget != null}
        onOpenChange={(open) => {
          if (!open) setSettleTarget(null)
        }}
      />
    </div>
  )
}

function CreateEmployeeAdvanceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [userId, setUserId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [issuedAt, setIssuedAt] = useState(() => todayIsoDate())
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = useCreateEmployeeAdvance()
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
    setUserId(null)
    setAmount('')
    setHeaderId('')
    setAccountId('')
    setIssuedAt(todayIsoDate())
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

  const canSubmit =
    !isPending &&
    userId != null &&
    userId > 0 &&
    Boolean(amount) &&
    typeof accountId === 'number' &&
    accountId > 0

  const confirm = () => {
    if (!userId || typeof accountId !== 'number') return
    const numeric = Number(amount)
    if (!Number.isFinite(numeric) || numeric <= 0) return
    mutate(
      {
        user_id: userId,
        amount: numeric,
        account_id: accountId,
        issued_at: issuedAt || undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('صرف عهدة موظف')}</DialogTitle>
          <DialogDescription>
            
            {t('يُخصم المبلغ من حساب الصندوق أو البنك ويُقيَّد كعهدة على الموظف.')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <Label>{t('الموظف')}</Label>
            <EmployeeUserSelect
              value={userId}
              onChange={setUserId}
              className="input mt-1 w-full"
              skipGlobalErrorHandler
            />
          </div>
          <div>
            <Label htmlFor="ea-amount">{t('المبلغ')}</Label>
            <input
              id="ea-amount"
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
            <Label htmlFor="ea-header">{t('الحساب الرئيسي')}</Label>
            <select
              id="ea-header"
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
            <Label htmlFor="ea-account">{t('الحساب الفرعي (ترحيل)')}</Label>
            <select
              id="ea-account"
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
            <Label htmlFor="ea-date">{t('تاريخ الصرف')}</Label>
            <input
              id="ea-date"
              type="date"
              className="input mt-1 w-full"
              value={issuedAt}
              onChange={(e) => setIssuedAt(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ea-ref">{t('المرجع')}</Label>
            <input
              id="ea-ref"
              className="input mt-1 w-full"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ea-notes">{t('ملاحظات')}</Label>
            <textarea
              id="ea-notes"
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
          <Button type="button" className="btn-primary" disabled={!canSubmit} onClick={confirm}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('صرف')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SettleEmployeeAdvanceDialog({
  advance,
  open,
  onOpenChange,
}: {
  advance: EmployeeAdvance | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [settlementType, setSettlementType] = useState<EmployeeAdvanceSettlementType>('return')
  const [amount, setAmount] = useState('')
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [settledAt, setSettledAt] = useState(() => todayIsoDate())
  const { mutate, isPending } = useSettleEmployeeAdvance()
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(
    open && settlementType === 'return'
  )

  const selectedHeader = useMemo(
    () => headers.find((h) => h.id === headerId) ?? null,
    [headers, headerId]
  )
  const children: FinanceAccount[] = useMemo(() => {
    const list = selectedHeader?.children ?? []
    return list.filter((c) => !c.is_header && c.is_active !== false)
  }, [selectedHeader])

  useEffect(() => {
    if (!open || !advance) return
    setSettlementType('return')
    setAmount(String(outstandingNumber(advance) || ''))
    setHeaderId('')
    setAccountId('')
    setCategory('')
    setDescription('')
    setSettledAt(todayIsoDate())
  }, [open, advance])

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

  const canSubmit =
    !isPending &&
    advance != null &&
    Boolean(amount) &&
    (settlementType === 'return'
      ? typeof accountId === 'number' && accountId > 0
      : Boolean(category.trim()) && Boolean(description.trim()))

  const confirm = () => {
    if (!advance) return
    const numeric = Number(amount)
    if (!Number.isFinite(numeric) || numeric <= 0) return

    if (settlementType === 'return') {
      if (typeof accountId !== 'number') return
      mutate(
        {
          id: advance.id,
          payload: {
            settlement_type: 'return',
            amount: numeric,
            account_id: accountId,
            description: description.trim() || undefined,
            settled_at: settledAt || undefined,
          },
        },
        { onSuccess: () => onOpenChange(false) }
      )
      return
    }

    const trimmedCategory = category.trim()
    const trimmedDescription = description.trim()
    if (!trimmedCategory || !trimmedDescription) return

    mutate(
      {
        id: advance.id,
        payload: {
          settlement_type: 'general_expense',
          amount: numeric,
          category: trimmedCategory,
          description: trimmedDescription,
          settled_at: settledAt || undefined,
        },
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('تسوية عهدة')}</DialogTitle>
          <DialogDescription>
            {advance
              ? `${advance.advance_number} — متبقي ${formatInvoiceMoney(advance.outstanding_amount)}`
              : null}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <Label htmlFor="ea-settle-type">{t('نوع التسوية')}</Label>
            <select
              id="ea-settle-type"
              className="input mt-1 w-full"
              value={settlementType}
              onChange={(e) => {
                setSettlementType(e.target.value as EmployeeAdvanceSettlementType)
                setHeaderId('')
                setAccountId('')
                setCategory('')
                setDescription('')
              }}
            >
              {(Object.keys(SETTLEMENT_TYPE_LABELS) as EmployeeAdvanceSettlementType[]).map(
                (type) => (
                  <option key={type} value={type}>
                    {t(SETTLEMENT_TYPE_LABELS[type])}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <Label htmlFor="ea-settle-amount">{t('المبلغ')}</Label>
            <input
              id="ea-settle-amount"
              type="number"
              min="0.01"
              step="0.01"
              className="input mt-1 w-full"
              dir="ltr"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          {settlementType === 'return' ? (
            <>
              <div>
                <Label htmlFor="ea-settle-header">{t('الحساب الرئيسي')}</Label>
                <select
                  id="ea-settle-header"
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
                <Label htmlFor="ea-settle-account">{t('الحساب الفرعي (ترحيل)')}</Label>
                <select
                  id="ea-settle-account"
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
                <Label htmlFor="ea-settle-desc">{t('الوصف')}</Label>
                <input
                  id="ea-settle-desc"
                  className="input mt-1 w-full"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('اختياري')}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <Label htmlFor="ea-settle-category">{t('التصنيف')}</Label>
                <input
                  id="ea-settle-category"
                  className="input mt-1 w-full"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  maxLength={100}
                  placeholder={t('مطلوب')}
                />
              </div>
              <div>
                <Label htmlFor="ea-settle-desc">{t('الوصف')}</Label>
                <input
                  id="ea-settle-desc"
                  className="input mt-1 w-full"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={255}
                  placeholder={t('مطلوب')}
                />
              </div>
              <p className="text-xs text-slate-500">
                
                {t('يُرحَّل تلقائيًا على حساب المصروفات العامة (5400)')}
              </p>
            </>
          )}
          <div>
            <Label htmlFor="ea-settle-date">{t('تاريخ التسوية')}</Label>
            <input
              id="ea-settle-date"
              type="date"
              className="input mt-1 w-full"
              value={settledAt}
              onChange={(e) => setSettledAt(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إلغاء')}
          </Button>
          <Button type="button" className="btn-primary" disabled={!canSubmit} onClick={confirm}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('تأكيد التسوية')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
