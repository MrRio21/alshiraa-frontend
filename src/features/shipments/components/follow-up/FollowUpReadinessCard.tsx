import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Truck, CircleOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Can } from '@/components/shared/Can'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useTransferShipmentStage, useTransportReadiness, useFinishWithoutTransport } from '../../hooks/useClearanceWorkflow'
import type { Shipment } from '../../types/shipment.type'
import type { TransportReadiness } from '../../types/clearanceWorkflow.type'
import { normalizeReadinessItems, REQUIREMENT_CODE_LABELS } from '../../utils/clearanceWorkflowLabels'
import { chargeTypeLabel, readinessCodeLabel } from '../../utils/followUpLabels'
import {
  getPaymentResponsibilityLabel,
  normalizePaymentResponsibility,
} from '../../utils/paymentResponsibility'
import { FOLLOW_UP_STAGE_TRANSFER_PERMISSION } from '../../utils/followUpWorkspace'
import { isTransportNotRequired, TRANSPORT_NOT_REQUIRED_LABEL_AR } from '../../utils/shipmentTransportRequirement'
import { t } from '@/i18n/t'

export type FollowUpWorkspaceTab = 'clearance' | 'charges' | 'delivery' | 'transport'

interface FollowUpReadinessCardProps {
  shipment: Shipment
  canTransfer: boolean
  canFinishWithoutTransport?: boolean
  onNavigateToTab?: (tab: FollowUpWorkspaceTab) => void
}

const CHARGE_LABELS: Record<string, string> = {
  customs_duty: 'الرسوم الجمركية',
  delivery_order_fee: 'رسوم إذن التسليم',
  labor_charges: 'رسوم العمالة',
  port_fee: 'رسوم الميناء',
  sal_fee: 'رسوم SAL',
  bulk_depot_fee: 'رسوم الإيداع/الفرط',
  cutting_fee: 'رسوم القص/التقطيع',
}

interface ChecklistItem {
  code: string
  message: string
  met: boolean
  tab: FollowUpWorkspaceTab
}

function tabForCode(code: string, message = ''): FollowUpWorkspaceTab {
  const key = `${code} ${message}`.toLowerCase()
  if (key.includes('charge') || key.includes('fee') || Object.keys(CHARGE_LABELS).some((c) => key.includes(c))) {
    return 'charges'
  }
  if (
    key.includes('recipient') ||
    key.includes('receiver') ||
    key.includes('document') ||
    key.includes('phone') ||
    key.includes('location')
  ) {
    return 'delivery'
  }
  return 'clearance'
}

