import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  ChevronLeft,
  Printer,
  LogOut,
  Package,
  X,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useYardEntries } from '../hooks/useYardEntries'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePrintReceiptStore } from '@/store/printReceiptStore'
import {
  groupEntriesByBatch,
  entrySlotLabel,
  type EntryBatchGroup,
} from '../utils/groupEntriesByBatch'
import { ENTRY_STATUS_LABELS, ENTRY_STATUS_COLORS, type YardEntryStatus } from '../types/yardEntry.type'
import { YardOutboundExitModal } from './YardOutboundExitModal'
import { t } from '@/i18n/t'

export function YardOutboundPage() {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [exitModalOpen, setExitModalOpen] = useState(false)

  const openReceipt = usePrintReceiptStore((s) => s.openReceipt)

  const { data, isLoading, error } = useYardEntries({
    per_page: 200,
    sort_by: 'entered_at',
    sort_dir: 'desc',
  })
  const entries = getPaginatedItems(data)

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

  const handleExitDone = ({ succeededIds }: { succeededIds: number[]; failedIds: number[] }) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const id of succeededIds) next.delete(id)
      return next
    })
  }

  const handlePrintBatch = (group: EntryBatchGroup) => {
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

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up pb-24">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/yard-entries" className="hover:text-navy-700 transition-colors">
              
              {t('سجلات الدخول')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تسجيل الخروج')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{t('تسجيل الخروج من الساحة')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {t('يُفضَّل تنفيذ الخروج من سجل الدخول نفسه. هذه الشاشة اختيارية للمجموعات.')}
          </p>
        </div>
      </div>

      <div className="card px-4 py-3">
        <div className="relative max-w-md">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث بالمرجع، الحاوية، أو اسم العميل...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">{t('داخل الساحة (')}{activeGroups.length})</TabsTrigger>
          <TabsTrigger value="archive">{t('خرجت (')}{archiveGroups.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          <BatchList
            groups={activeGroups}
            isLoading={isLoading}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onPrint={handlePrintBatch}
            emptyMessage={t('لا توجد سجلات داخل الساحة حالياً')}
          />
        </TabsContent>

        <TabsContent value="archive">
          <BatchList
            groups={archiveGroups}
            isLoading={isLoading}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onPrint={handlePrintBatch}
            emptyMessage={t('لا توجد سجلات خرجت بعد')}
          />
        </TabsContent>
      </Tabs>

      {selectedIds.size > 0 && (
        <div className="fixed bottom-0 start-0 end-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
          <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between gap-4 flex-wrap sm:px-6 xl:ms-64">
            <div className="flex items-center gap-4 text-sm flex-wrap">
              <span className="font-semibold text-slate-800">{selectedIds.size}  {t('سجل محدد')}</span>
              <span className="text-xs text-slate-500">
                
                {t('المبالغ النهائية تظهر من استجابة النظام بعد كل عملية خروج')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={clearSelection}>
                <X className="h-4 w-4 ms-2" />
                
                {t('إلغاء التحديد')}
              </Button>
              <Button onClick={() => setExitModalOpen(true)}>
                <LogOut className="h-4 w-4 ms-2" />
                
                {t('تسجيل خروج المحدد (')}{selectedIds.size})
              </Button>
            </div>
          </div>
        </div>
      )}

      {exitModalOpen && selectedEntries.length > 0 && (
        <YardOutboundExitModal
          entries={selectedEntries}
          defaultServicesAmount={null}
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
    return <div className="card p-12 text-center text-slate-400">{t('جارٍ التحميل...')}</div>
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
          <div className="bg-slate-50 px-4 py-4 sm:px-6 border-b border-slate-100 flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-mono font-bold text-slate-800" dir="ltr">
                  {group.reference}
                </h3>
                <span className="text-xs bg-slate-200 text-slate-600 rounded-full px-2 py-0.5">
                  {group.entries.length}  {t('سجل')}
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
              </div>
            </div>
            <button type="button" className="btn-secondary btn-sm" onClick={() => onPrint(group)}>
              <Printer className="h-4 w-4" />
              
              {t('طباعة العقد')}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell w-10" />
                  <th className="table-header-cell">{t('رقم السجل')}</th>
                  <th className="table-header-cell">{t('الموقع')}</th>
                  <th className="table-header-cell">{t('الحالة')}</th>
                </tr>
              </thead>
              <tbody>
                {group.entries.map((entry) => {
                  const isInYard = entry.status === 'active'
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
                        {entry.entry_number}
                      </td>
                      <td className="table-cell font-mono text-slate-600" dir="ltr">
                        {entrySlotLabel(entry)}
                      </td>
                      <td className="table-cell">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${ENTRY_STATUS_COLORS[entry.status as YardEntryStatus]}`}
                        >
                          {t(ENTRY_STATUS_LABELS[entry.status as YardEntryStatus])}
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
