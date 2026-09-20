import { useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { ChargeTypeSelect } from '@/features/charge-types/components/ChargeTypeSelect'
import { ShipmentClearanceInvoiceCard } from '@/features/finance/components/ShipmentClearanceInvoiceCard'
import { ShipmentExtraServicesSection } from '@/features/finance/components/ShipmentExtraServicesTable'
import { ShipmentInvoicesSection } from '../invoices/ShipmentInvoicesSection'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { formatQty } from '../../utils/shipmentLabels'
import {
  useCreatePaymentRequest,
  useCreateShipmentCharge,
  useDeleteShipmentCharge,
  useShipmentCharges,
  useShipmentPaymentRequests,
  useUpdatePaymentRequest,
  useUpdateShipmentCharge,
} from '../../hooks/useClearanceWorkflow'
import {
  CHARGE_PAYMENT_STATUS_LABELS,
  CHARGE_PAYMENT_STATUSES,
  PAYMENT_REQUEST_STATUS_LABELS,
  PAYMENT_REQUEST_STATUSES,
  PAYMENT_RESPONSIBILITIES,
  PAYMENT_RESPONSIBILITY_LABELS,
} from '../../utils/clearanceWorkflowLabels'
import type {
  ChargePaymentStatus,
  PaymentRequestStatus,
  PaymentResponsibility,
} from '../../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface ShipmentChargesTabProps {
  shipmentId: number
  shipmentLabel?: string
  clientLabel?: string
}

