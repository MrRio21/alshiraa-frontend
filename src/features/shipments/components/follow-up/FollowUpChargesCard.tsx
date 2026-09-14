import { useRef, useState } from 'react'
import { Loader2, Paperclip, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useChargeTypes } from '@/features/charge-types/hooks/useChargeTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import {
  useShipmentCharges,
  useShipmentDocuments,
  useShipmentPaymentRequests,
} from '../../hooks/useClearanceWorkflow'
import {
  followUpMutationError,
  useFollowUpCreateCharge,
  useFollowUpCreatePaymentRequest,
  useFollowUpUpdateCharge,
  useFollowUpUploadChargeInvoice,
} from '../../hooks/useFollowUpMutations'
import { shipmentChargeService } from '../../api/clearanceWorkflowServices'
import { openShipmentDocumentFile } from '../../utils/openShipmentDocument'
import type { Shipment } from '../../types/shipment.type'
import type {
  ChargePaymentStatus,
  CreateShipmentChargeInput,
  PaymentResponsibility,
  ShipmentCharge,
} from '../../types/clearanceWorkflow.type'
import { chargePaymentStatusLabel, chargeTypeLabel } from '../../utils/followUpLabels'
import { PAYMENT_RESPONSIBILITY_LABELS } from '../../utils/clearanceWorkflowLabels'
import {
  chargeHasInvoice,
  findChargeByCode,
  isChargePaid,
  openPaymentRequestForCharge,
  requiredFollowUpChargeCodes,
  resolveChargeTypeId,
} from '../../utils/followUpWorkspace'
import {
  DELIVERY_ORDER_FEE_CODE,
  isDeliveryOrderInvoiceDocument,
} from '../../utils/representativeQueue'
import {
  isClientPaymentResponsibility,
  isCompanyPaymentResponsibility,
  normalizePaymentResponsibility,
} from '../../utils/paymentResponsibility'
import { t } from '@/i18n/t'

interface FollowUpChargesCardProps {
  shipment: Shipment
  canWrite: boolean
  canStoreCharge: boolean
  canUpdateCharge: boolean
  canStorePaymentRequest: boolean
  canUpdatePaymentRequest: boolean
}

function paymentBadgeClass(status: ChargePaymentStatus | undefined, missing: boolean): string {
  if (missing) return 'bg-amber-50 text-amber-800'
  if (status === 'paid') return 'bg-emerald-50 text-emerald-800'
  if (status === 'cancelled') return 'bg-slate-100 text-slate-500'
  if (status === 'payment_requested') return 'bg-amber-50 text-amber-800'
  return 'bg-rose-50 text-rose-800'
}

function followUpChargeCreatePayload(
  chargeTypeId: number,
  responsibility: PaymentResponsibility | null
): CreateShipmentChargeInput {
  return {
    charge_type_id: chargeTypeId,
    ...(responsibility ? { payment_responsibility: responsibility } : {}),
  }
}

