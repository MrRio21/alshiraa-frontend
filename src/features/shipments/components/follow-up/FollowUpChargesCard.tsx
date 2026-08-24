import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useChargeTypes } from '@/features/charge-types/hooks/useChargeTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getValidationErrors } from '@/lib/axios'
import {
  useShipmentCharges,
  useShipmentPaymentRequests,
} from '../../hooks/useClearanceWorkflow'
import {
  followUpMutationError,
  useFollowUpCreateCharge,
  useFollowUpCreatePaymentRequest,
  useFollowUpUpdateCharge,
  useFollowUpUpdatePaymentRequest,
} from '../../hooks/useFollowUpMutations'
import type { Shipment } from '../../types/shipment.type'
import { formatQty } from '../../utils/shipmentLabels'
import { formatShipmentDateTime } from '../../utils/shipmentTableConstants'
import {
  CHARGE_PAYMENT_STATUS_LABELS,
  PAYMENT_REQUEST_STATUS_LABELS,
  PAYMENT_RESPONSIBILITY_LABELS,
} from '../../utils/clearanceWorkflowLabels'
import {
  FOLLOW_UP_CHARGE_CODE_LABELS,
  chargeHasInvoice,
  fieldError,
  findChargeByCode,
  isChargePaid,
  openPaymentRequestForCharge,
  requiredFollowUpChargeCodes,
  resolveChargeTypeId,
} from '../../utils/followUpWorkspace'
import {
  isClientPaymentResponsibility,
  isCompanyPaymentResponsibility,
} from '../../utils/paymentResponsibility'

interface FollowUpChargesCardProps {
  shipment: Shipment
  canWrite: boolean
  canStoreCharge: boolean
  canUpdateCharge: boolean
  canStorePaymentRequest: boolean
  canUpdatePaymentRequest: boolean
}

function chargeTone(exists: boolean, paid: boolean): string {
  if (!exists) return 'border-red-200 bg-red-50'
  if (paid) return 'border-emerald-200 bg-emerald-50'
  return 'border-amber-200 bg-amber-50'
}

