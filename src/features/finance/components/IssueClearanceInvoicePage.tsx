import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuthStore } from '@/store/authStore'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { todayIsoDate } from '../constants/finance.constants'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useClearanceReadyToIssue } from '../hooks/useClientInvoices'
import { useIssueClearanceInvoice } from '../hooks/useIssueClientInvoice'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import {
  applyClearanceServiceOverride,
  clearancePricingSourceLabel,
  formatFinancePartyName,
  formatInvoiceMoney,
} from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import { ClientAttachmentsSection } from '@/features/clients/components/ClientAttachmentsSection'
import type { ClearanceReadyToIssueLine } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

function LineRows({
  title,
  lines,
  currency,
}: {
  title: string
  lines: ClearanceReadyToIssueLine[]
  currency?: string | null
}) {
  if (lines.length === 0) return null
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-2 text-start font-medium">{t('البند')}</th>
              <th className="px-3 py-2 text-end font-medium">{t('المبلغ')}</th>
              <th className="px-3 py-2 text-end font-medium">{t('الضريبة')}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr
                key={`${line.shipment_charge_id ?? line.name_ar}-${index}`}
                className="border-t border-slate-100"
              >
                <td className="px-3 py-2 text-slate-800">
                  {line.name_ar?.trim() || line.name_en?.trim() || '—'}
                </td>
                <td className="px-3 py-2 font-medium" dir="ltr">
                  {formatInvoiceMoney(line.amount, currency)}
                </td>
                <td className="px-3 py-2 text-slate-600" dir="ltr">
                  {line.is_taxable ? formatInvoiceMoney(line.tax_amount, currency) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function IssueClearanceInvoicePage() {
  const navigate = useNavigate()
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = Number(shipmentIdParam)
  const canStore = useAuthStore((s) => s.hasPermission(CLIENT_INVOICE_PERMISSIONS.store))
  const canPrint = useAuthStore((s) => s.hasPermission(CLIENT_INVOICE_PERMISSIONS.print))

  const [issueDate, setIssueDate] = useState(() => todayIsoDate())
  const [dueDate, setDueDate] = useState('')
  const [applyAdvances, setApplyAdvances] = useState(true)
  const [printAfter, setPrintAfter] = useState(true)
  const [notes, setNotes] = useState('')
  const [clearanceServiceAmount, setClearanceServiceAmount] = useState('')
  const [amountInitialized, setAmountInitialized] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [printing, setPrinting] = useState(false)

  const params = useMemo(
    () => ({
      shipment_id: Number.isFinite(shipmentId) && shipmentId > 0 ? shipmentId : undefined,
      per_page: 1,
    }),
    [shipmentId]
  )

  const { data, isLoading, isError, error, refetch } = useClearanceReadyToIssue(
    params,
    Number.isFinite(shipmentId) && shipmentId > 0
  )
  const draft = getPaginatedItems(data)[0] ?? null
  const { mutate, isPending } = useIssueClearanceInvoice()
  const busy = isPending || printing

  useEffect(() => {
    setAmountInitialized(false)
    setClearanceServiceAmount('')
  }, [shipmentId])

  useEffect(() => {
    if (!draft || amountInitialized) return
    const initial =
      draft.pricing?.resolved_service_amount ??
      draft.subtotal_service ??
      ''
    setClearanceServiceAmount(String(initial))
    setAmountInitialized(true)
  }, [draft, amountInitialized])

  const preview = useMemo(() => {
    if (!draft) return null
    return applyClearanceServiceOverride(draft, clearanceServiceAmount)
  }, [draft, clearanceServiceAmount])

  const serviceLines = preview?.service_lines ?? []
  const reimbursementLines = preview?.reimbursement_lines ?? []
  const currency = preview?.currency_code
  const amountChanged =
    preview != null &&
    draft != null &&
    Number(preview.pricing?.resolved_service_amount) !==
      Number(draft.pricing?.resolved_service_amount ?? draft.subtotal_service)

  const openConfirm = () => {
    if (!canStore || !draft || !preview) return
    if (draft.needs_clearance_service_amount) {
      const amountNum = Number(clearanceServiceAmount)
      if (!Number.isFinite(amountNum) || amountNum < 0) {
        toast.error(t('أدخل مبلغ رسوم التخليص قبل التأكيد'))
        return
      }
    }
    setConfirmOpen(true)
  }

  const issue = () => {
    if (!draft || !preview) return
    const amountNum = Number(clearanceServiceAmount)
    const payload = {
      issue_date: issueDate || undefined,
      due_date: dueDate || undefined,
      apply_advances: applyAdvances,
      notes: notes.trim() || undefined,
      clearance_service_amount:
        clearanceServiceAmount.trim() !== '' && Number.isFinite(amountNum)
          ? amountNum
          : undefined,
    }

    mutate(
      { shipmentId: draft.shipment_id, payload },
      {
        onSuccess: async (invoice) => {
          setConfirmOpen(false)
          if (printAfter && canPrint) {
            setPrinting(true)
            try {
              const blob = await clientInvoiceService.print(invoice.id)
              openBlobInNewTab(blob)
            } catch (err) {
              toast.error(authorizedDownloadError(err, t('تم الإصدار لكن تعذر فتح ملف الفاتورة')))
            } finally {
              setPrinting(false)
            }
          }
          navigate('/finance/invoicing')
        },
      }
    )
  }

  if (!Number.isFinite(shipmentId) || shipmentId <= 0) {
    return (
      <div className="animate-slide-up space-y-4">
        <p className="text-red-600">{t('رقم الشحنة غير صالح')}</p>
        <Link to="/finance/invoicing" className="btn-secondary btn-sm">
          
          {t('العودة')}
        </Link>
      </div>
    )
  }

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لمعاينة فاتورة التخليص')}
        errorMessage={t('حدث خطأ في تحميل معاينة الفاتورة')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="mx-auto max-w-3xl animate-slide-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <FileText className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('معاينة فاتورة التخليص')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('عدّل مبلغ رسوم الخدمة لتتحدّث المعاينة فوراً قبل الإصدار')}
            </p>
          </div>
        </div>
        <Link to="/finance/invoicing" className="btn-secondary btn-sm">
          <ArrowRight className="h-4 w-4" />
          
          {t('العودة للقائمة')}
        </Link>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-navy-600" />
        </div>
      ) : !draft || !preview ? (
        <div className="card space-y-3 p-6">
          <p className="font-medium text-slate-800">{t('هذه الشحنة غير جاهزة لإصدار فاتورة تخليص')}</p>
          <p className="text-sm text-slate-500">
            
            {t('قد تكون الفاتورة صادرة مسبقاً، أو لا توجد بنود قابلة للفوترة.')}
          </p>
          <Link to="/finance/invoicing" className="btn-secondary btn-sm w-fit">
            
            {t('العودة')}
          </Link>
        </div>
      ) : (
        <>
          <div className="card space-y-5 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs text-slate-500">{t('فاتورة تخليص — مسودة')}</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formatFinancePartyName(preview.client)}
                </p>
                {preview.invoice_type_label ? (
                  <p className="mt-0.5 text-sm text-slate-500">{preview.invoice_type_label}</p>
                ) : null}
              </div>
              <div className="text-sm text-slate-600" dir="ltr">
                <div>
                  <span className="text-slate-400">TXN </span>
                  {preview.transaction_number?.trim() || '—'}
                </div>
                <div className="mt-1">
                  <span className="text-slate-400">Shipment #</span>
                  {preview.shipment_id}
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-navy-100 bg-navy-50/40 p-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-[200px] flex-1">
                  <Label htmlFor="clearance-service-amount">{t('مبلغ رسوم التخليص (خدمة)')}</Label>
                  <input
                    id="clearance-service-amount"
                    type="number"
                    min={0}
                    step="0.01"
                    className="input mt-1 w-full"
                    dir="ltr"
                    value={clearanceServiceAmount}
                    onChange={(e) => setClearanceServiceAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="text-sm text-slate-600">
                  
                  {t('المصدر:')}{' '}
                  <span className="font-medium">
                    {clearancePricingSourceLabel(preview.pricing?.resolved_source)}
                  </span>
                  {amountChanged ? (
                    <span className="me-2 text-xs text-amber-700">{t('· معدَّل يدوياً')}</span>
                  ) : null}
                </div>
              </div>
              {draft.needs_clearance_service_amount ? (
                <p className="text-xs text-amber-700">{t('مطلوب إدخال مبلغ الخدمة لإكمال الإصدار')}</p>
              ) : (
                <p className="text-xs text-slate-500">
                  
                  {t('تغيير المبلغ يحدّث بنود الخدمة والضريبة والإجمالي في المعاينة أدناه')}
                </p>
              )}
            </div>

            <LineRows title={t('بنود الخدمة')} lines={serviceLines} currency={currency} />
            <LineRows title={t('بنود مستردة')} lines={reimbursementLines} currency={currency} />

            <div className="ml-auto w-full max-w-xs space-y-1.5 border-t border-slate-100 pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('خدمات')}</span>
                <span dir="ltr">{formatInvoiceMoney(preview.subtotal_service, currency)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('مستردات')}</span>
                <span dir="ltr">
                  {formatInvoiceMoney(preview.subtotal_reimbursement, currency)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('قبل الضريبة')}</span>
                <span dir="ltr">{formatInvoiceMoney(preview.subtotal, currency)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">
                  
                  {t('الضريبة')}{preview.tax_rate ? ` (${preview.tax_rate}%)` : ''}
                </span>
                <span dir="ltr">{formatInvoiceMoney(preview.tax_amount, currency)}</span>
              </div>
              <div className="flex justify-between gap-3 border-t border-slate-200 pt-2 text-base font-bold">
                <span>{t('الإجمالي')}</span>
                <span dir="ltr">{formatInvoiceMoney(preview.total, currency)}</span>
              </div>
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-slate-800">{t('خيارات الإصدار')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="clearance-issue-date">{t('تاريخ الإصدار')}</Label>
                <input
                  id="clearance-issue-date"
                  type="date"
                  className="input mt-1 w-full"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="clearance-due-date">{t('تاريخ الاستحقاق')}</Label>
                <input
                  id="clearance-due-date"
                  type="date"
                  className="input mt-1 w-full"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={applyAdvances}
                onChange={(e) => setApplyAdvances(e.target.checked)}
              />
              
              {t('تطبيق الدفعات المقدمة المتاحة')}
            </label>

            {canPrint ? (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={printAfter}
                  onChange={(e) => setPrintAfter(e.target.checked)}
                />
                
                {t('فتح PDF بعد الإصدار (بدون تصدير — تبقى في قائمة الطباعة)')}
              </label>
            ) : null}

            <div>
              <Label htmlFor="clearance-notes">{t('ملاحظات')}</Label>
              <textarea
                id="clearance-notes"
                className="input mt-1 min-h-[80px] w-full"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('اختياري')}
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                className="btn-primary"
                disabled={busy || !canStore}
                onClick={openConfirm}
              >
                
                {t('متابعة للإصدار')}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => navigate('/finance/invoicing')}
              >
                
                {t('إلغاء')}
              </Button>
            </div>
          </div>
        </>
      )}

      {draft?.client_id ? (
        <ClientAttachmentsSection
          clientId={draft.client_id}
          shipmentId={draft.shipment_id}
          compact
        />
      ) : null}

      <Dialog open={confirmOpen} onOpenChange={(open) => !busy && setConfirmOpen(open)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('تأكيد إصدار فاتورة التخليص؟')}</DialogTitle>
            <DialogDescription>
              
              {t('هذا إجراء مالي. بنود الفاتورة والضريبة يحددها النظام عند الإصدار، وليست محسوبة من الواجهة.')}
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('الشحنة')}</span>
                <span className="font-medium" dir="ltr">
                  {preview.transaction_number?.trim() || preview.shipment_id}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-slate-500">{t('رسوم الخدمة')}</span>
                <span className="font-medium" dir="ltr">
                  {formatInvoiceMoney(preview.subtotal_service, currency)}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-slate-500">{t('الإجمالي المتوقع')}</span>
                <span className="font-semibold" dir="ltr">
                  {formatInvoiceMoney(preview.total, currency)}
                </span>
              </div>
            </div>
          ) : null}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmOpen(false)}
            >
              
              {t('رجوع')}
            </Button>
            <Button type="button" className="btn-primary" disabled={busy} onClick={issue}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              
              {t('تأكيد الإصدار')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
