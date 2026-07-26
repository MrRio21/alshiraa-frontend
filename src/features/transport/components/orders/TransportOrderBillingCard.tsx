import { Loader2 } from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getErrorMessage } from '@/lib/axios'
import { useTransportOrderBillingSummary } from '../../hooks/useTransportOrders'
import {
  billingSummaryIsReady,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import { getBillingBlockerLabel } from '../../constants/transportOrder.constants'
import { TransportBillingStatusBadge } from './TransportOrderStatusBadge'
import type { TransportOrder } from '../../types/transportOrder.type'

interface TransportOrderBillingCardProps {
  order: TransportOrder
}

export function TransportOrderBillingCard({ order }: TransportOrderBillingCardProps) {
  const { data: summary, isLoading, error } = useTransportOrderBillingSummary(order.id)

  if (isLoading) {
    return (
      <div className="card p-6 flex items-center justify-center min-h-[180px]">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-6">
        <p className="text-sm text-red-500">تعذر تحميل ملخص الفوترة</p>
        <p className="text-xs text-slate-500 mt-1">{getErrorMessage(error)}</p>
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="card p-6">
        <p className="text-sm text-slate-500">ملخص الفوترة غير متاح</p>
      </div>
    )
  }

  const currency = order.currency_code ?? 'SAR'

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-semibold text-slate-800">ملخص الفوترة</h2>
          <p className="text-xs text-slate-500 mt-1">قيم محسوبة من الخادم — للقراءة فقط</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <TransportBillingStatusBadge
            status={order.billing_status}
            label={order.billing_status_label}
          />
          <StatusBadge
            variant={billingSummaryIsReady(summary) ? 'success' : 'warning'}
            label={billingSummaryIsReady(summary) ? 'جاهز للفوترة' : 'غير جاهز للفوترة'}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <BillingRow
          label="سعر العميل"
          value={formatTransportMoney(summary.customer_price, currency)}
        />
        <BillingRow
          label="إجمالي تكلفة النقل"
          value={formatTransportMoney(summary.total_transport_cost, currency)}
        />
        <BillingRow label="الهامش" value={formatTransportMoney(summary.margin, currency)} />
        <BillingRow label="الرحلات النشطة" value={String(summary.active_trip_count)} />
        <BillingRow label="مصروفات معلّقة" value={String(summary.pending_expense_count)} />
        <BillingRow
          label="POD مسجّل / مطلوب"
          value={`${summary.pod_state.pods_recorded} / ${summary.pod_state.pod_required_delivered_trips}`}
        />
        <BillingRow
          label="PDF POD مُولَّد"
          value={String(summary.pod_state.pdfs_generated)}
        />
      </div>

      {summary.blockers.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-900 mb-2">أسباب منع الجاهزية</p>
          <ul className="space-y-1 text-sm text-amber-800">
            {summary.blockers.map((blocker) => (
              <li key={blocker} className="break-words">
                • {getBillingBlockerLabel(blocker)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function BillingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800" dir="ltr">
        {value}
      </span>
    </div>
  )
}
