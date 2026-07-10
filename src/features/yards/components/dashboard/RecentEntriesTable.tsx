import { Link } from 'react-router-dom'
import { Printer, ClipboardList } from 'lucide-react'
import type { EntryBatchGroup } from '@/features/yard-entries/utils/groupEntriesByBatch'
import { entrySlotLabel } from '@/features/yard-entries/utils/groupEntriesByBatch'
import { ENTRY_STATUS_LABELS, type YardEntryStatus } from '@/features/yard-entries/types/yardEntry.type'
import { usePrintReceiptStore } from '@/store/printReceiptStore'

export function RecentEntriesTable({ groups }: { groups: EntryBatchGroup[] }) {
  const openReceipt = usePrintReceiptStore((s) => s.openReceipt)

  const handlePrint = (group: EntryBatchGroup) => {
    openReceipt({
      reference: group.reference,
      clientName: group.clientName,
      driverName: group.driverName,
      driverPhone: group.driverPhone,
      vehiclePlate: group.vehiclePlate,
      containerNumber: group.containerNumber,
      goodsDescription: group.goodsDescription,
      date: group.latestDate,
      entries: group.entries.map((e) => ({
        entry_reference_number: e.entry_reference_number,
        yard_slot_number: entrySlotLabel(e),
        packages_count: e.packages_count,
        status_label: ENTRY_STATUS_LABELS[e.status as YardEntryStatus],
      })),
      financials: group.entries
        .filter((e) => e.exit)
        .map((e) => ({
          entry_reference_number: e.entry_reference_number,
          storage_fees: e.exit!.storage_fees,
          handling_fees: e.exit!.handling_fees,
          extra_fees: e.exit!.extra_fees,
          total_amount: e.exit!.total_amount,
        })),
    })
  }

  return (
    <div className="card overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <ClipboardList className="h-5 w-5 text-navy-700" />
        <h2 className="font-semibold text-slate-800">أحدث عمليات الإدخال</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" dir="rtl">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">البوليصة</th>
              <th className="table-header-cell">العميل</th>
              <th className="table-header-cell">الحاوية</th>
              <th className="table-header-cell">الوصف</th>
              <th className="table-header-cell">الوزن</th>
              <th className="table-header-cell">السائق</th>
              <th className="table-header-cell text-center">عدد الطلبيات</th>
              <th className="table-header-cell">التاريخ</th>
              <th className="table-header-cell w-24">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {groups.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-400">
                  لا توجد عمليات دخول حتى الآن
                </td>
              </tr>
            ) : (
              groups.map((group) => (
                <tr key={group.key} className="table-row">
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <Link
                        to={
                          group.batchReference
                            ? '/yards/outbound'
                            : `/yard-entries/${group.entries[0].id}`
                        }
                        className="font-mono font-medium text-navy-700 hover:underline"
                        dir="ltr"
                      >
                        {group.reference}
                      </Link>
                      {group.isHazardous && (
                        <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">
                          خطرة
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="table-cell text-slate-600">{group.clientName}</td>
                  <td className="table-cell text-slate-600" dir="ltr">
                    {group.containerNumber || '—'}
                  </td>
                  <td className="table-cell text-slate-600 max-w-[160px] truncate">
                    {group.goodsDescription || '—'}
                  </td>
                  <td className="table-cell text-slate-600">
                    {group.entries[0]?.weight_kg != null ? `${group.entries[0].weight_kg} كجم` : '—'}
                  </td>
                  <td className="table-cell text-slate-600">{group.driverName || '—'}</td>
                  <td className="table-cell text-center">
                    <span className="font-medium text-navy-700">{group.entries.length}</span>
                  </td>
                  <td className="table-cell text-sm text-slate-500" dir="ltr">
                    {new Date(group.latestDate).toLocaleDateString('ar-SA')}
                  </td>
                  <td className="table-cell">
                    <button
                      type="button"
                      onClick={() => handlePrint(group)}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                      title="طباعة العقد"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
