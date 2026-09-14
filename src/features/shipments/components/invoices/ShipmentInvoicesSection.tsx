import { useRef, useState } from 'react'
import axios from 'axios'
import { FileText, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Can } from '@/components/shared/Can'
import { ChargeTypeSelect } from '@/features/charge-types/components/ChargeTypeSelect'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage } from '@/lib/axios'
import {
  authorizedDownloadError,
  downloadAuthorizedFile,
  openBlobInNewTab,
} from '@/features/finance/utils/authorizedDownload'
import { formatShipmentDateTime } from '../../utils/shipmentTableConstants'
import { shipmentInvoiceService } from '../../api/shipmentInvoiceService'
import { useShipmentInvoices, useUploadShipmentInvoice } from '../../hooks/useShipmentInvoices'
import {
  canDownloadShipmentInvoices,
  canUploadShipmentInvoices,
  canViewShipmentInvoices,
  invoiceDepartmentLabel,
  invoicePaymentStatusLabel,
  invoicePaymentStatusTone,
  invoiceTypeLabel,
  invoiceUploaderLabel,
  SHIPMENT_INVOICES_INDEX_PERMISSION,
  SHIPMENT_INVOICES_SHOW_PERMISSION,
  SHIPMENT_INVOICES_STORE_PERMISSION,
} from '../../utils/shipmentInvoiceAccess'
import type { ShipmentCharge } from '../../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

interface ShipmentInvoicesSectionProps {
  shipmentId: number
  compact?: boolean
}

function statusClass(tone: ReturnType<typeof invoicePaymentStatusTone>): string {
  if (tone === 'paid') return 'bg-emerald-50 text-emerald-800'
  if (tone === 'pending') return 'bg-amber-50 text-amber-800'
  if (tone === 'cancelled') return 'bg-slate-100 text-slate-600'
  return 'bg-slate-100 text-slate-700'
}