export function ShipmentChargesTab({
  shipmentId,
  shipmentLabel,
  clientLabel,
}: ShipmentChargesTabProps) {
  const [chargeTypeId, setChargeTypeId] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [responsibility, setResponsibility] = useState<PaymentResponsibility>('company')
  const [notes, setNotes] = useState('')
  const [selectedChargeForPayment, setSelectedChargeForPayment] = useState<number | null>(
    null
  )

  const { data: chargesData, isLoading: chargesLoading } = useShipmentCharges(shipmentId)
  const { data: paymentsData, isLoading: paymentsLoading } =
    useShipmentPaymentRequests(shipmentId)
  const { mutate: createCharge, isPending: creatingCharge } =
    useCreateShipmentCharge(shipmentId)
  const { mutate: updateCharge } = useUpdateShipmentCharge(shipmentId)
  const { mutate: removeCharge } = useDeleteShipmentCharge(shipmentId)
  const { mutate: createPayment, isPending: creatingPayment } =
    useCreatePaymentRequest(shipmentId)
  const { mutate: updatePayment } = useUpdatePaymentRequest(shipmentId)

  const charges = getPaginatedItems(chargesData)
  const payments = getPaginatedItems(paymentsData)

  const handleAddCharge = () => {
    if (!chargeTypeId) return
    createCharge(
      {
        charge_type_id: chargeTypeId,
        payment_responsibility: responsibility,
        amount: amount ? Number(amount) : null,
        notes: notes || null,
      },
      {
        onSuccess: () => {
          setChargeTypeId(null)
          setAmount('')
          setNotes('')
        },
      }
    )
  }

  const handlePaymentRequest = () => {
    if (!selectedChargeForPayment) return
    createPayment(
      { shipment_charge_id: selectedChargeForPayment },
      { onSuccess: () => setSelectedChargeForPayment(null) }
    )
  }

  return (
    <div className="space-y-4">
      <ShipmentInvoicesSection shipmentId={shipmentId} />
      <ShipmentClearanceInvoiceCard
        shipmentId={shipmentId}
        shipmentLabel={shipmentLabel ?? `#${shipmentId}`}
        clientLabel={clientLabel}
      />

      <div className="card space-y-4 p-5">
        <h2 className="text-sm font-semibold text-slate-800">{t('رسوم الشحنة')}</h2>

        <Can permission="shipment-charges.store">
          <div className="grid grid-cols-1 items-end gap-3 border-b border-slate-100 pb-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <Label>{t('نوع الرسوم')}</Label>
              <ChargeTypeSelect value={chargeTypeId} onChange={setChargeTypeId} />
            </div>
            <div>
              <Label>{t('المبلغ')}</Label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input w-full mt-1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('المسؤول عن الدفع')}</Label>
              <select
                className="input w-full mt-1"
                value={responsibility}
                onChange={(e) =>
                  setResponsibility(e.target.value as PaymentResponsibility)
                }
              >
                {PAYMENT_RESPONSIBILITIES.map((r) => (
                  <option key={r} value={r}>
                    {t(PAYMENT_RESPONSIBILITY_LABELS[r])}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              className="btn-primary w-full sm:w-auto"
              disabled={!chargeTypeId || creatingCharge}
              onClick={handleAddCharge}
            >
              {creatingCharge ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              
              {t('إضافة')}
            </Button>
          </div>
        </Can>

        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">{t('النوع')}</th>
                  <th className="table-header-cell">{t('المبلغ')}</th>
                  <th className="table-header-cell">{t('المسؤول')}</th>
                  <th className="table-header-cell">{t('حالة الدفع')}</th>
                  <th className="table-header-cell">{t('ملاحظات')}</th>
                  <th className="table-header-cell w-28">{t('إجراءات')}</th>
                </tr>
              </thead>
              <tbody>
                {chargesLoading ? (
                  <TableSkeleton rows={3} cols={6} />
                ) : charges.length === 0 ? (
                  <EmptyState title={t('لا رسوم')} />
                ) : (
                  charges.map((charge) => (
                    <tr key={charge.id} className="table-row">
                      <td className="table-cell">
                        {charge.charge_type?.name_ar ?? `#${charge.charge_type_id}`}
                      </td>
                      <td className="table-cell">
                        {formatQty(charge.amount)} {charge.currency_code ?? 'SAR'}
                      </td>
                      <td className="table-cell">
                        {t(PAYMENT_RESPONSIBILITY_LABELS[charge.payment_responsibility])}
                      </td>
                      <td className="table-cell">
                        <Can
                          permission="shipment-charges.update"
                          fallback={
                            <span className="badge badge-secondary">
                              {t(CHARGE_PAYMENT_STATUS_LABELS[charge.payment_status])}
                            </span>
                          }
                        >
                          <select
                            className="input input-sm"
                            value={charge.payment_status}
                            onChange={(e) =>
                              updateCharge({
                                chargeId: charge.id,
                                data: {
                                  payment_status: e.target.value as ChargePaymentStatus,
                                },
                              })
                            }
                          >
                            {CHARGE_PAYMENT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {t(CHARGE_PAYMENT_STATUS_LABELS[s])}
                              </option>
                            ))}
                          </select>
                        </Can>
                      </td>
                      <td className="table-cell text-sm">{charge.notes ?? '—'}</td>
                      <td className="table-cell">
                        <Can permission="shipment-charges.destroy">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCharge(charge.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </Can>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="font-semibold text-slate-800">{t('طلبات الدفع')}</h2>

        <Can permission="payment-requests.store">
          <div className="flex flex-wrap gap-2 items-end border-b border-slate-100 pb-4">
            <div className="min-w-0 flex-1">
              <Label>{t('الرسوم')}</Label>
              <select
                className="input w-full mt-1"
                value={selectedChargeForPayment ?? ''}
                onChange={(e) =>
                  setSelectedChargeForPayment(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
              >
                <option value="">{t('— اختر رسوماً —')}</option>
                {charges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.charge_type?.name_ar ?? c.id} — {formatQty(c.amount)}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              className="btn-primary w-full sm:w-auto"
              disabled={!selectedChargeForPayment || creatingPayment}
              onClick={handlePaymentRequest}
            >
              {creatingPayment ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              
              {t('طلب دفع')}
            </Button>
          </div>
        </Can>

        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">{t('الرسوم')}</th>
                  <th className="table-header-cell">{t('الحالة')}</th>
                  <th className="table-header-cell">{t('طلب بواسطة')}</th>
                  <th className="table-header-cell">{t('التاريخ')}</th>
                  <th className="table-header-cell">{t('تحديث')}</th>
                </tr>
              </thead>
              <tbody>
                {paymentsLoading ? (
                  <TableSkeleton rows={2} cols={5} />
                ) : payments.length === 0 ? (
                  <EmptyState title={t('لا طلبات دفع')} />
                ) : (
                  payments.map((pr) => (
                    <tr key={pr.id} className="table-row">
                      <td className="table-cell">
                        {pr.shipment_charge?.charge_type?.name_ar ??
                          `#${pr.shipment_charge_id}`}
                      </td>
                      <td className="table-cell">
                        <Can
                          permission="payment-requests.update"
                          fallback={
                            <span className="badge badge-secondary">
                              {t(PAYMENT_REQUEST_STATUS_LABELS[pr.status])}
                            </span>
                          }
                        >
                          <select
                            className="input input-sm"
                            value={pr.status}
                            onChange={(e) =>
                              updatePayment({
                                paymentRequestId: pr.id,
                                data: { status: e.target.value as PaymentRequestStatus },
                              })
                            }
                          >
                            {PAYMENT_REQUEST_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {t(PAYMENT_REQUEST_STATUS_LABELS[s])}
                              </option>
                            ))}
                          </select>
                        </Can>
                      </td>
                      <td className="table-cell text-sm">
                        {pr.requested_by_user?.name ?? '—'}
                      </td>
                      <td className="table-cell text-sm">
                        {pr.requested_at
                          ? new Date(pr.requested_at).toLocaleDateString(getDateLocale())
                          : '—'}
                      </td>
                      <td className="table-cell text-sm">{pr.notes ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ShipmentExtraServicesSection shipmentId={shipmentId} />
    </div>
  )
}
