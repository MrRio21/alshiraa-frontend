import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Coins, FileText, Handshake, Paperclip, Plus, Printer, Receipt, TrendingUp, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { cn } from '@/lib/utils'
import { localizedName } from '@/i18n/locale'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportFilterField } from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { generalReceiptsService } from '../../api/generalReceiptsService'
import { GENERAL_RECEIPTS_CANCEL } from '../../constants/permissions'
import { useCancelGeneralReceipt, useGeneralReceipts } from '../../hooks/useGeneralReceipts'
import type { GeneralReceipt, GeneralReceiptListParams, GeneralReceiptType } from '../../types/generalReceipt.type'
import { printGeneralReceipt } from '../vouchers/printPdf'
import { GeneralReceiptForm } from './GeneralReceiptForm'
import { GENERAL_RECEIPT_TYPE_LABELS, useAllowedGeneralReceiptTypes } from './generalReceiptTypes'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { SummaryCards, type SummaryCardItem } from '../shared/SummaryCards'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const CARD_AMOUNT = 'text-base sm:text-lg'
const COLS = 9

/**
 * سندات القبض العامة: money in that is not a client invoice collection —
 * other income (optionally with VAT) and partners' deposits. Never edited;
 * cancelled with a reason. ?new=other_income|partner_deposit opens the form.
 */