export function FollowUpChargesCard({
  shipment,
  canWrite,
  canStoreCharge,
  canUpdateCharge,
  canStorePaymentRequest,
}: FollowUpChargesCardProps) {
  const company = isCompanyPaymentResponsibility(shipment)
  const client = isClientPaymentResponsibility(shipment)
  const codes = requiredFollowUpChargeCodes(shipment)
  const hasManageAttachment = useAuthStore((state) =>
    state.hasPermission('shipment-charges.manage-attachments')
  )
  const { data: chargesData, isLoading: chargesLoading } = useShipmentCharges(shipment.id)
  const { data: documentsData } = useShipmentDocuments(shipment.id)
  const { data: paymentsData } = useShipmentPaymentRequests(shipment.id, company)
  const { data: chargeTypesData, isFetched: chargeTypesFetched } = useChargeTypes({
    per_page: 200,
    status: 'active',
  })
  const { mutate: createCharge, isPending: creatingCharge } = useFollowUpCreateCharge(shipment.id)
  const { mutate: updateCharge, isPending: updatingCharge } = useFollowUpUpdateCharge(shipment.id)
  const { mutate: uploadInvoice, isPending: uploading } = useFollowUpUploadChargeInvoice(shipment.id)
  const { mutate: createPayment, isPending: creatingPayment } = useFollowUpCreatePaymentRequest(shipment.id)

  const charges = getPaginatedItems(chargesData)
  const documents = getPaginatedItems(documentsData)
  const representativeDoInvoice = documents.find(isDeliveryOrderInvoiceDocument)
  const payments = company ? getPaginatedItems(paymentsData) : []
  const chargeTypes = getPaginatedItems(chargeTypesData)
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const [busyCode, setBusyCode] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const responsibility =
    normalizePaymentResponsibility(shipment.payment_responsibility) ??
    (company ? 'company' : client ? 'client' : null)

  const ensureCharge = (code: string, onReady: (charge: ShipmentCharge) => void) => {
    setActionError(null)
    const existing = findChargeByCode(charges, code)
    if (existing) {
      onReady(existing)
      return
    }
    const chargeTypeId = resolveChargeTypeId(chargeTypes, code)
    if (!chargeTypeId) {
      if (!chargeTypesFetched) return
      setActionError(t('نوع الرسم غير موجود في البيانات الأساسية'))
      return
    }
    setBusyCode(code)
    createCharge(followUpChargeCreatePayload(chargeTypeId, responsibility), {
      onSuccess: (created) => {
        setBusyCode(null)
        onReady(created)
      },
      onError: (error) => {
        setBusyCode(null)
        setActionError(followUpMutationError(error, t('فشل تسجيل الرسم')))
      },
    })
  }

  const attachInvoice = (code: string, file: File | undefined) => {
    if (!file) return
    const existing = findChargeByCode(charges, code)
    if (client && !existing) {
      setActionError(t('سجّل الرسم أولاً، ثم يمكن إرفاق الفاتورة اختياريًا'))
      return
    }
    ensureCharge(code, (charge) => {
      setBusyCode(code)
      uploadInvoice(
        { chargeId: charge.id, file },
        {
          onSettled: () => setBusyCode(null),
          onError: (error) => setActionError(followUpMutationError(error, t('فشل إرفاق الفاتورة'))),
        }
      )
    })
  }

  return (
    <section className="card space-y-3 p-4">
      <div>
        <h2 className="font-semibold text-slate-800">{t('الرسوم المطلوبة')}</h2>
        {company && (
          <p className="mt-1 text-sm text-slate-600">{t('سداد الشركة: فاتورة ثم طلب للحسابات ثم السداد')}</p>
        )}
        {client && (
          <p className="mt-1 text-sm text-slate-600">
            
            {t('سداد العميل: أضف الرسم فقط. إرفاق الفاتورة وتعليم السداد اختياريان ولا يمنعان النقل')}
          </p>
        )}
      </div>

      {chargesLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      ) : (
        <ul className="space-y-2">
          {codes.map((code) => {
            const charge = findChargeByCode(charges, code)
            const paid = isChargePaid(charge)
            const cancelled = charge?.payment_status === 'cancelled'
            const openRequest = charge ? openPaymentRequestForCharge(payments, charge.id) : undefined
            const invoiceFromRepresentative =
              code === DELIVERY_ORDER_FEE_CODE && Boolean(representativeDoInvoice)
            const invoiceReady = chargeHasInvoice(charge) || invoiceFromRepresentative
            const label = chargeTypeLabel(code, charge?.charge_type?.name_ar)
            const whoPays =
              (charge ? t(PAYMENT_RESPONSIBILITY_LABELS[charge.payment_responsibility]) : null) ??
              shipment.payment_responsibility_label ??
              (client ? t('العميل') : company ? t('الشركة') : '—')
            const statusLabel = !charge
              ? t('غير مسجّل')
              : chargePaymentStatusLabel(charge.payment_status)
            const busy = busyCode === code

            return (
              <li key={code} className="rounded-md border border-slate-200 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800">{label}</p>
                    <p className="text-xs text-slate-500">{t('المسؤول عن السداد:')} {whoPays}</p>
                    {(charge || invoiceFromRepresentative) && (
                      <p className="mt-1 text-xs text-slate-500">
                        {code === DELIVERY_ORDER_FEE_CODE && invoiceReady
                          ? t('فاتورة مرفقة من أذونات التسليم — غيّر حالة السداد من هنا')
                          : invoiceReady
                            ? t('تم إرفاق الفاتورة')
                            : client
                              ? t('فاتورة اختيارية — لم تُرفق')
                              : t('لا توجد فاتورة')}
                      </p>
                    )}
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${paymentBadgeClass(charge?.payment_status, !charge)}`}
                  >
                    {statusLabel}
                  </span>
                </div>

                <input
                  ref={(el) => {
                    fileRefs.current[code] = el
                  }}
                  type="file"
                  className="hidden"
                  accept="application/pdf,image/*"
                  onChange={(e) => {
                    attachInvoice(code, e.target.files?.[0])
                    e.currentTarget.value = ''
                  }}
                />

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {canWrite && canStoreCharge && !charge && (
                    <Button
                      type="button"
                      className="btn-primary btn-sm"
                      disabled={busy}
                      onClick={() => ensureCharge(code, () => undefined)}
                    >
                      {busy && creatingCharge ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      
                      {t('إضافة الرسم')}
                    </Button>
                  )}
                  {canWrite && hasManageAttachment && (company || charge) && (
                    <Button
                      type="button"
                      variant={client ? 'outline' : 'default'}
                      className={client ? 'btn-sm' : 'btn-primary btn-sm'}
                      disabled={busy}
                      onClick={() => fileRefs.current[code]?.click()}
                    >
                      {busy && uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Paperclip className="h-4 w-4" />
                      )}
                      
                      {t('إرفاق فاتورة')}
                    </Button>
                  )}
                  {invoiceReady && (charge || representativeDoInvoice) && (
                    <Button
                      type="button"
                      variant="outline"
                      className="btn-sm"
                      onClick={() => {
                        if (charge && chargeHasInvoice(charge)) {
                          shipmentChargeService
                            .downloadInvoice(shipment.id, charge.id)
                            .then((blob) => {
                              const url = URL.createObjectURL(blob)
                              window.open(url, '_blank', 'noopener')
                            })
                            .catch((error) =>
                              setActionError(followUpMutationError(error, t('تعذر عرض الفاتورة')))
                            )
                          return
                        }
                        if (representativeDoInvoice?.id) {
                          openShipmentDocumentFile({
                            shipmentId: shipment.id,
                            documentId: representativeDoInvoice.id,
                          }).catch((error) =>
                            setActionError(followUpMutationError(error, t('تعذر عرض الفاتورة')))
                          )
                        }
                      }}
                    >
                      
                      {t('عرض الفاتورة')}
                    </Button>
                  )}
                  {canWrite &&
                    company &&
                    charge &&
                    invoiceReady &&
                    !paid &&
                    !openRequest &&
                    canStorePaymentRequest && (
                      <Button
                        type="button"
                        variant="outline"
                        className="btn-sm"
                        disabled={creatingPayment}
                        onClick={() =>
                          createPayment(
                            { shipment_charge_id: charge.id },
                            {
                              onError: (error) =>
                                setActionError(followUpMutationError(error, t('فشل إرسال طلب السداد'))),
                            }
                          )
                        }
                      >
                        
                        {t('إرسال طلب سداد للحسابات')}
                      </Button>
                    )}
                  {company && openRequest && !paid && (
                    <span className="self-center text-xs text-amber-800">{t('بانتظار الحسابات')}</span>
                  )}
                  {canWrite &&
                    canUpdateCharge &&
                    !cancelled &&
                    code === DELIVERY_ORDER_FEE_CODE &&
                    (charge || (invoiceFromRepresentative && canStoreCharge)) && (
                      <Button
                        type="button"
                        className={paid ? 'btn-sm' : 'btn-primary btn-sm'}
                        variant={paid ? 'outline' : 'default'}
                        disabled={(updatingCharge || creatingCharge) && busyCode === code}
                        onClick={() => {
                          const nextStatus = paid ? 'pending' : 'paid'
                          const applyStatus = (chargeId: number) => {
                            setBusyCode(code)
                            updateCharge(
                              {
                                chargeId,
                                data: { payment_status: nextStatus },
                              },
                              {
                                onSettled: () => setBusyCode(null),
                                onError: (error) =>
                                  setActionError(
                                    followUpMutationError(error, t('فشل تحديث حالة سداد إذن التسليم'))
                                  ),
                              }
                            )
                          }
                          if (charge) {
                            applyStatus(charge.id)
                            return
                          }
                          ensureCharge(code, (created) => applyStatus(created.id))
                        }}
                      >
                        {(updatingCharge || creatingCharge) && busyCode === code ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : null}
                        {paid ? t('تعليم كغير مسدد') : t('تعليم كمسدد')}
                      </Button>
                    )}
                  {canWrite && client && charge && !paid && !cancelled && canUpdateCharge && code !== DELIVERY_ORDER_FEE_CODE && (
                    <Button
                      type="button"
                      className="btn-primary btn-sm"
                      disabled={updatingCharge && busyCode === code}
                      onClick={() => {
                        setBusyCode(code)
                        updateCharge(
                          { chargeId: charge.id, data: { payment_status: 'paid' } },
                          {
                            onSettled: () => setBusyCode(null),
                            onError: (error) =>
                              setActionError(followUpMutationError(error, t('فشل تأكيد سداد العميل'))),
                          }
                        )
                      }}
                    >
                      {updatingCharge && busyCode === code ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      
                      {t('تعليم كمسدد')}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {actionError && (
        <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">{actionError}</p>
      )}
    </section>
  )
}
