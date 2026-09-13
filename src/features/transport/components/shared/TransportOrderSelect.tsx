import { useCallback, useMemo, useState } from 'react'
import { useTransportOrder, useTransportOrders } from '../../hooks/useTransportOrders'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import { SearchableSelect } from './SearchableSelect'
import { TransportOrderStatusBadge } from '../orders/TransportOrderStatusBadge'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

interface TransportOrderSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  onOrderSelected?: (order: TransportOrder) => void
  disabled?: boolean
  /** When true, filters to orders eligible for trip creation (ready=true). */
  eligibleForTrip?: boolean
}

export function TransportOrderSelect({
  value,
  onChange,
  onOrderSelected,
  disabled,
  eligibleForTrip = false,
}: TransportOrderSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useTransportOrders({
    search: search || undefined,
    per_page: 50,
    page: 1,
    status: eligibleForTrip ? 'ready' : undefined,
  })
  const { data: selectedOrder } = useTransportOrder(value && value > 0 ? value : undefined)

  const orders = getPaginatedItems(data)
  const options = useMemo(
    () =>
      orders.map((order) => ({
        value: order.id,
        label: order.order_number,
        hint: [
          order.shipment?.transaction_number,
          order.client?.name,
          order.status_label,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    [orders]
  )

  const selectedFallback = useMemo(() => {
    if (!selectedOrder) return null
    return {
      value: selectedOrder.id,
      label: selectedOrder.order_number,
      hint: selectedOrder.client?.name ?? undefined,
    }
  }, [selectedOrder])

  const handleChange = useCallback(
    (nextValue: number | null) => {
      onChange(nextValue)
      const order = orders.find((item) => item.id === nextValue) ?? selectedOrder
      if (order && nextValue) {
        onOrderSelected?.(order)
      }
    },
    [onChange, onOrderSelected, orders, selectedOrder]
  )

  return (
    <div className="space-y-2">
      <SearchableSelect
        value={value}
        onChange={handleChange}
        options={options}
        onSearchChange={setSearch}
        isLoading={isLoading}
        disabled={disabled}
        placeholder={t('اختر أمر النقل')}
        emptyLabel={t('لا توجد أوامر نقل')}
        selectedFallback={selectedFallback}
        errorMessage={
          error ? `تعذر تحميل أوامر النقل — ${getErrorMessage(error)}` : undefined
        }
      />
      {selectedOrder && (
        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-md p-3 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span>{t('حالة الأمر:')}</span>
            <TransportOrderStatusBadge
              status={selectedOrder.status}
              label={selectedOrder.status_label}
            />
          </div>
          <p>
            
            {t('الشحنة:')}{' '}
            <span dir="ltr">{selectedOrder.shipment?.transaction_number ?? '—'}</span>
          </p>
          <p>{t('العميل:')} {selectedOrder.client?.name_ar ?? selectedOrder.client?.name ?? '—'}</p>
          <p>
            
            {t('نوع التنفيذ:')} {selectedOrder.execution_type_label ?? '—'}
          </p>
        </div>
      )}
    </div>
  )
}