export function GeneralReceiptsPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const allowed = useAllowedGeneralReceiptTypes()
  const canCancel = hasPermission(GENERAL_RECEIPTS_CANCEL)
  const [searchParams, setSearchParams] = useSearchParams()
  const preset = searchParams.get('new') as GeneralReceiptType | null
  const [filters, setFilters] = useState<GeneralReceiptListParams>({ page: 1 })
  const { data, isLoading } = useGeneralReceipts(filters)
  const [adding, setAdding] = useState<GeneralReceiptType | null>(preset && allowed.includes(preset) ? preset : null)
  const [cancelling, setCancelling] = useState<GeneralReceipt | null>(null)
  const set = (patch: Partial<GeneralReceiptListParams>) => setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))
  const receipts = data?.data ?? []
  const summary = data?.summary ?? null
  const summaryCards: SummaryCardItem[] = summary
    ? [
        { key: 'other_income', label: t('الإيرادات الأخرى'), value: <AmountText value={summary.other_income} className={CARD_AMOUNT} />, hint: t('شاملة الضريبة'), icon: TrendingUp, tone: 'bg-sky-50 text-sky-600' },
        { key: 'partner_deposit', label: t('إيداعات الشركاء'), value: <AmountText value={summary.partner_deposit} className={CARD_AMOUNT} />, icon: Handshake, tone: 'bg-emerald-50 text-emerald-600' },
        { key: 'tax', label: t('الضريبة المحصلة'), value: <AmountText value={summary.tax_amount} className={CARD_AMOUNT} />, icon: Receipt, tone: 'bg-amber-50 text-amber-600' },
        { key: 'count', label: t('عدد السندات السارية'), value: summary.active_count.toLocaleString('en-US'), icon: FileText, tone: 'bg-slate-100 text-slate-600' },
      ]
    : []
  const closeForm = () => {
    setAdding(null)
    if (preset) setSearchParams({}, { replace: true })
  }

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <Coins className="h-5 w-5 text-slate-500" />
            {t('سندات القبض العامة')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('مبالغ واردة ليست تحصيلاً لفواتير العملاء: إيراد آخر (مثل فوائد البنك أو بيع الخردة) أو إيداع شريك. لا يُعدَّل السند، ويُلغى مع ذكر السبب.')}
          </p>
        </div>
        <div className="flex gap-2">
          {allowed.map((type) => (
            <Button key={type} onClick={() => setAdding(type)}>
              <Plus className="ms-1 h-4 w-4" />
              {t(GENERAL_RECEIPT_TYPE_LABELS[type])}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-2.5 lg:items-center" data-testid="general-receipt-filters">
        <TransportFilterField label={t('من')} inlineLabel>
          <FieldInput id="gr-filter-from" size="sm" type="date" aria-label={t('من تاريخ')} className="lg:w-[150px]" value={filters.from ?? ''} onChange={(event) => set({ from: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('إلى')} inlineLabel>
          <FieldInput id="gr-filter-to" size="sm" type="date" aria-label={t('إلى تاريخ')} className="lg:w-[150px]" value={filters.to ?? ''} onChange={(event) => set({ to: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('النوع')} inlineLabel>
          <SelectField
            id="gr-filter-type"
            size="sm"
            aria-label={t('النوع')}
            className="w-40"
            placeholder={t('الكل')}
            options={[
              { value: 'other_income', label: t('إيراد آخر') },
              { value: 'partner_deposit', label: t('إيداع شريك') },
            ]}
            value={filters.type ?? ''}
            onChange={(next) => set({ type: (next ?? undefined) as GeneralReceiptListParams['type'] })}
          />
        </TransportFilterField>
        <TransportFilterField label={t('الحالة')} inlineLabel>
          <SelectField
            id="gr-filter-status"
            size="sm"
            aria-label={t('الحالة')}
            className="w-32"
            placeholder={t('الكل')}
            options={[
              { value: 'active', label: t('سارية') },
              { value: 'cancelled', label: t('ملغاة') },
            ]}
            value={filters.status ?? ''}
            onChange={(next) => set({ status: (next ?? undefined) as GeneralReceiptListParams['status'] })}
          />
        </TransportFilterField>
      </div>

      <SummaryCards items={summaryCards} loading={isLoading && !data} />

      <RegisterTable
        tableClassName={hideCols({ 3: 'lg', 4: 'xl', 6: 'xl' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'type', label: t('النوع') },
          { key: 'cash', label: t('استُلم في') },
          { key: 'credit', label: t('الحساب الدائن') },
          { key: 'payer', label: t('استلمنا من') },
          { key: 'tax', label: t('الضريبة') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && receipts.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={(page) => set({ page })} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : receipts.length === 0 ? (
          <EmptyState title={t('لا توجد سندات قبض عامة')} icon={Coins} colSpan={COLS} />
        ) : (
          receipts.map((receipt) => {
            const cancelled = receipt.status === 'cancelled'
            return (
              <RegisterRow key={receipt.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>{receipt.number}</span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{receipt.receipt_date}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('inline-block rounded-md px-2 py-0.5 text-[11px] font-medium', receipt.type === 'partner_deposit' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700')}>
                    {t(GENERAL_RECEIPT_TYPE_LABELS[receipt.type])}
                  </span>
                </RegisterCell>
                <RegisterCell>{receipt.cash_account ? localizedName(receipt.cash_account) : '—'}</RegisterCell>
                <RegisterCell>{receipt.credit_account ? localizedName(receipt.credit_account) : '—'}</RegisterCell>
                <RegisterCell>
                  <span className="block max-w-[12rem] truncate" title={receipt.payer_name ?? undefined}>{receipt.payer_name ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>{Number(receipt.tax_amount) ? <AmountText value={receipt.tax_amount} size="sm" muted={cancelled} /> : '—'}</RegisterCell>
                <RegisterCell>
                  <AmountText value={receipt.amount} muted={cancelled} />
                </RegisterCell>
                <RegisterCell>
                  <span title={cancelled ? receipt.cancel_reason ?? undefined : undefined}>
                    <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('ساري')} />
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <button type="button" className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')} aria-label={`${t('طباعة')} ${receipt.number}`} onClick={() => void printGeneralReceipt(receipt.id)}>
                      <Printer className="h-4 w-4" />
                    </button>
                    {receipt.has_attachment ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')}
                        aria-label={`${t('المرفق')} ${receipt.number}`}
                        onClick={() => void downloadAuthorizedFile(generalReceiptsService.attachmentPath(receipt.id)).then(openBlobInNewTab)}
                      >
                        <Paperclip className="h-4 w-4" />
                      </button>
                    ) : null}
                    {canCancel && receipt.status === 'active' ? (
                      <button type="button" className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')} aria-label={`${t('إلغاء')} ${receipt.number}`} onClick={() => setCancelling(receipt)}>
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

      {adding ? (
        <Dialog open onOpenChange={(open) => (!open ? closeForm() : undefined)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t('سند قبض جديد')} — {t(GENERAL_RECEIPT_TYPE_LABELS[adding])}</DialogTitle>
              <DialogDescription className="sr-only">{t('سند قبض عام')}</DialogDescription>
            </DialogHeader>
            <GeneralReceiptForm type={adding} onDone={closeForm} onCancel={closeForm} />
          </DialogContent>
        </Dialog>
      ) : null}
      {cancelling ? <CancelDialog receipt={cancelling} onClose={() => setCancelling(null)} /> : null}
    </TransportListPageLayout>
  )
}

function CancelDialog({ receipt, onClose }: { receipt: GeneralReceipt; onClose: () => void }) {
  const cancel = useCancelGeneralReceipt()
  const [reason, setReason] = useState('')
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء سند القبض')} <span dir="ltr" className="font-mono">{receipt.number}</span></DialogTitle>
          <DialogDescription>{t('سيُلغى القيد. إذا صُرف المبلغ من الخزينة أو المحفظة، سيُرفض الإلغاء.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="gr-cancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="gr-cancel-reason" className="input min-h-20 w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!reason.trim() || cancel.isPending}
            onClick={() => cancel.mutate({ id: receipt.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
