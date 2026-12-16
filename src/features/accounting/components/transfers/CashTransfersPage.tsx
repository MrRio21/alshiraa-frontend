import { useState } from 'react'
import { ArrowLeftRight, Loader2, Paperclip, Plus, Printer, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Pagination } from '@/components/shared/Pagination'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { cashTransfersService } from '../../api/cashTransfersService'
import { CASH_TRANSFERS_CANCEL, CASH_TRANSFERS_STORE } from '../../constants/permissions'
import { useAddCashTransfer, useCancelCashTransfer, useCashTransfers, useTransferAccounts } from '../../hooks/useCashTransfers'
import type { CashTransfer, CashTransferListParams, TransferAccountOption, TransferAccountRef } from '../../types/cashTransfer.type'
import { today } from '../expenses/expenseFormUtils'
import { printCashTransfer } from '../vouchers/printPdf'

const KIND_LABELS: Record<TransferAccountOption['kind'], string> = {
  cash_box: 'خزينة',
  bank: 'بنك',
  wallet: 'محفظة',
}

const money = (value: string | number) => <span dir="ltr" className="font-mono">{formatMoney(String(value))}</span>

function accountName(account: TransferAccountRef | null): string {
  return account ? `${account.name_ar}` : '—'
}

/**
 * التحويلات: money moved between treasuries, banks and wallets. A transfer is
 * never edited; it is cancelled with a reason. An optional bank fee is an
 * expense paid from the source account.
 */