function ViewInvoiceAction({
  shipmentId,
  invoice,
}: {
  shipmentId: number
  invoice: ShipmentCharge
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const available = Boolean(invoice.has_invoice || invoice.invoice)

  return (
    <Can permission={SHIPMENT_INVOICES_SHOW_PERMISSION}>
      <div className="inline-flex flex-col items-start gap-0.5">
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline disabled:text-slate-400 disabled:no-underline"
          disabled={!available || loading}
          onClick={async () => {
            if (!available) return
            setLoading(true)
            setError(null)
            try {
              const blob = invoice.invoice?.download_url
                ? await downloadAuthorizedFile(invoice.invoice.download_url)
                : await shipmentInvoiceService.download(shipmentId, invoice.id)
              openBlobInNewTab(blob)
            } catch (err) {
              setError(authorizedDownloadError(err, t('تعذر عرض الفاتورة')))
            } finally {
              setLoading(false)
            }
          }}
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
          
          {t('عرض')}
        </button>
        {error ? <span className="text-[11px] text-red-600">{error}</span> : null}
      </div>
    </Can>
  )
}

export function ShipmentInvoicesSection({ shipmentId, compact = false }: ShipmentInvoicesSectionProps) {
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canView = canViewShipmentInvoices(user, hasPermission)
  const canUpload = canUploadShipmentInvoices(user, hasPermission)
  const canDownload = canDownloadShipmentInvoices(user, hasPermission)
  const { data: invoices = [], isLoading, isError, error } = useShipmentInvoices(shipmentId, canView)
  const { mutate: upload, isPending: uploading } = useUploadShipmentInvoice(shipmentId)
  const [adding, setAdding] = useState(false)
  const [chargeTypeId, setChargeTypeId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!canView) return null

  const forbidden = axios.isAxiosError(error) && error.response?.status === 403

  const submitUpload = (file: File | undefined) => {
    setFormError(null)
    if (!chargeTypeId) {
      setFormError(t('اختر نوع الفاتورة'))
      return
    }
    if (!file) {
      setFormError(t('أرفق ملف الفاتورة'))
      return
    }
    upload(
      { charge_type_id: chargeTypeId, file },
      {
        onSuccess: () => {
          setChargeTypeId(null)
          setAdding(false)
          if (fileRef.current) fileRef.current.value = ''
        },
        onError: (err) => {
          setFormError(getErrorMessage(err, t('فشل رفع الفاتورة')))
        },
      }
    )
  }

  return (
    <Can permission={SHIPMENT_INVOICES_INDEX_PERMISSION}>
      <section className={compact ? 'card space-y-2 p-3' : 'card space-y-3 p-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">{t('الفواتير / Invoices')}</h2>
          {canUpload ? (
            <Can permission={SHIPMENT_INVOICES_STORE_PERMISSION}>
              <Button
                type="button"
                variant={adding ? 'outline' : 'default'}
                className={adding ? 'btn-sm w-full sm:w-auto' : 'btn-primary btn-sm w-full sm:w-auto'}
                onClick={() => {
                  setAdding((open) => !open)
                  setFormError(null)
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                
                {t(invoices.length > 0 ? 'إرفاق فاتورة أخرى' : 'إضافة فاتورة / Add Invoice')}
              </Button>
            </Can>
          ) : null}
        </div>

        {forbidden ? (
          <p className="text-sm text-amber-800">{t('ليست لديك صلاحية عرض فواتير هذه الشحنة.')}</p>
        ) : isError ? (
          <p className="text-sm text-red-600">{getErrorMessage(error, t('تعذر تحميل الفواتير'))}</p>
        ) : isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                  <th className="px-2 py-1.5 text-start font-medium">{t('النوع')}</th>
                  <th className="px-2 py-1.5 text-start font-medium">{t('القسم')}</th>
                  <th className="px-2 py-1.5 text-start font-medium">{t('رفع بواسطة')}</th>
                  <th className="px-2 py-1.5 text-start font-medium">{t('الحالة')}</th>
                  <th className="px-2 py-1.5 text-start font-medium">{t('التاريخ')}</th>
                  {canDownload ? <th className="px-2 py-1.5 text-start font-medium">{t('إجراء')}</th> : null}
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={canDownload ? 6 : 5} className="px-2 py-3 text-sm text-slate-500">
                      
                      {t('لا توجد فواتير مرفوعة بعد.')}
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-2 py-1.5 text-sm font-medium text-slate-800">
                        {invoiceTypeLabel(invoice)}
                      </td>
                      <td className="px-2 py-1.5 text-sm text-slate-700">
                        {invoiceDepartmentLabel(invoice)}
                      </td>
                      <td className="px-2 py-1.5 text-sm text-slate-700">
                        {invoiceUploaderLabel(invoice)}
                      </td>
                      <td className="px-2 py-1.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(
                            invoicePaymentStatusTone(invoice)
                          )}`}
                        >
                          {invoicePaymentStatusLabel(invoice)}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-xs text-slate-600">
                        {invoice.created_at ? formatShipmentDateTime(invoice.created_at) : '—'}
                      </td>
                      {canDownload ? (
                        <td className="px-2 py-1.5">
                          <ViewInvoiceAction shipmentId={shipmentId} invoice={invoice} />
                        </td>
                      ) : null}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {adding && canUpload ? (
          <div className="grid grid-cols-1 gap-2 rounded-md border border-slate-200 bg-slate-50/70 p-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-end">
            <div className="space-y-1">
              <Label className="text-xs">{t('نوع الفاتورة')}</Label>
              <ChargeTypeSelect
                value={chargeTypeId}
                onChange={setChargeTypeId}
                allowEmpty
                emptyLabel={t('— اختر نوع الفاتورة —')}
                className="input w-full"
                disabled={uploading}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t('ملف الفاتورة')}</Label>
              <input
                ref={fileRef}
                type="file"
                className="input w-full max-w-full min-w-0 text-xs"
                accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
                disabled={uploading}
              />
            </div>
            <Button
              type="button"
              className="btn-primary btn-sm w-full md:w-auto"
              disabled={uploading}
              onClick={() => submitUpload(fileRef.current?.files?.[0])}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : t('رفع')}
            </Button>
            {formError ? (
              <p className="text-xs text-red-600 md:col-span-3">{formError}</p>
            ) : null}
          </div>
        ) : null}
      </section>
    </Can>
  )
}