export function FollowUpChargesCard({
  shipment,
  canWrite,
  canStoreCharge,
  canUpdateCharge,
  canStorePaymentRequest,
  canUpdatePaymentRequest,
}: FollowUpChargesCardProps) {
  const company = isCompanyPaymentResponsibility(shipment)
  const client = isClientPaymentResponsibility(shipment)
  const codes = requiredFollowUpChargeCodes(shipment)
  const { data: chargesData, isLoading: chargesLoading } = useShipmentCharges(shipment.id)
  const { data: paymentsData } = useShipmentPaymentRequests(shipment.id, company)
  const { data: chargeTypesData } = useChargeTypes({ per_page: 100, status: 'active' })
  const { mutate: createCharge, isPending: creatingCharge } = useFollowUpCreateCharge(shipment.id)
  const { mutate: updateCharge, isPending: updatingCharge } = useFollowUpUpdateCharge(shipment.id)
  const { mutate: createPayment, isPending: creatingPayment } = useFollowUpCreatePaymentRequest(shipment.id)
  const { mutate: updatePayment, isPending: updatingPayment } = useFollowUpUpdatePaymentRequest(shipment.id)

  const charges = getPaginatedItems(chargesData)
  const payments = company ? getPaginatedItems(paymentsData) : []
  const chargeTypes = getPaginatedItems(chargeTypesData)

  const [addingCode, setAddingCode] = useState<string | null>(null)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [issuerName, setIssuerName] = useState('')
  const [amount, setAmount] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const resetAddForm = () => {
    setAddingCode(null)
    setInvoiceNumber('')
    setIssuerName('')
    setAmount('')
    setFormError(null)
    setFieldErrors(null)
  }

  const submitCharge = () => {
    if (!addingCode) return
    const chargeTypeId = resolveChargeTypeId(chargeTypes, addingCode)
    if (!chargeTypeId) {
      setFormError('نوع الرسم غير موجود في البيانات الأساسية')
      return
    }
    if (!invoiceNumber.trim()) {
      setFormError('رقم الفاتورة مطلوب')
      return
    }
    setFormError(null)
    setFieldErrors(null)
    createCharge(
      {
        charge_type_id: chargeTypeId,
        invoice_number: invoiceNumber.trim(),
        issuer_name: issuerName.trim() || null,
        amount: amount ? Number(amount) : null,
        currency_code: 'SAR',
      },
      {
        onSuccess: () => resetAddForm(),
        onError: (error) => {
          setFieldErrors(getValidationErrors(error))
          setFormError(followUpMutationError(error, 'فشل إضافة الرسم'))
        },
      }
    )
  }

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold text-slate-800">الرسوم المطلوبة</h2>
        {company && (
          <p className="mt-1 text-sm text-violet-800">
            مسؤولية السداد على الشركة — أرسل طلب السداد إلى الحسابات بعد إرفاق الفاتورة
          </p>
        )}
        {client && (
          <p className="mt-1 text-sm text-sky-800">
            مسؤولية السداد على العميل — أرفق الفاتورة للعميل ثم حدّث الحالة بعد السداد
          </p>
        )}
      </div>

      {chargesLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      ) : (
        <div className="space-y-3">
          {codes.map((code) => {
            const charge = findChargeByCode(charges, code)
            const paid = isChargePaid(charge)
            const openRequest = charge ? openPaymentRequestForCharge(payments, charge.id) : undefined
            const invoiceReady = chargeHasInvoice(charge)
            const label = FOLLOW_UP_CHARGE_CODE_LABELS[code] ?? charge?.charge_type?.name_ar ?? code

            return (
              <div key={code} className={`rounded-md border p-3 ${chargeTone(Boolean(charge), paid)}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800">{label}</p>
                    <p className="text-xs text-slate-500">{code}</p>
                  </div>
                  <span className="text-xs font-medium">
                    {!charge ? 'مفقود' : paid ? 'مدفوع' : 'موجود وغير مدفوع'}
                  </span>
                </div>

                {charge ? (
                  <div className="mt-2 grid grid-cols-1 gap-1 text-sm md:grid-cols-2">
                    <p>رقم الفاتورة: {charge.invoice_number ?? '—'}</p>
                    <p>الجهة المصدرة: {charge.issuer_name ?? '—'}</p>
                    <p>
                      المبلغ: {formatQty(charge.amount)} {charge.currency_code ?? 'SAR'}
                    </p>
                    <p>
                      مسؤولية السداد:{' '}
                      {PAYMENT_RESPONSIBILITY_LABELS[charge.payment_responsibility] ??
                        shipment.payment_responsibility_label ??
                        '—'}
                    </p>
                    <p>حالة السداد: {CHARGE_PAYMENT_STATUS_LABELS[charge.payment_status] ?? charge.payment_status}</p>
                    <p>
                      الفاتورة:{' '}
                      {charge.invoice_url || charge.invoice_file_url ? (
                        <a
                          href={charge.invoice_url ?? charge.invoice_file_url ?? '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="text-navy-700 hover:underline"
                        >
                          عرض
                        </a>
                      ) : invoiceReady ? (
                        charge.invoice_number
                      ) : (
                        'غير مرفقة'
                      )}
                    </p>
                    {company && (
                      <p>
                        طلب السداد:{' '}
                        {openRequest
                          ? 'تم الإرسال للحسابات'
                          : paid
                            ? 'مدفوع'
                            : invoiceReady
                              ? 'بانتظار الإرسال'
                              : 'بانتظار الفاتورة'}
                      </p>
                    )}
                    <p>تاريخ السداد: {charge.paid_at ? formatShipmentDateTime(charge.paid_at) : '—'}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-red-700">لم يُضف هذا الرسم بعد</p>
                )}

                {canWrite && !paid && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!charge && canStoreCharge && addingCode !== code && (
                      <Button type="button" className="btn-primary btn-sm" onClick={() => setAddingCode(code)}>
                        <Plus className="h-4 w-4" />
                        إضافة الرسم والفاتورة
                      </Button>
                    )}
                    {company &&
                      charge &&
                      invoiceReady &&
                      !openRequest &&
                      canStorePaymentRequest && (
                        <Button
                          type="button"
                          className="btn-primary btn-sm"
                          disabled={creatingPayment}
                          onClick={() =>
                            createPayment(
                              { shipment_charge_id: charge.id },
                              {
                                onError: (error) =>
                                  setActionError(followUpMutationError(error, 'فشل إرسال طلب السداد')),
                              }
                            )
                          }
                        >
                          {creatingPayment ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                          إرسال طلب سداد للحسابات
                        </Button>
                      )}
                    {company && openRequest && canUpdatePaymentRequest && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={updatingPayment}
                        onClick={() =>
                          updatePayment(
                            { paymentRequestId: openRequest.id, data: { status: 'paid' } },
                            {
                              onError: (error) =>
                                setActionError(followUpMutationError(error, 'فشل تعليم الطلب مدفوعاً')),
                            }
                          )
                        }
                      >
                        تعليم مدفوع
                      </Button>
                    )}
                    {client && charge && canUpdateCharge && (
                      <Button
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={updatingCharge}
                        onClick={() =>
                          updateCharge(
                            { chargeId: charge.id, data: { payment_status: 'paid' } },
                            {
                              onError: (error) =>
                                setActionError(followUpMutationError(error, 'فشل تأكيد سداد العميل')),
                            }
                          )
                        }
                      >
                        تأكيد سداد العميل
                      </Button>
                    )}
                  </div>
                )}

                {company && charge && payments.filter((p) => p.shipment_charge_id === charge.id).length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {payments
                      .filter((p) => p.shipment_charge_id === charge.id)
                      .map((request) => (
                        <li key={request.id}>
                          طلب #{request.id}: {PAYMENT_REQUEST_STATUS_LABELS[request.status] ?? request.status}
                          {request.status === 'cancelled' ? ' — ملغي' : ''}
                        </li>
                      ))}
                  </ul>
                )}

                {client && charge && (
                  <p className="mt-2 text-xs text-sky-800">الفاتورة ستكون ظاهرة للعميل. لا يُرسل طلب سداد للحسابات.</p>
                )}

                {canWrite && canStoreCharge && addingCode === code && (
                  <div className="mt-3 space-y-2 rounded border border-white bg-white/80 p-3">
                    <div>
                      <Label>رقم الفاتورة *</Label>
                      <input
                        className="input mt-1 w-full"
                        value={invoiceNumber}
                        onChange={(e) => setInvoiceNumber(e.target.value)}
                      />
                      {fieldError(fieldErrors, 'invoice_number') && (
                        <p className="text-xs text-red-600">{fieldError(fieldErrors, 'invoice_number')}</p>
                      )}
                    </div>
                    <div>
                      <Label>الجهة المصدرة</Label>
                      <input
                        className="input mt-1 w-full"
                        value={issuerName}
                        onChange={(e) => setIssuerName(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>المبلغ</Label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="input mt-1 w-full"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                    </div>
                    {formError && <p className="text-sm text-red-600">{formError}</p>}
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" onClick={resetAddForm}>
                        إلغاء
                      </Button>
                      <Button type="button" className="btn-primary" disabled={creatingCharge} onClick={submitCharge}>
                        {creatingCharge ? <Loader2 className="h-4 w-4 animate-spin" /> : 'حفظ الرسم'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {actionError && (
        <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{actionError}</p>
      )}
    </section>
  )
}
