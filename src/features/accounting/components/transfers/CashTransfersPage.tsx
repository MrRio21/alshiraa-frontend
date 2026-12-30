import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { ArrowLeftRight, Loader2, Paperclip, Plus, Printer, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { localizedName } from '@/i18n/locale'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportFilterField } from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { cashTransfersService, yardTransfersService } from '../../api/cashTransfersService'
import { TRANSFER_SIDES, type TransferScope } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useAddCashTransfer, useCancelCashTransfer, useCashTransfers, useTransferAccounts } from '../../hooks/useCashTransfers'
import { useSideYardFilter, useYardChoice } from '../../hooks/useYardAccounting'
import type { CashTransfer, CashTransferListParams, TransferAccountOption, TransferAccountRef } from '../../types/cashTransfer.type'
import { today } from '../expenses/expenseFormUtils'
import { printCashTransfer } from '../vouchers/printPdf'
import { YardFilterField, YardField, YardName } from '../yard-accounts/YardFields'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { cashKindLabel } from '../shared/cashKindLabels'
import { formatAmount } from '../shared/formatAmount'
import { servesYard } from '../../types/account.type'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const COLS = 8

const money = (value: string | number) => <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value)}</span>

function accountName(account: TransferAccountRef | null): string {
  return account ? localizedName(account) : '—'
}

/**
 * التحويلات: money moved between treasuries, banks and wallets. A transfer is
 * never edited; it is cancelled with a reason. An optional bank fee is an
 * expense paid from the source account. The yards move money between their
 * own accounts on their own page; a transfer between transport and a yard is
 * in both lists, for the few who may record it.
 */
