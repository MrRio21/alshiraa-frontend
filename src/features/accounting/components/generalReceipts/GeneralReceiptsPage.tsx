import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Coins, Loader2, Paperclip, Plus, Printer, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Pagination } from '@/components/shared/Pagination'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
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

const money = (value: string | number) => <span dir="ltr" className="font-mono">{formatMoney(String(value))}</span>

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
  const closeForm = () => {
    setAdding(null)
    if (preset) setSearchParams({}, { replace: true })
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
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

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-4" data-testid="general-receipt-filters">
        <div className="space-y-1">
          <Label htmlFor="gr-filter-from">{t('من تاريخ')}</Label>
          <input id="gr-filter-from" type="date" className="input w-full" value={filters.from ?? ''} onChange={(event) => set({ from: event.target.value || undefined })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-filter-to">{t('إلى تاريخ')}</Label>
          <input id="gr-filter-to" type="date" className="input w-full" value={filters.to ?? ''} onChange={(event) => set({ to: event.target.value || undefined })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-filter-type">{t('النوع')}</Label>
          <select
            id="gr-filter-type"
            className="input w-full"
            value={filters.type ?? ''}
            onChange={(event) => set({ type: (event.target.value || undefined) as GeneralReceiptListParams['type'] })}
          >
            <option value="">{t('الكل')}</option>
            <option value="other_income">{t('إيراد آخر')}</option>
            <option value="partner_deposit">{t('إيداع شريك')}</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="gr-filter-status">{t('الحالة')}</Label>
          <select
            id="gr-filter-status"
            className="input w-full"
            value={filters.status ?? ''}
            onChange={(event) => set({ status: (event.target.value || undefined) as GeneralReceiptListParams['status'] })}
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
                <th className="p-2 text-start">{t('النوع')}</th>
                <th className="p-2 text-start">{t('استُلم في')}</th>
                <th className="p-2 text-start">{t('الحساب الدائن')}</th>
                <th className="p-2 text-start">{t('استلمنا من')}</th>
                <th className="p-2 text-start">{t('الضريبة')}</th>
                <th className="p-2 text-start">{t('المبلغ')}</th>
                <th className="p-2 text-start">{t('الحالة')}</th>
                <th className="w-28 p-2" />
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).length === 0 ? (
                <tr><td colSpan={10} className="p-4 text-center text-slate-400">{t('لا توجد سندات قبض عامة')}</td></tr>
              ) : data?.data.map((receipt) => (
                <tr key={receipt.id} className="border-t border-slate-100">
                  <td className="p-2 font-mono">{receipt.number}</td>
                  <td className="p-2" dir="ltr">{receipt.receipt_date}</td>
                  <td className="p-2">{t(GENERAL_RECEIPT_TYPE_LABELS[receipt.type])}</td>
                  <td className="p-2">{receipt.cash_account?.name_ar ?? '—'}</td>
                  <td className="p-2">{receipt.credit_account?.name_ar ?? '—'}</td>
                  <td className="p-2">{receipt.payer_name ?? '—'}</td>
                  <td className="p-2">{Number(receipt.tax_amount) ? money(receipt.tax_amount) : '—'}</td>
                  <td className="p-2 font-semibold">{money(receipt.amount)}</td>
                  <td className="p-2">
                    {receipt.status === 'cancelled' ? (
                      <span className="text-xs text-slate-500" title={receipt.cancel_reason ?? undefined}>{t('ملغى')}</span>
                    ) : (
                      <span className="text-xs text-emerald-700">{t('ساري')}</span>
                    )}
                  </td>
                  <td className="p-2">
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="sm" aria-label={`${t('طباعة')} ${receipt.number}`} onClick={() => void printGeneralReceipt(receipt.id)}>
                        <Printer className="h-4 w-4" />
                      </Button>
                      {receipt.has_attachment ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`${t('المرفق')} ${receipt.number}`}
                          onClick={() => void downloadAuthorizedFile(generalReceiptsService.attachmentPath(receipt.id)).then(openBlobInNewTab)}
                        >
                          <Paperclip className="h-4 w-4" />
                        </Button>
                      ) : null}
                      {canCancel && receipt.status === 'active' ? (
                        <Button type="button" variant="ghost" size="sm" aria-label={`${t('إلغاء')} ${receipt.number}`} onClick={() => setCancelling(receipt)}>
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
