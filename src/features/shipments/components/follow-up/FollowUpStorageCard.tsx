import { useEffect, useRef, useState } from 'react'
import { Loader2, Paperclip } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useChargeTypes } from '@/features/charge-types/hooks/useChargeTypes'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { getValidationErrors } from '@/lib/axios'
import { useShipmentCharges, useShipmentPaymentRequests } from '../../hooks/useClearanceWorkflow'
import {
  followUpMutationError,
  useFollowUpCreateCharge,
  useFollowUpCreatePaymentRequest,
  useFollowUpUpdateCharge,
  useFollowUpUpdateOperational,
  useFollowUpUploadChargeInvoice,
} from '../../hooks/useFollowUpMutations'
import { shipmentChargeService } from '../../api/clearanceWorkflowServices'
import type { Shipment } from '../../types/shipment.type'
import type { ShipmentFollowUp } from '../../types/followUp.type'
import type { ChargePaymentStatus, ShipmentCharge } from '../../types/clearanceWorkflow.type'
import { chargePaymentStatusLabel } from '../../utils/followUpLabels'
import {
  chargeHasInvoice,
  fieldError,
  findChargeByCode,
  isChargePaid,
  openPaymentRequestForCharge,
  resolveChargeTypeId,
  toDateInputValue,
} from '../../utils/followUpWorkspace'
import {
  isClientPaymentResponsibility,
  isCompanyPaymentResponsibility,
  normalizePaymentResponsibility,
} from '../../utils/paymentResponsibility'
import { t } from '@/i18n/t'

interface FollowUpStorageCardProps {
  shipment: Shipment
  followUp: ShipmentFollowUp | undefined
  canWriteOperational: boolean
  canStoreCharge: boolean
  canUpdateCharge: boolean
  canStorePaymentRequest: boolean
}

function paymentBadgeClass(status: ChargePaymentStatus | undefined): string {
  if (status === 'paid') return 'bg-emerald-50 text-emerald-800'
  if (status === 'cancelled') return 'bg-slate-100 text-slate-500'
  if (status === 'payment_requested') return 'bg-amber-50 text-amber-800'
  return 'bg-rose-50 text-rose-800'
}