function extractChargeCode(code: string, message = ''): string | null {
  const haystack = `${code} ${message}`.toLowerCase()
  for (const chargeCode of Object.keys(CHARGE_LABELS)) {
    if (haystack.includes(chargeCode)) return chargeCode
  }
  const quoted = haystack.match(/["']([a-z_]+)["']/)
  if (quoted && t(CHARGE_LABELS[quoted[1]])) return quoted[1]
  return null
}

function isUnpaidCharge(code: string, message = ''): boolean {
  const haystack = `${code} ${message}`.toLowerCase()
  return haystack.includes('not_paid') || haystack.includes('not paid') || haystack.includes('unpaid')
}

function isInvoiceRequirement(code: string, message = ''): boolean {
  const haystack = `${code} ${message}`.toLowerCase()
  return (
    haystack.includes('invoice') ||
    haystack.includes(t('فاتورة')) ||
    haystack.includes('has_invoice') ||
    haystack.includes('missing_invoice')
  )
}

function containsLatin(value: string): boolean {
  return /[A-Za-z_]/.test(value)
}

function toEmployeeLabel(code: string, message: string, met: boolean): string {
  const chargeCode = extractChargeCode(code, message)
  if (chargeCode) {
    const name = chargeTypeLabel(chargeCode, t(CHARGE_LABELS[chargeCode]))
    if (met) return `${name}: مكتمل`
    if (isUnpaidCharge(code, message)) return t('رسوم الشركة لم تُسدّد')
    return `${name}: غير مسجّل`
  }

  const mapped = t(REQUIREMENT_CODE_LABELS[code]) ?? readinessCodeLabel(code, message)
  if (mapped && mapped !== code) {
    if (met && !mapped.includes(t('مكتمل')) && !mapped.includes(t('موجود')) && !mapped.includes(t('مسدد')) && !mapped.includes(t('مربوط'))) {
      return mapped
    }
    return mapped
  }

  const haystack = `${code} ${message}`.toLowerCase()

  if (haystack.includes('clearance') || haystack.includes(t('فسح')) || haystack.includes(t('تخليص'))) {
    return met ? t('الشحنة جاهزة للفسح') : t('الشحنة لم تصبح جاهزة للفسح')
  }
  if (haystack.includes('delivery_order') || haystack.includes('delivery order')) {
    return met ? t('إذن التسليم مربوط') : t('إذن التسليم غير مربوط')
  }
  if (haystack.includes('phone') || haystack.includes('recipient') || haystack.includes('receiver')) {
    return met ? t('رقم المستلم موجود') : t('رقم المستلم غير موجود')
  }
  if (haystack.includes('location') || haystack.includes('delivery_location') || haystack.includes('city')) {
    return met ? t('تم تحديد مكان التسليم') : t('يجب تحديد مكان التسليم')
  }
  if (haystack.includes('cutting') || haystack.includes(t('قص'))) {
    return met ? t('بيانات التقطيع مكتملة') : t('بيانات التقطيع غير مكتملة')
  }
  if (haystack.includes('company_charge') || haystack.includes('not_paid') || haystack.includes('unpaid')) {
    return met ? t('رسوم الشركة مسددة') : t('رسوم الشركة لم تُسدّد')
  }
  if (haystack.includes('bayan') || haystack.includes(t('بيان'))) {
    return met ? t('تم إضافة البيان') : t('يجب إضافة البيان')
  }

  if (message && !containsLatin(message)) return message
  return met ? t('مكتمل') : t('غير مكتمل')
}

function chargeCodesFromUnknown(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (typeof item === 'string') return extractChargeCode(item, item) ? [extractChargeCode(item, item)!] : []
    if (item && typeof item === 'object' && 'code' in item && typeof item.code === 'string') {
      return extractChargeCode(item.code, '') ? [item.code] : []
    }
    return []
  })
}

function chargeResponsibilityFromDetails(
  data: TransportReadiness | undefined,
  code: string,
  message: string
): string | null {
  const charges = data?.details?.charges
  if (!Array.isArray(charges)) return null
  const extracted = extractChargeCode(code, message)
  for (const item of charges) {
    if (!item || typeof item !== 'object') continue
    const row = item as { code?: string; payment_responsibility?: string }
    if (extracted && row.code === extracted) return row.payment_responsibility ?? null
  }
  return null
}

function buildChecklist(
  data: TransportReadiness | undefined,
  shipmentResponsibility: string | null
): ChecklistItem[] {
  const items: ChecklistItem[] = []
  const seen = new Set<string>()

  const pushItem = (code: string, message: string, met: boolean) => {
    if (met && (code === 'STAGE_FOLLOW_UP' || code === 'stage_follow_up')) return
    const chargeResponsibility =
      chargeResponsibilityFromDetails(data, code, message) ??
      (extractChargeCode(code, message) ? shipmentResponsibility : null)
    const treatAsClient =
      chargeResponsibility === 'client' ||
      (!chargeResponsibility && shipmentResponsibility === 'client')
    if (
      !met &&
      treatAsClient &&
      (code === 'REQUIRED_CHARGE_NOT_PAID' || isUnpaidCharge(code, message) || isInvoiceRequirement(code, message))
    ) {
      return
    }
    const label = toEmployeeLabel(code, message, met)
    if (/[A-Z_]{4,}/.test(label) && label === code) return
    const key = `${label}-${met ? 'met' : 'missing'}`
    if (seen.has(key)) return
    seen.add(key)
    items.push({
      code,
      message: label,
      met,
      tab: tabForCode(code, message),
    })
  }

  for (const item of normalizeReadinessItems(data?.missing_requirements)) {
    pushItem(item.code, item.message, false)
  }

  const details = data?.details
  if (details) {
    for (const chargeCode of chargeCodesFromUnknown(details.missing_charge_codes)) {
      pushItem(chargeCode, chargeCode, false)
    }
  }

  return items
}

