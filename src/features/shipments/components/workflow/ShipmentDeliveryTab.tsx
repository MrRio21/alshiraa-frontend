import { useEffect, useState } from 'react'
import { Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { AgentSelect } from '@/features/agents/components/AgentSelect'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  useCreateDeliveryDetails,
  useCreateDeliveryOrder,
  useDeleteDeliveryOrder,
  useShipmentDeliveryDetails,
  useShipmentDeliveryOrders,
  useUpdateDeliveryDetails,
  useUpdateDeliveryOrder,
} from '../../hooks/useClearanceWorkflow'
import {
  DELIVERY_ORDER_STATUS_LABELS,
  DELIVERY_ORDER_STATUSES,
} from '../../utils/clearanceWorkflowLabels'
import type { DeliveryOrderStatus } from '../../types/clearanceWorkflow.type'

interface ShipmentDeliveryTabProps {
  shipmentId: number
  seaContainer?: boolean
}

export function ShipmentDeliveryTab({
  shipmentId,
  seaContainer = false,
}: ShipmentDeliveryTabProps) {
  const { data: details, isLoading: detailsLoading } = useShipmentDeliveryDetails(shipmentId)
  const { data: ordersData, isLoading: ordersLoading } = useShipmentDeliveryOrders(shipmentId)
  const { mutate: createDetails, isPending: creatingDetails } =
    useCreateDeliveryDetails(shipmentId)
  const { mutate: updateDetails, isPending: updatingDetails } =
    useUpdateDeliveryDetails(shipmentId)
  const { mutate: createOrder, isPending: creatingOrder } = useCreateDeliveryOrder(shipmentId)
  const { mutate: updateOrder } = useUpdateDeliveryOrder(shipmentId)
  const { mutate: removeOrder } = useDeleteDeliveryOrder(shipmentId)

  const [form, setForm] = useState({
    delivery_city_id: null as number | null,
    pickup_city_id: null as number | null,
    recipient_name: '',
    recipient_phone: '',
    location_url: '',
    delivery_notes: '',
  })

  const [orderForm, setOrderForm] = useState({
    delivery_order_number: '',
    agent_id: null as number | null,
    status: 'not_started' as DeliveryOrderStatus,
    notes: '',
    container_return_email: '',
  })

  useEffect(() => {
    if (details) {
      setForm({
        delivery_city_id: details.delivery_city_id,
        pickup_city_id: details.pickup_city_id,
        recipient_name: details.recipient_name ?? '',
        recipient_phone: details.recipient_phone ?? '',
        location_url: details.location_url ?? '',
        delivery_notes: details.delivery_notes ?? '',
      })
    }
  }, [details])

  const orders = getPaginatedItems(ordersData)

  const saveDetails = () => {
    if (!form.recipient_phone.trim()) return
    if (!form.delivery_city_id && !form.location_url.trim()) return
    const payload = {
      delivery_city_id: form.delivery_city_id,
      pickup_city_id: form.pickup_city_id,
      recipient_name: form.recipient_name || null,
      recipient_phone: form.recipient_phone.trim(),
      location_url: form.location_url.trim() || null,
      delivery_notes: form.delivery_notes || null,
    }
    if (details?.id) updateDetails(payload)
    else createDetails(payload)
  }

  const addOrder = () => {
    createOrder(
      {
        delivery_order_number: orderForm.delivery_order_number || null,
        agent_id: orderForm.agent_id,
        status: orderForm.status,
        notes: orderForm.notes || null,
        container_return_email: orderForm.container_return_email || null,
      },
      {
        onSuccess: () =>
          setOrderForm({
            delivery_order_number: '',
            agent_id: null,
            status: 'not_started',
            notes: '',
            container_return_email: '',
          }),
      }
    )
  }

  if (detailsLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card p-6 space-y-4 max-w-3xl">
        <h2 className="font-semibold text-slate-800">بيانات التسليم</h2>
        <p className="text-xs text-slate-500">أدخل مدينة التسليم أو رابط موقع التسليم — يكفي أحدهما.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>مدينة التسليم</Label>
            <CitySelect
              value={form.delivery_city_id}
              onChange={(id) => setForm((f) => ({ ...f, delivery_city_id: id }))}
              allowEmpty
            />
          </div>
          <div>
            <Label>مدينة الاستلام</Label>
            <CitySelect
              value={form.pickup_city_id}
              onChange={(id) => setForm((f) => ({ ...f, pickup_city_id: id }))}
              allowEmpty
            />
          </div>
          <div>
            <Label>اسم المستلم</Label>
            <input
              className="input w-full mt-1"
              value={form.recipient_name}
              onChange={(e) => setForm((f) => ({ ...f, recipient_name: e.target.value }))}
            />
          </div>
          <div>
            <Label>هاتف المستلم *</Label>
            <input
              className="input w-full mt-1"
              value={form.recipient_phone}
              onChange={(e) => setForm((f) => ({ ...f, recipient_phone: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <Label>رابط موقع التسليم</Label>
            <input
              className="input w-full mt-1"
              value={form.location_url}
              onChange={(e) => setForm((f) => ({ ...f, location_url: e.target.value }))}
              placeholder="https://..."
            />
          </div>
          <div className="md:col-span-2">
            <Label>ملاحظات</Label>
            <textarea
              className="input w-full mt-1 min-h-[60px]"
              value={form.delivery_notes}
              onChange={(e) => setForm((f) => ({ ...f, delivery_notes: e.target.value }))}
            />
          </div>
        </div>
        <Can
          permission={
            details ? 'shipment-delivery-details.update' : 'shipment-delivery-details.store'
          }
        >
          <Button
            type="button"
            className="btn-primary"
            disabled={creatingDetails || updatingDetails}
            onClick={saveDetails}
          >
            {creatingDetails || updatingDetails ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            حفظ
          </Button>
        </Can>
      </div>

      {seaContainer ? (
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-800">أوامر التسليم</h2>
        <p className="text-xs text-slate-400">مطلوب للشحنات البحرية بالحاويات — الحالة Linked مهمة لجاهزية النقل.</p>

        <Can permission="shipment-delivery-orders.store">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-end border-b border-slate-100 pb-4">
            <div>
              <Label>رقم الأمر</Label>
              <input
                className="input w-full mt-1"
                value={orderForm.delivery_order_number}
                onChange={(e) =>
                  setOrderForm((f) => ({ ...f, delivery_order_number: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>الوكيل</Label>
              <AgentSelect
                value={orderForm.agent_id}
                onChange={(id) => setOrderForm((f) => ({ ...f, agent_id: id }))}
                allowEmpty
              />
            </div>
            <div>
              <Label>الحالة</Label>
              <select
                className="input w-full mt-1"
                value={orderForm.status}
                onChange={(e) =>
                  setOrderForm((f) => ({
                    ...f,
                    status: e.target.value as DeliveryOrderStatus,
                  }))
                }
              >
                {DELIVERY_ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {DELIVERY_ORDER_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>بريد إرجاع الحاوية</Label>
              <input
                className="input w-full mt-1"
                type="email"
                value={orderForm.container_return_email}
                onChange={(e) =>
                  setOrderForm((f) => ({ ...f, container_return_email: e.target.value }))
                }
              />
            </div>
            <Button
              type="button"
              className="btn-primary"
              disabled={creatingOrder}
              onClick={addOrder}
            >
              {creatingOrder ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              إضافة
            </Button>
          </div>
        </Can>

        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full" dir="rtl">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">الرقم</th>
                  <th className="table-header-cell">الوكيل</th>
                  <th className="table-header-cell">الحالة</th>
                  <th className="table-header-cell">بريد الإرجاع</th>
                  <th className="table-header-cell">تاريخ الربط</th>
                  <th className="table-header-cell w-28">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {ordersLoading ? (
                  <TableSkeleton rows={2} cols={6} />
                ) : orders.length === 0 ? (
                  <EmptyState title="لا أوامر تسليم" />
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="table-row">
                      <td className="table-cell">{order.delivery_order_number ?? '—'}</td>
                      <td className="table-cell">
                        {order.agent?.name_ar ?? order.agent?.name ?? '—'}
                      </td>
                      <td className="table-cell">
                        <Can
                          permission="shipment-delivery-orders.update"
                          fallback={
                            <span className="badge badge-secondary">
                              {DELIVERY_ORDER_STATUS_LABELS[order.status] ?? order.status}
                            </span>
                          }
                        >
                          <select
                            className="input input-sm"
                            value={order.status}
                            onChange={(e) =>
                              updateOrder({
                                orderId: order.id,
                                data: { status: e.target.value as DeliveryOrderStatus },
                              })
                            }
                          >
                            {DELIVERY_ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {DELIVERY_ORDER_STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        </Can>
                      </td>
                      <td className="table-cell">
                        <Can
                          permission="shipment-delivery-orders.update"
                          fallback={
                            <span className="text-sm">{order.container_return_email ?? '—'}</span>
                          }
                        >
                          <input
                            className="input input-sm"
                            type="email"
                            defaultValue={order.container_return_email ?? ''}
                            onBlur={(e) => {
                              const next = e.target.value.trim()
                              if (next === (order.container_return_email ?? '')) return
                              updateOrder({
                                orderId: order.id,
                                data: { container_return_email: next || null },
                              })
                            }}
                          />
                        </Can>
                      </td>
                      <td className="table-cell text-sm">
                        {order.linked_at
                          ? new Date(order.linked_at).toLocaleDateString('ar-SA')
                          : '—'}
                      </td>
                      <td className="table-cell">
                        <Can permission="shipment-delivery-orders.destroy">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeOrder(order.id)}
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
      ) : (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-800">أوامر التسليم</h2>
          <p className="text-sm text-slate-500 mt-2">
            أمر التسليم غير منطبق على الشحنات غير البحرية بالحاويات (جوي / سائب / أخرى).
          </p>
        </div>
      )}
    </div>
  )
}