export function CashTransfersPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canAdd = hasPermission(CASH_TRANSFERS_STORE)
  const canCancel = hasPermission(CASH_TRANSFERS_CANCEL)
  const [filters, setFilters] = useState<CashTransferListParams>({ page: 1 })
  const { data, isLoading } = useCashTransfers(filters)
  const { data: accounts = [] } = useTransferAccounts(canAdd)
  const [adding, setAdding] = useState(false)
  const [cancelling, setCancelling] = useState<CashTransfer | null>(null)
  const set = (patch: Partial<CashTransferListParams>) => setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <ArrowLeftRight className="h-5 w-5 text-slate-500" />
            {t('التحويل بين الخزائن والبنوك')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('نقل أموال من خزينة أو بنك أو محفظة إلى حساب آخر. لا يُعدَّل التحويل، ويُلغى مع ذكر السبب. لا يجوز أن يصبح رصيد الخزينة أو المحفظة سالباً.')}
          </p>
        </div>
        {canAdd ? (
          <Button onClick={() => setAdding(true)}>
            <Plus className="ms-1 h-4 w-4" />
            {t('تحويل جديد')}
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-4" data-testid="transfer-filters">
        <div className="space-y-1">
          <Label htmlFor="tr-filter-from">{t('من تاريخ')}</Label>
          <input id="tr-filter-from" type="date" className="input w-full" value={filters.from ?? ''} onChange={(event) => set({ from: event.target.value || undefined })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tr-filter-to">{t('إلى تاريخ')}</Label>
          <input id="tr-filter-to" type="date" className="input w-full" value={filters.to ?? ''} onChange={(event) => set({ to: event.target.value || undefined })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tr-filter-account">{t('الحساب')}</Label>
          <select
            id="tr-filter-account"
            className="input w-full"
            value={filters.account_id ?? ''}
            onChange={(event) => set({ account_id: event.target.value ? Number(event.target.value) : undefined })}
          >
            <option value="">{t('كل الحسابات')}</option>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="tr-filter-status">{t('الحالة')}</Label>
          <select
            id="tr-filter-status"
            className="input w-full"
            value={filters.status ?? ''}
            onChange={(event) => set({ status: (event.target.value || undefined) as CashTransferListParams['status'] })}
          >
            <option value="">{t('الكل')}</option>
            <option value="active">{t('سارية')}</option>
            <option value="cancelled">{t('ملغاة')}</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 text-start">{t('الرقم')}</th>
                <th className="p-2 text-start">{t('التاريخ')}</th>
                <th className="p-2 text-start">{t('من')}</th>
                <th className="p-2 text-start">{t('إلى')}</th>
                <th className="p-2 text-start">{t('المبلغ')}</th>
                <th className="p-2 text-start">{t('العمولة')}</th>
                <th className="p-2 text-start">{t('رقم مرجعي')}</th>
                <th className="p-2 text-start">{t('الحالة')}</th>
                <th className="w-28 p-2" />
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).length === 0 ? (
                <tr><td colSpan={9} className="p-4 text-center text-slate-400">{t('لا توجد تحويلات')}</td></tr>
              ) : data?.data.map((transfer) => (
                <tr key={transfer.id} className="border-t border-slate-100">
                  <td className="p-2 font-mono">{transfer.number}</td>
                  <td className="p-2" dir="ltr">{transfer.transfer_date}</td>
                  <td className="p-2">{accountName(transfer.from_account)}</td>
                  <td className="p-2">{accountName(transfer.to_account)}</td>
                  <td className="p-2 font-semibold">{money(transfer.amount)}</td>
                  <td className="p-2">{Number(transfer.fee) ? money(transfer.fee) : '—'}</td>
                  <td className="p-2 font-mono">{transfer.reference ?? '—'}</td>
                  <td className="p-2">
                    {transfer.status === 'cancelled' ? (
                      <span className="text-xs text-slate-500" title={transfer.cancel_reason ?? undefined}>{t('ملغى')}</span>
                    ) : (
                      <span className="text-xs text-emerald-700">{t('ساري')}</span>
                    )}
                  </td>
                  <td className="p-2">
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="sm" aria-label={`${t('طباعة')} ${transfer.number}`} onClick={() => void printCashTransfer(transfer.id)}>
                        <Printer className="h-4 w-4" />
                      </Button>
                      {transfer.has_attachment ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`${t('المرفق')} ${transfer.number}`}
                          onClick={() => void downloadAuthorizedFile(cashTransfersService.attachmentPath(transfer.id)).then(openBlobInNewTab)}
                        >
                          <Paperclip className="h-4 w-4" />
                        </Button>
                      ) : null}
                      {canCancel && transfer.status === 'active' ? (
                        <Button type="button" variant="ghost" size="sm" aria-label={`${t('إلغاء')} ${transfer.number}`} onClick={() => setCancelling(transfer)}>
                          <XCircle className="h-4 w-4 text-red-500" />
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={data?.meta} onPageChange={(page) => set({ page })} />

      {adding ? <TransferDialog accounts={accounts} onClose={() => setAdding(false)} /> : null}
      {cancelling ? <CancelDialog transfer={cancelling} onClose={() => setCancelling(null)} /> : null}
    </TransportListPageLayout>
  )
}

function AccountPicker({ id, label, accounts, value, onChange, exclude }: {
  id: string
  label: string
  accounts: TransferAccountOption[]
  value: number | null
  onChange: (id: number | null) => void
  exclude?: number | null
}) {
  const selected = accounts.find((account) => account.id === value)
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className="input w-full" value={value ?? ''} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}>
        <option value="">{t('— اختر —')}</option>
        {accounts.filter((account) => account.id !== exclude).map((account) => (
          <option key={account.id} value={account.id}>{account.name} ({t(KIND_LABELS[account.kind])})</option>
        ))}
      </select>
      {selected ? (
        <p className={cn('text-xs', Number(selected.balance) < 0 ? 'text-red-600' : 'text-slate-500')} data-testid={`${id}-balance`}>
          {t('الرصيد الحالي')}: {money(selected.balance)}
        </p>
      ) : null}
    </div>
  )
}

function TransferDialog({ accounts, onClose }: { accounts: TransferAccountOption[]; onClose: () => void }) {
  const add = useAddCashTransfer()
  const [date, setDate] = useState(today())
  const [fromId, setFromId] = useState<number | null>(null)
  const [toId, setToId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [fee, setFee] = useState('')
  const [reference, setReference] = useState('')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const from = accounts.find((account) => account.id === fromId)
  const total = (Number(amount) || 0) + (Number(fee) || 0)
  const short = from !== undefined && from.kind !== 'bank' && total > Number(from.balance)

  const submit = () => {
    if (fromId === null || toId === null || !amount) return
    add.mutate(
      { transfer_date: date, from_account_id: fromId, to_account_id: toId, amount, fee: fee || undefined, reference: reference || undefined, description: description || undefined, attachment },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('تحويل جديد')}</DialogTitle>
          <DialogDescription>{t('القيد: مدين الحساب المحوَّل له، ودائن الحساب المحوَّل منه بالمبلغ والعمولة.')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AccountPicker id="tr-from" label={t('من حساب')} accounts={accounts} value={fromId} onChange={setFromId} exclude={toId} />
          <AccountPicker id="tr-to" label={t('إلى حساب')} accounts={accounts} value={toId} onChange={setToId} exclude={fromId} />
          <div className="space-y-1">
            <Label htmlFor="tr-amount">{t('المبلغ')}</Label>
            <NumberInput id="tr-amount" value={amount} onValueChange={setAmount} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tr-fee">{t('عمولة بنكية (اختياري)')}</Label>
            <NumberInput id="tr-fee" value={fee} onValueChange={setFee} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tr-date">{t('التاريخ')}</Label>
            <input id="tr-date" type="date" className="input w-full" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tr-reference">{t('رقم مرجعي (اختياري)')}</Label>
            <input id="tr-reference" className="input w-full" dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="tr-description">{t('البيان (اختياري)')}</Label>
            <input id="tr-description" className="input w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="tr-attachment">{t('مرفق (اختياري)')}</Label>
            <input id="tr-attachment" type="file" className="text-sm" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
          </div>
        </div>
        {total > 0 ? (
          <p className="text-sm text-slate-600">
            {t('سيُخصم من الحساب المحوَّل منه')}: {money(total)}
          </p>
        ) : null}
        {short ? <p className="text-sm text-red-600">{t('رصيد الحساب المحوَّل منه غير كافٍ.')}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button type="button" onClick={submit} disabled={fromId === null || toId === null || !Number(amount) || short || add.isPending}>
            {add.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
            {t('تسجيل التحويل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ transfer, onClose }: { transfer: CashTransfer; onClose: () => void }) {
  const cancel = useCancelCashTransfer()
  const [reason, setReason] = useState('')
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء التحويل')} <span dir="ltr" className="font-mono">{transfer.number}</span></DialogTitle>
          <DialogDescription>{t('سيُلغى القيد وتعود الأموال إلى الحساب المحوَّل منه.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="tr-cancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="tr-cancel-reason" className="input min-h-20 w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!reason.trim() || cancel.isPending}
            onClick={() => cancel.mutate({ id: transfer.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