export function FollowUpReadinessCard({
  shipment,
  canTransfer,
  canFinishWithoutTransport = false,
  onNavigateToTab,
}: FollowUpReadinessCardProps) {
  const navigate = useNavigate()
  const { data, isLoading } = useTransportReadiness(shipment.id)
  const { mutate: transfer, isPending } = useTransferShipmentStage(shipment.id, {
    getSuccessMessage: () => t('تم إنهاء المتابعة والتحويل إلى النقل'),
  })
  const { mutate: finishWithoutTransport, isPending: finishing } = useFinishWithoutTransport(shipment.id)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [finishOpen, setFinishOpen] = useState(false)
  const [transferError, setTransferError] = useState<string | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)

  const transportNotRequired = isTransportNotRequired(shipment)
  const ready = Boolean(data?.ready ?? data?.is_ready_for_transport)
  const shipmentResponsibility = normalizePaymentResponsibility(shipment.payment_responsibility)
  const items = useMemo(
    () => (transportNotRequired ? [] : buildChecklist(data, shipmentResponsibility)),
    [data, shipmentResponsibility, transportNotRequired]
  )
  const showTransfer = canTransfer && ready && shipment.current_stage === 'follow_up' && !transportNotRequired
  const showFinishWithoutTransport =
    canFinishWithoutTransport && shipment.current_stage === 'follow_up' && !transportNotRequired

  const submitTransfer = () => {
    setTransferError(null)
    transfer(
      { to_stage: 'transport' },
      {
        onSuccess: () => {
          setConfirmOpen(false)
          navigate('/shipments/my?tab=transport')
        },
        onError: (error) => {
          const fields = getValidationErrors(error)
          const missingCodes = fields?.missing_requirements
          if (missingCodes?.length) {
            setTransferError(
              `متطلبات ناقصة: ${missingCodes.map((code) => toEmployeeLabel(code, code, false)).join('، ')}`
            )
            return
          }
          setTransferError(getErrorMessage(error, t('فشل التحويل إلى النقل')))
        },
      }
    )
  }

  const submitFinishWithoutTransport = () => {
    setFinishError(null)
    finishWithoutTransport(undefined, {
      onSuccess: () => {
        setFinishOpen(false)
      },
      onError: (error) => {
        setFinishError(getErrorMessage(error, t('فشل إنهاء التخليص بدون نقل')))
      },
    })
  }

  return (
    <section className="card px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-800">{t('جاهزية النقل')}</h2>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : transportNotRequired ? (
            <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800">
              {t(TRANSPORT_NOT_REQUIRED_LABEL_AR)}
            </span>
          ) : (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                ready ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
              }`}
            >
              {ready ? t('جاهزة للتحويل') : t('غير جاهزة')}
            </span>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          {showFinishWithoutTransport && (
            <Can permission={FOLLOW_UP_STAGE_TRANSFER_PERMISSION}>
              <Button
                type="button"
                className="btn-sm w-full border-0 bg-sky-400 text-white hover:bg-sky-500 hover:text-white sm:w-auto"
                onClick={() => setFinishOpen(true)}
              >
                <CircleOff className="h-4 w-4" />
                
                {t('إنهاء التخليص بدون نقل')}
              </Button>
            </Can>
          )}
          {showTransfer && (
            <Can permission={FOLLOW_UP_STAGE_TRANSFER_PERMISSION}>
              <Button type="button" className="btn-primary w-full sm:w-auto" onClick={() => setConfirmOpen(true)}>
                <Truck className="h-4 w-4" />
                
                {t('إنهاء المتابعة والتحويل إلى النقل')}
              </Button>
            </Can>
          )}
        </div>
      </div>

      {transportNotRequired ? (
        <p className="mt-2 text-sm text-slate-600">
          
          {t('Clearance Only — Transport Not Required. لا يُطلب أمر نقل أو رحلة أو إثبات تسليم لهذه الشحنة.')}
        </p>
      ) : null}

      {!isLoading && !transportNotRequired && items.length > 0 && (
        <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {items.map((item) => {
            const content = (
              <>
                <span aria-hidden>{item.met ? '✅' : '❌'}</span>
                <span>{item.message}</span>
              </>
            )
            if (!item.met && onNavigateToTab) {
              return (
                <li key={`${item.code}-${item.met ? 'met' : 'missing'}`}>
                  <button
                    type="button"
                    onClick={() => onNavigateToTab(item.tab)}
                    className="inline-flex items-center gap-1.5 text-sm text-amber-800 hover:underline"
                  >
                    {content}
                  </button>
                </li>
              )
            }
            return (
              <li
                key={`${item.code}-${item.met ? 'met' : 'missing'}`}
                className={`inline-flex items-center gap-1.5 text-sm ${
                  item.met ? 'text-emerald-800' : 'text-amber-800'
                }`}
              >
                {content}
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('تأكيد التحويل إلى النقل')}</DialogTitle>
            <DialogDescription>
              
              {t('التحويل يدوي بعد اكتمال الجاهزية، ولا يُنشئ أمر نقل أو رحلة تلقائياً.')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>
              
              {t('رقم المعاملة:')} <span className="mono font-medium">{shipment.transaction_number}</span>
            </p>
            <p>{t('العميل:')} {shipment.client?.name_ar ?? shipment.client?.name_en ?? '—'}</p>
            <p>{t('مسؤولية السداد:')} {getPaymentResponsibilityLabel(shipment)}</p>
            <p>{t('حالة الجاهزية:')} {ready ? t('جاهزة') : t('غير جاهزة')}</p>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-amber-800">
              
              {t('بعد النجاح ستُغلق المعاملة من قائمة النشطة وتنتقل إلى تبويب «في النقل».')}
            </p>
          </div>
          {transferError && (
            <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{transferError}</p>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={isPending} onClick={() => setConfirmOpen(false)}>
              
              {t('إلغاء')}
            </Button>
            <Button type="button" className="btn-primary" disabled={isPending} onClick={submitTransfer}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('تأكيد التحويل')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={finishOpen} onOpenChange={(open) => !finishing && setFinishOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('إنهاء التخليص بدون نقل')}</DialogTitle>
            <DialogDescription>
              
              {t('إكمال الشحنة كتخليص فقط دون التحويل إلى النقل.')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-slate-700">
            <p>
              
              {t('رقم المعاملة:')} <span className="mono font-medium">{shipment.transaction_number}</span>
            </p>
            <p className="rounded-md border border-amber-100 bg-amber-50 p-2 text-amber-900">
              
              {t('سيتم إكمال الشحنة كتخليص فقط، ولن تنتقل إلى النقل. لن يُنشأ أمر نقل أو رحلة أو إثبات تسليم.')}
            </p>
          </div>
          {finishError && (
            <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{finishError}</p>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={finishing} onClick={() => setFinishOpen(false)}>
              
              {t('إلغاء')}
            </Button>
            <Button
              type="button"
              className="border-0 bg-sky-400 text-white hover:bg-sky-500 hover:text-white"
              disabled={finishing}
              onClick={submitFinishWithoutTransport}
            >
              {finishing ? <Loader2 className="h-4 w-4 animate-spin" /> : t('تأكيد الإنهاء بدون نقل')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