export function CashTransfersPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const yards = side === 'yards'
  const attachments = yards ? yardTransfersService : cashTransfersService
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canAdd = hasPermission(TRANSFER_SIDES[side].store)
  const canAddBetween = hasPermission(TRANSFER_SIDES.between.store)
  const mayCancel = (transfer: CashTransfer) => transfer.status === 'active' && hasPermission(TRANSFER_SIDES[transfer.between_sides ? 'between' : side].cancel)
  const [filters, setFilters] = useState<CashTransferListParams>({ page: 1 })
  const yard = useSideYardFilter(side)
  const { data, isLoading: listLoading } = useCashTransfers({ ...filters, yard_id: yard.yardId }, side, yard.ready)
  const isLoading = listLoading || !yard.ready
  const { data: accounts = [] } = useTransferAccounts(canAdd, side)
  const { data: bothSides = [] } = useTransferAccounts(canAddBetween, 'between')
  const [adding, setAdding] = useState<TransferScope | null>(null)
  const [cancelling, setCancelling] = useState<CashTransfer | null>(null)
  const transfers = data?.data ?? []
  const set = (patch: Partial<CashTransferListParams>) => setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <ArrowLeftRight className="h-5 w-5 text-slate-500" />
            {yards ? t('تحويلات الساحات') : t('التحويل بين الخزائن والبنوك')}
          </h1>
          <p className="text-sm text-slate-500">
            {yards
              ? t('نقل أموال بين خزن الساحات وبنوكها. لا يُعدَّل التحويل، ويُلغى مع ذكر السبب.')
              : t('نقل أموال من خزينة أو بنك أو محفظة إلى حساب آخر. لا يُعدَّل التحويل، ويُلغى مع ذكر السبب. لا يجوز أن يصبح رصيد الخزينة أو المحفظة سالباً.')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAddBetween ? (
            <Button variant="outline" onClick={() => setAdding('between')}>
              <ArrowLeftRight className="ms-1 h-4 w-4" />
              {t('تحويل بين النقل والساحات')}
            </Button>
          ) : null}
          {canAdd ? (
            <Button onClick={() => setAdding(side)}>
              <Plus className="ms-1 h-4 w-4" />
              {t('تحويل جديد')}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-2.5 lg:items-center" data-testid="transfer-filters">
        {yards ? <YardFilterField filter={yard} onChange={() => set({})} /> : null}
        <TransportFilterField label={t('من')} inlineLabel>
          <FieldInput id="tr-filter-from" size="sm" type="date" aria-label={t('من تاريخ')} className="lg:w-[150px]" value={filters.from ?? ''} onChange={(event) => set({ from: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('إلى')} inlineLabel>
          <FieldInput id="tr-filter-to" size="sm" type="date" aria-label={t('إلى تاريخ')} className="lg:w-[150px]" value={filters.to ?? ''} onChange={(event) => set({ to: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('الحساب')} inlineLabel>
          <SelectField
            id="tr-filter-account"
            size="sm"
            aria-label={t('الحساب')}
            className="w-48"
            placeholder={t('كل الحسابات')}
            options={accounts.map((account) => ({ value: account.id, label: account.name, hint: account.code }))}
            value={filters.account_id ?? null}
            onChange={(next) => set({ account_id: next ?? undefined })}
          />
        </TransportFilterField>
        <TransportFilterField label={t('الحالة')} inlineLabel>
          <SelectField
            id="tr-filter-status"
            size="sm"
            aria-label={t('الحالة')}
            className="w-32"
            placeholder={t('الكل')}
            options={[
              { value: 'active', label: t('سارية') },
              { value: 'cancelled', label: t('ملغاة') },
            ]}
            value={filters.status ?? ''}
            onChange={(next) => set({ status: (next ?? undefined) as CashTransferListParams['status'] })}
          />
        </TransportFilterField>
      </div>

      <RegisterTable
        tableClassName={hideCols({ 5: 'lg', 6: 'xl' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'from', label: t('من') },
          { key: 'to', label: t('إلى') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'fee', label: t('العمولة') },
          { key: 'reference', label: t('رقم مرجعي') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && transfers.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={(page) => set({ page })} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : transfers.length === 0 ? (
          <EmptyState title={t('لا توجد تحويلات')} icon={ArrowLeftRight} colSpan={COLS} />
        ) : (
          transfers.map((transfer) => {
            const cancelled = transfer.status === 'cancelled'
            return (
              <RegisterRow key={transfer.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>{transfer.number}</span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{formatDate(transfer.transfer_date)}</span>
                  <YardName yard={transfer.yard} />
                  {transfer.between_sides ? <span className="mt-0.5 block text-[11px] font-medium text-teal-700">{t('بين النقل والساحات')}</span> : null}
                </RegisterCell>
                <RegisterCell>{accountName(transfer.from_account)}</RegisterCell>
                <RegisterCell>
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                    {accountName(transfer.to_account)}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <AmountText value={transfer.amount} muted={cancelled} />
                </RegisterCell>
                <RegisterCell>{Number(transfer.fee) ? <AmountText value={transfer.fee} size="sm" muted={cancelled} /> : '—'}</RegisterCell>
                <RegisterCell>
                  <span className="font-mono text-xs text-slate-600" dir="ltr">{transfer.reference ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <span title={cancelled ? transfer.cancel_reason ?? undefined : undefined}>
                    <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('ساري')} />
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <button type="button" className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')} aria-label={`${t('طباعة')} ${transfer.number}`} onClick={() => void printCashTransfer(transfer.id, side)}>
                      <Printer className="h-4 w-4" />
                    </button>
                    {transfer.has_attachment ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')}
                        aria-label={`${t('المرفق')} ${transfer.number}`}
                        onClick={() => void downloadAuthorizedFile(attachments.attachmentPath(transfer.id)).then(openBlobInNewTab)}
                      >
                        <Paperclip className="h-4 w-4" />
                      </button>
                    ) : null}
                    {mayCancel(transfer) ? (
                      <button type="button" className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')} aria-label={`${t('إلغاء')} ${transfer.number}`} onClick={() => setCancelling(transfer)}>
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>

      {adding ? <TransferDialog side={adding} accounts={adding === 'between' ? bothSides : accounts} onClose={() => setAdding(null)} /> : null}
      {cancelling ? <CancelDialog side={cancelling.between_sides ? 'between' : side} transfer={cancelling} onClose={() => setCancelling(null)} /> : null}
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
      <SelectField
        id={id}
        allowEmpty
        placeholder={t('— اختر —')}
        options={accounts.filter((account) => account.id !== exclude).map((account) => ({ value: account.id, label: `${account.name} (${account.side ? `${account.side === 'yards' ? t('الساحات') : t('النقل')} — ` : ''}${cashKindLabel(account.kind)})`, hint: account.code }))}
        value={value}
        onChange={onChange}
      />
      {selected ? (
        <p className={cn('text-xs', Number(selected.balance) < 0 ? 'text-red-600' : 'text-slate-500')} data-testid={`${id}-balance`}>
          {t('الرصيد الحالي')}: {money(selected.balance)}
        </p>
      ) : null}
    </div>
  )
}

function TransferDialog({ side, accounts: all, onClose }: { side: TransferScope; accounts: TransferAccountOption[]; onClose: () => void }) {
  const add = useAddCashTransfer(side)
  const between = side === 'between'
  const yards = side !== 'transport'
  const [yardId, setYardId] = useYardChoice(yards)
  const [date, setDate] = useState(today())
  const [fromId, setFromId] = useState<number | null>(null)
  const [toId, setToId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [fee, setFee] = useState('')
  const [reference, setReference] = useState('')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const accounts = yards ? all.filter((account) => servesYard(account, yardId)) : all
  const from = accounts.find((account) => account.id === fromId)
  // between the sides: the money goes to an account of the other one
  const destinations = between && from ? accounts.filter((account) => account.side !== from.side) : accounts
  const chooseYard = (id: number | null) => {
    setYardId(id)
    const keep = (chosen: number | null) => (all.some((account) => account.id === chosen && servesYard(account, id)) ? chosen : null)
    setFromId(keep)
    setToId(keep)
  }
  const chooseFrom = (id: number | null) => {
    setFromId(id)
    const next = accounts.find((account) => account.id === id)
    if (between && next && next.side === accounts.find((account) => account.id === toId)?.side) setToId(null)
  }
  const total = (Number(amount) || 0) + (Number(fee) || 0)
  const short = from !== undefined && from.kind !== 'bank' && total > Number(from.balance)

  const submit = () => {
    if (fromId === null || toId === null || !amount || (yards && yardId === null)) return
    add.mutate(
      { yard_id: yardId ?? undefined, transfer_date: date, from_account_id: fromId, to_account_id: toId, amount, fee: fee || undefined, reference: reference || undefined, description: description || undefined, attachment },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{between ? t('تحويل بين النقل والساحات') : t('تحويل جديد')}</DialogTitle>
          <DialogDescription>
            {between
              ? t('يُسجَّل المبلغ مستحقًا على الجهة المستلمة للجهة المحوِّلة في حساب «جاري النقل والساحات».')
              : t('القيد: مدين الحساب المحوَّل له، ودائن الحساب المحوَّل منه بالمبلغ والعمولة.')}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {yards ? <div className="md:col-span-2"><YardField id="tr-yard" value={yardId} onChange={chooseYard} /></div> : null}
          <AccountPicker id="tr-from" label={t('من حساب')} accounts={accounts} value={fromId} onChange={chooseFrom} exclude={between ? null : toId} />
          <AccountPicker id="tr-to" label={t('إلى حساب')} accounts={destinations} value={toId} onChange={setToId} exclude={fromId} />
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
            <FieldInput id="tr-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tr-reference">{t('رقم مرجعي (اختياري)')}</Label>
            <FieldInput id="tr-reference" dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="tr-description">{t('البيان (اختياري)')}</Label>
            <FieldInput id="tr-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="tr-attachment">{t('مرفق (اختياري)')}</Label>
            <FieldInput id="tr-attachment" type="file" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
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
          <Button type="button" onClick={submit} disabled={fromId === null || toId === null || (yards && yardId === null) || !Number(amount) || short || add.isPending}>
            {add.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
            {t('تسجيل التحويل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ side, transfer, onClose }: { side: TransferScope; transfer: CashTransfer; onClose: () => void }) {
  const cancel = useCancelCashTransfer(side)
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
