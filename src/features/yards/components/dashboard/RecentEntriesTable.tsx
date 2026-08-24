import { Link } from 'react-router-dom'
import { Printer, ClipboardList } from 'lucide-react'
import type { EntryBatchGroup } from '@/features/yard-entries/utils/groupEntriesByBatch'
import { entrySlotLabel } from '@/features/yard-entries/utils/groupEntriesByBatch'
import { usePrintReceiptStore } from '@/store/printReceiptStore'

export function RecentEntriesTable({ groups }: { groups: EntryBatchGroup[] }) {
  const openReceipt = usePrintReceiptStore((s) => s.openReceipt)

  const handlePrint = (group: EntryBatchGroup) => {
    const first = group.entries[0]
    openReceipt({
      entry_number: first.entry_number,
      external_reference: group.externalReference,
      displayReference: group.reference,
      batches: [
        {
          external_reference: group.reference,
          entries: group.entries.map((e) => ({
            entry_number: e.entry_number,
            yard_slot_code: entrySlotLabel(e),
          })),
        },
      ],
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
              <th className="table-header-cell">المرجع</th>
              <th className="table-header-cell">العميل</th>
              <th className="table-header-cell">الحاوية</th>
              <th className="table-header-cell">الوصف</th>
              <th className="table-header-cell text-center">عدد السجلات</th>
              <th className="table-header-cell">التاريخ</th>
              <th className="table-header-cell w-24">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {groups.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  لا توجد عمليات دخول حتى الآن
                </td>
              </tr>
            ) : (
              groups.map((group) => (
                <tr key={group.key} className="table-row">
                  <td className="table-cell">
                    <Link
                      to={
                        group.externalReference
                          ? '/yards/outbound'
                          : `/yard-entries/${group.entries[0].id}`
                      }
                      className="font-mono font-medium text-navy-700 hover:underline"
                      dir="ltr"
                    >
                      {group.reference}
                    </Link>
                  </td>
                  <td className="table-cell text-slate-600">{group.clientName}</td>
                  <td className="table-cell text-slate-600" dir="ltr">
                    {group.containerNumber || '—'}
                  </td>
                  <td className="table-cell text-slate-600 max-w-[160px] truncate">
                    {group.goodsDescription || '—'}
                  </td>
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