export function FollowUpStorageCard({
  shipment,
  followUp,
  canWriteOperational,
  canStoreCharge,
  canUpdateCharge,
  canStorePaymentRequest,
}: FollowUpStorageCardProps) {
  const company = isCompanyPaymentResponsibility(shipment)
  const client = isClientPaymentResponsibility(shipment)
  const hasManageAttachment = useAuthStore((state) =>
    state.hasPermission('shipment-charges.manage-attachments')
  )
  const { data: chargesData } = useShipmentCharges(shipment.id)
  const { data: paymentsData } = useShipmentPaymentRequests(shipment.id, company)
  const { data: chargeTypesData, isFetched: chargeTypesFetched } = useChargeTypes({
    per_page: 200,
    status: 'active',
  })
  const { mutate: saveFollowUp, isPending: saving } = useFollowUpUpdateOperational(shipment.id)
  const { mutate: createCharge, isPending: creatingCharge } = useFollowUpCreateCharge(shipment.id)
  const { mutate: updateCharge, isPending: updatingCharge } = useFollowUpUpdateCharge(shipment.id)
  const { mutate: uploadInvoice, isPending: uploading } = useFollowUpUploadChargeInvoice(shipment.id)
  const { mutate: createPayment, isPending: creatingPayment } = useFollowUpCreatePaymentRequest(shipment.id)
  const fileRef = useRef<HTMLInputElement>(null)

  const charges = getPaginatedItems(chargesData)
  const payments = company ? getPaginatedItems(paymentsData) : []
  const chargeTypes = getPaginatedItems(chargeTypesData)
  const storageCharge = findChargeByCode(charges, 'storage_fee')
  const [enabled, setEnabled] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)

  useEffect(() => {
    setEnabled(Boolean(followUp?.has_storage_fees))
    setStartDate(toDateInputValue(followUp?.storage_start_date))
  }, [followUp?.has_storage_fees, followUp?.storage_start_date])

  const persistStorage = (nextEnabled: boolean, nextDate: string) => {
    setError(null)
    setFieldErrors(null)
    if (nextEnabled && !nextDate.trim()) {
      setError(t('تاريخ بداية الأرضيات مطلوب.'))
      return
    }
    saveFollowUp(
      nextEnabled
        ? { has_storage_fees: true, storage_start_date: nextDate }
        : { has_storage_fees: false },
      {
        onError: (err) => {
          setFieldErrors(getValidationErrors(err))
          setError(followUpMutationError(err, t('فشل تحديث الأرضيات')))
        },
      }
    )
  }

  const ensureStorageCharge = (onReady: (charge: ShipmentCharge) => void) => {
    if (storageCharge) {
      onReady(storageCharge)
      return
    }
    const chargeTypeId = resolveChargeTypeId(chargeTypes, 'storage_fee')
    if (!chargeTypeId) {
      if (!chargeTypesFetched) return
      setError(t('نوع رسم الأرضيات غير موجود في البيانات الأساسية'))
      return
    }
    const responsibility = normalizePaymentResponsibility(shipment.payment_responsibility)
    createCharge(
      {
        charge_type_id: chargeTypeId,
        ...(responsibility ? { payment_responsibility: responsibility } : {}),
      },
      {
        onSuccess: (created) => onReady(created),
        onError: (err) => setError(followUpMutationError(err, t('فشل تسجيل رسم الأرضيات'))),
      }
    )
  }

  const onPickInvoice = (file: File | undefined) => {
    if (!file) return
    if (client && !storageCharge) {
      setError(t('سجّل رسم الأرضيات أولاً، ثم يمكن إرفاق الفاتورة اختياريًا'))
      return
    }
    ensureStorageCharge((charge) =>
      uploadInvoice(
        { chargeId: charge.id, file },
        { onError: (err) => setError(followUpMutationError(err, t('فشل إرفاق فاتورة الأرضيات'))) }
      )
    )
  }

  const invoiceReady = chargeHasInvoice(storageCharge)
  const paid = isChargePaid(storageCharge)
  const openRequest = storageCharge ? openPaymentRequestForCharge(payments, storageCharge.id) : undefined

  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-semibold text-slate-800">{t('الأرضيات')}</h2>
      <div>
        <Label>{t('هل على الشحنة أرضيات؟')}</Label>
        <div className="mt-1 flex gap-2">
          <Button
            type="button"
            variant={enabled ? 'default' : 'outline'}
            className={enabled ? 'btn-primary' : ''}
            disabled={!canWriteOperational || saving}
            onClick={() => setEnabled(true)}
          >
            
            {t('نعم')}
          </Button>
          <Button
            type="button"
            variant={!enabled ? 'default' : 'outline'}
            className={!enabled ? 'btn-primary' : ''}
            disabled={!canWriteOperational || saving}
            onClick={() => {
              setEnabled(false)
              setStartDate('')
              persistStorage(false, '')
            }}
          >
            
            {t('لا')}
          </Button>
        </div>
      </div>

      {enabled && (
        <div className="space-y-3">
          <div>
            <Label>{t('تاريخ بداية الأرضيات *')}</Label>
            <input
              type="date"
              className="input mt-1 w-full py-2"
              value={startDate}
              disabled={!canWriteOperational || saving}
              onChange={(e) => setStartDate(e.target.value)}
              onBlur={() => {
                if (canWriteOperational && startDate) persistStorage(true, startDate)
              }}
            />
            {fieldError(fieldErrors, 'storage_start_date') && (
              <p className="mt-1 text-xs text-red-600">{t('تاريخ بداية الأرضيات مطلوب.')}</p>
            )}
          </div>

          <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {client ? t('رسم الأرضيات') : t('فاتورة الأرضيات')}
                </p>
                {storageCharge && (
                  <p className="text-xs text-slate-500">
                    {invoiceReady
                      ? t('تم إرفاق الفاتورة')
                      : client
                        ? t('فاتورة اختيارية — لم تُرفق')
                        : t('لا توجد فاتورة')}
                  </p>
                )}
              </div>
              {storageCharge && (
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${paymentBadgeClass(storageCharge.payment_status)}`}
                >
                  {chargePaymentStatusLabel(storageCharge.payment_status)}
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept="application/pdf,image/*"
              onChange={(e) => {
                onPickInvoice(e.target.files?.[0])
                e.currentTarget.value = ''
              }}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {canWriteOperational && canStoreCharge && !storageCharge && (
                <Button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={creatingCharge}
                  onClick={() => ensureStorageCharge(() => undefined)}
                >
                  {creatingCharge ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  
                  {t('إضافة الرسم')}
                </Button>
              )}
              {canWriteOperational && hasManageAttachment && (company || storageCharge) && (
                <Button
                  type="button"
                  variant={client ? 'outline' : 'default'}
                  className={client ? 'btn-sm' : 'btn-primary btn-sm'}
                  disabled={creatingCharge || uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading || creatingCharge ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                  
                  {t('إرفاق فاتورة')}
                </Button>
              )}
              {invoiceReady && storageCharge && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    shipmentChargeService
                      .downloadInvoice(shipment.id, storageCharge.id)
                      .then((blob) => {
                        const url = URL.createObjectURL(blob)
                        window.open(url, '_blank', 'noopener')
                      })
                      .catch((err) => setError(followUpMutationError(err, t('تعذر عرض الفاتورة'))))
                  }
                >
                  
                  {t('عرض الفاتورة')}
                </Button>
              )}
              {canWriteOperational &&
                company &&
                storageCharge &&
                invoiceReady &&
                !paid &&
                !openRequest &&
                canStorePaymentRequest && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={creatingPayment}
                    onClick={() =>
                      createPayment(
                        { shipment_charge_id: storageCharge.id },
                        { onError: (err) => setError(followUpMutationError(err, t('فشل إرسال طلب السداد'))) }
                      )
                    }
                  >
                    
                    {t('إرسال للحسابات')}
                  </Button>
                )}
              {canWriteOperational &&
                client &&
                storageCharge &&
                !paid &&
                storageCharge.payment_status !== 'cancelled' &&
                canUpdateCharge && (
                <Button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={updatingCharge}
                  onClick={() =>
                    updateCharge(
                      { chargeId: storageCharge.id, data: { payment_status: 'paid' } },
                      { onError: (err) => setError(followUpMutationError(err, t('فشل تأكيد السداد'))) }
                    )
                  }
                >
                  
                  {t('تعليم كمسدد')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  )
}
