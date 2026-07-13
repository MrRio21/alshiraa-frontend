import { Loader2 } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useShipmentDailyUpdateHistory } from '../hooks/useDailyUpdates'
import { ColoredBadge } from '@/features/shipments/components/ColoredBadge'
import {
  CUSTOMS_PAYMENT_STATUS_BADGES,
  DELIVERY_ORDER_STATUS_BADGES,
  formatDailyUpdateDate,
  resolveLookupName,
} from '../utils/dailyUpdateConstants'
import type { DailyUpdateDashboardItem } from '../types/dailyUpdate.type'

interface DailyUpdateHistorySheetProps {
  open: boolean
  row: DailyUpdateDashboardItem | null
  onClose: () => void
}

export function DailyUpdateHistorySheet({
  open,
  row,
  onClose,
}: DailyUpdateHistorySheetProps) {
  const shipmentId = row?.shipment_id
  const { data: history, isLoading, isError } = useShipmentDailyUpdateHistory(
    open ? shipmentId : undefined
  )

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="left" className="w-full max-w-lg overflow-y-auto p-0">
        <SheetHeader className="border-b border-slate-100 px-6 py-4">
          <SheetTitle>سجل تحديثات الشحنة</SheetTitle>
          {row && (
            <p className="text-sm text-slate-500">
              {row.transaction_number ?? row.bayan_number ?? `شحنة #${row.shipment_id}`}
            </p>
          )}
        </SheetHeader>

        <div className="space-y-4 p-6">
          {isLoading && (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              جاري تحميل السجل...
            </div>
          )}

          {isError && (
            <p className="text-center text-sm text-red-500">تعذّر تحميل سجل التحديثات</p>
          )}

          {!isLoading && !isError && history?.length === 0 && (
            <p className="text-center text-sm text-slate-500">
              لا توجد تحديثات مسجّلة لهذه الشحنة
            </p>
          )}

          {history?.map((entry) => {
            const customsCfg =
              entry.customs_payment_status != null
                ? CUSTOMS_PAYMENT_STATUS_BADGES[entry.customs_payment_status]
                : null
            const deliveryCfg = DELIVERY_ORDER_STATUS_BADGES[entry.delivery_order_status]

            return (
              <div
                key={entry.id}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    {formatDailyUpdateDate(entry.update_date)}
                  </span>
                  {entry.update_date_hijri && (
                    <span className="text-xs text-slate-500">{entry.update_date_hijri}</span>
                  )}
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">حالة الباخرة</dt>
                    <dd>{resolveLookupName(entry.vessel_status)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">حالة التخليص</dt>
                    <dd>{resolveLookupName(entry.clearance_status)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">الرسوم الجمركية</dt>
                    <dd>
                      {customsCfg ? (
                        <ColoredBadge {...customsCfg} />
                      ) : (
                        (entry.customs_payment_status_label ?? '—')
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">إذن التسليم</dt>
                    <dd>
                      {deliveryCfg ? (
                        <ColoredBadge {...deliveryCfg} />
                      ) : (
                        (entry.delivery_order_status_label ?? '—')
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">رسوم أرضيات</dt>
                    <dd>{entry.has_ground_rent ? 'يوجد' : '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">قيمة الأرضيات</dt>
                    <dd>
                      {entry.ground_rent_amount != null
                        ? entry.ground_rent_amount.toLocaleString('ar-SA')
                        : '—'}
                    </dd>
                  </div>
                  {entry.created_by_user && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">منشئ التحديث</dt>
                      <dd>{entry.created_by_user.name}</dd>
                    </div>
                  )}
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">ملاحظات</dt>
                    <dd className="text-slate-700">{entry.notes ?? '—'}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">تاريخ الإنشاء</dt>
                    <dd>{formatDailyUpdateDate(entry.created_at?.slice(0, 10))}</dd>
                  </div>
                </dl>
              </div>
            )
          })}
        </div>
      </SheetContent>
    </Sheet>
  )
}
