import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  ChevronLeft,
  Printer,
  LogOut,
  Truck,
  Package,
  AlertTriangle,
  X,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYardEntries } from '../hooks/useYardEntries'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePrintReceiptStore } from '@/store/printReceiptStore'
import { useYardServiceRates } from '@/features/yard-service-rates/hooks/useYardServiceRates'
import { SERVICE_KEY } from '@/features/yard-service-rates/types/yardServiceRate.type'
import {
  groupEntriesByBatch,
  estimateDaysSince,
  entrySlotLabel,
  type EntryBatchGroup,
} from '../utils/groupEntriesByBatch'
import { ENTRY_STATUS_LABELS, ENTRY_STATUS_COLORS, type YardEntryStatus } from '../types/yardEntry.type'
import { YardOutboundExitModal } from './YardOutboundExitModal'

export function YardOutboundPage() {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [exitModalOpen, setExitModalOpen] = useState(false)

  const openReceipt = usePrintReceiptStore((s) => s.openReceipt)

  const { data, isLoading, error } = useYardEntries({
    per_page: 200,
    sort_by: 'entry_date',
    sort_dir: 'desc',
  })
  const entries = getPaginatedItems(data)

  const { data: ratesData } = useYardServiceRates({ per_page: 200 })
  const rates = getPaginatedItems(ratesData)
  const dailyStorageRate = rates.find((r) => r.service_key === SERVICE_KEY.DAILY_STORAGE)
  const handlingRate = rates.find((r) => r.service_key === SERVICE_KEY.HANDLING)
  const wrappingRate = rates.find((r) => r.service_key === SERVICE_KEY.WRAPPING)

  const allGroups = useMemo(() => groupEntriesByBatch(entries), [entries])

  const matchesSearch = (group: EntryBatchGroup) => {
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return (
      group.reference.toLowerCase().includes(q) ||
      (group.containerNumber?.toLowerCase().includes(q) ?? false) ||
      group.clientName.toLowerCase().includes(q)
    )
  }

  const activeGroups = allGroups.filter((g) => g.hasActive && matchesSearch(g))
  const archiveGroups = allGroups.filter((g) => g.allExited && matchesSearch(g))

  const entryById = useMemo(() => {
    const map = new Map<number, (typeof entries)[number]>()
    for (const e of entries) map.set(e.id, e)
    return map
  }, [entries])

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const selectedEntries = Array.from(selectedIds)
    .map((id) => entryById.get(id))
    .filter((e): e is NonNullable<typeof e> => !!e)

  const preview = selectedEntries.reduce(
    (acc, entry) => {
      const days = estimateDaysSince(entry.entry_date)
      const dailyRate = entry.price ?? dailyStorageRate?.amount ?? 0
      const storage = days * dailyRate
      const handling = handlingRate?.amount ?? 0
      const wrapping = wrappingRate?.amount ?? 0
      return {
        storage: acc.storage + storage,
        handling: acc.handling + handling,
        wrapping: acc.wrapping + wrapping,
        total: acc.total + storage + handling + wrapping,
      }
    },
    { storage: 0, handling: 0, wrapping: 0, total: 0 }
  )

  const handleExitDone = ({ succeededIds }: { succeededIds: number[]; failedIds: number[] }) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const id of succeededIds) next.delete(id)
      return next
    })
  }

  const handlePrintBatch = (group: EntryBatchGroup) => {
    openReceipt({
      reference: group.reference,
      clientName: group.clientName,
      driverName: group.driverName,
      driverPhone: group.driverPhone,
      vehiclePlate: group.vehiclePlate,
      containerNumber: group.containerNumber,
      goodsDescription: group.goodsDescription,
      date: new Date().toISOString(),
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

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up pb-24" dir="rtl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yards/dashboard" className="hover:text-navy-700 transition-colors">
              الساحات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>الخروج والفوترة</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">الخروج والفوترة الجزئية (Outbound)</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            كل عملية خروج تتم على مستوى طلبية (Pallet) واحدة، حتى عند تحديد أكثر من صف
          </p>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث بالمرجع، الحاوية، أو اسم العميل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">الشحنات النشطة ({activeGroups.length})</TabsTrigger>
          <TabsTrigger value="archive">الأرشيف — مكتملة ({archiveGroups.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          <BatchList
            groups={activeGroups}
            isLoading={isLoading}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onPrint={handlePrintBatch}
            emptyMessage="لا توجد شحنات نشطة حاليًا"
          />
        </TabsContent>

        <TabsContent value="archive">
          <BatchList
            groups={archiveGroups}
            isLoading={isLoading}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onPrint={handlePrintBatch}
            emptyMessage="لا توجد شحنات مكتملة بعد"
          />
        </TabsContent>
      </Tabs>

      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
          <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between gap-4 flex-wrap mr-64">
            <div className="flex items-center gap-4 text-sm flex-wrap">
              <span className="font-semibold text-slate-800">{selectedIds.size} طلبية محددة</span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-500">
                تقديري — تخزين: {preview.storage.toLocaleString('ar-SA')} ر.س
              </span>
              <span className="text-slate-500">
                مناولة: {preview.handling.toLocaleString('ar-SA')} ر.س
              </span>
              <span className="text-slate-500">
                إضافي: {preview.wrapping.toLocaleString('ar-SA')} ر.س
              </span>
              <span className="font-bold text-navy-700">
                الإجمالي التقديري: {preview.total.toLocaleString('ar-SA')} ر.س
              </span>
              <span className="text-xs text-amber-600 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                تقديري — القيم الفعلية تأتي من استجابة الباك بعد كل عملية خروج
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={clearSelection}>
                <X className="h-4 w-4 ml-2" />
                إلغاء التحديد
              </Button>
              <Button onClick={() => setExitModalOpen(true)}>
                <LogOut className="h-4 w-4 ml-2" />
                تسجيل خروج المحدد ({selectedIds.size})
              </Button>
            </div>
          </div>
        </div>
      )}

      {exitModalOpen && selectedEntries.length > 0 && (
        <YardOutboundExitModal
          entries={selectedEntries}
          defaultHandlingFee={handlingRate?.amount ?? 0}
          defaultExtraFee={wrappingRate?.amount ?? 0}
          onClose={() => setExitModalOpen(false)}
          onDone={handleExitDone}
        />
      )}
    </div>
  )
}

function BatchList({
  groups,
  isLoading,
  selectedIds,
  onToggleSelect,
  onPrint,
  emptyMessage,
}: {
  groups: EntryBatchGroup[]
  isLoading: boolean
  selectedIds: Set<number>
  onToggleSelect: (id: number) => void
  onPrint: (group: EntryBatchGroup) => void
  emptyMessage: string
}) {
  if (isLoading) {
    return <div className="card p-12 text-center text-slate-400">جارٍ التحميل...</div>
  }

  if (groups.length === 0) {
    return (
      <div className="card p-12 text-center">
        <Package className="h-10 w-10 mx-auto mb-3 text-slate-300" />
        <p className="text-slate-500">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.key} className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-mono font-bold text-slate-800" dir="ltr">
                  {group.reference}
                </h3>
                {group.isHazardous && (
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                    خطرة
                  </span>
                )}
                <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
                  {group.entries.length} طلبية
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-500 mt-1 flex-wrap">
                <span>{group.clientName}</span>
                {group.containerNumber && (
                  <span className="flex items-center gap-1">
                    <Package className="h-3.5 w-3.5" />
                    <span dir="ltr">{group.containerNumber}</span>
                  </span>
                )}
                {group.driverName && (
                  <span className="flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5" />
                    {group.driverName}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => onPrint(group)}
            >
              <Printer className="h-4 w-4" />
              طباعة العقد
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm" dir="rtl">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell w-10" />
                  <th className="table-header-cell">رمز الطلبية</th>
                  <th className="table-header-cell">الموقع</th>
                  <th className="table-header-cell">عدد الطرود</th>
                  <th className="table-header-cell">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {group.entries.map((entry) => {
                  const isInYard = entry.status === 0
                  return (
                    <tr key={entry.id} className="table-row">
                      <td className="table-cell">
                        {isInYard && (
                          <input
                            type="checkbox"
                            checked={selectedIds.has(entry.id)}
                            onChange={() => onToggleSelect(entry.id)}
                            className="rounded"
                          />
                        )}
                      </td>
                      <td className="table-cell font-mono" dir="ltr">
                        {entry.entry_reference_number}
                      </td>
                      <td className="table-cell font-mono text-slate-600" dir="ltr">
                        {entrySlotLabel(entry)}
                      </td>
                      <td className="table-cell">{entry.packages_count ?? '—'}</td>
                      <td className="table-cell">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]}`}
                        >
                          {ENTRY_STATUS_LABELS[entry.status as YardEntryStatus]}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  )
}
