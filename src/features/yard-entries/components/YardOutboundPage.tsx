import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Printer, Search } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/shared/EmptyState'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { YardSwitcher } from '@/features/yards/components/YardSwitcher'
import { useCurrentYard } from '@/features/yards/hooks/useCurrentYard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { usePrintReceiptStore } from '@/store/printReceiptStore'
import { loadLetterhead } from '@/features/management/api/letterheadService'
import { yardEntryService } from '../api/yardEntryService'
import { useYardEntries } from '../hooks/useYardEntries'
import { getEntryCargoLabel, getEntryContainerNote, type YardEntry, type YardEntryListParams } from '../types/yardEntry.type'
import { getEntryClientPaymentType, PAYMENT_TYPE_LABELS } from '../utils/exitPayment'
import { entrySlotLabel, groupEntriesByBatch } from '../utils/groupEntriesByBatch'
import { formatYardDateTime, formatYardStayDuration } from '../utils/yardStay'
import { ExitStateBadge } from './ExitStateBadge'
import { t } from '@/i18n/t'

type Tab = 'active' | 'exited'

const TABS: { id: Tab; label: string }[] = [
  { id: 'active', label: 'داخل الساحة' },
  { id: 'exited', label: 'خرجت' },
]

/** What can leave the yard; each row opens its own check-out page. */
export function YardOutboundPage() {
  const [tab, setTab] = useState<Tab>('active')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const searchTerm = useDebouncedValue(search.trim(), 300)

  const { yard, isLoading: isLoadingYard } = useCurrentYard()
  const { data, isPending, error } = useYardEntries(
    {
      page,
      per_page: 12,
      search: searchTerm || undefined,
      yard_id: yard?.id,
      status: tab,
      sort_by: 'entered_at',
      sort_dir: 'desc',
    },
    !isLoadingYard
  )
  const entries = getPaginatedItems(data)
  const isInside = tab === 'active'
  const columns = isInside ? 8 : 7

  if (error) {
    return (
      <div className="p-8 text-center text-slate-600">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{t('تسجيل الخروج من الساحة')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('اضغط على الحاوية لفتح صفحة خروجها —')} {getTotalCount(data)} {t('سجل')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <YardSwitcher onChange={() => setPage(1)} />
          <Link to="/yard-exits" className="btn-secondary">
            {t('سجلات الخروج')}
          </Link>
        </div>
      </div>

      <div className="card flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="relative w-full min-w-0 flex-1 sm:min-w-64">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input h-9 pe-9 text-sm"
            placeholder={t('البحث برقم الدخول أو الحاوية أو العميل...')}
            aria-label={t('بحث')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="flex gap-2">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id)
                setPage(1)
              }}
              className={`rounded-md px-3 py-1.5 text-sm ${tab === id ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-600'}`}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الحاوية / الحمولة')}</th>
                <th className="table-header-cell">{t('رقم الدخول')}</th>
                <th className="table-header-cell">{t('العميل')}</th>
                <th className="table-header-cell">{t('دفع العميل')}</th>
                <th className="table-header-cell">{t('الموقع')}</th>
                <th className="table-header-cell">{t('وقت الدخول')}</th>
                {isInside && <th className="table-header-cell">{t('مدة البقاء')}</th>}
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isPending ? (
                <TableSkeleton rows={8} cols={columns} />
              ) : entries.length === 0 ? (
                <EmptyState
                  title={isInside ? t('لا توجد سجلات داخل الساحة حالياً') : t('لا توجد سجلات خرجت بعد')}
                  description={searchTerm ? t('لا توجد نتائج لهذا البحث') : undefined}
                  icon={LogOut}
                  colSpan={columns}
                />
              ) : (
                entries.map((entry) => <OutboundRow key={entry.id} entry={entry} isInside={isInside} />)
              )}
            </tbody>
          </table>
        </div>
      </div>

      {entries.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}
    </div>
  )
}

function OutboundRow({ entry, isInside }: { entry: YardEntry; isInside: boolean }) {
  const navigate = useNavigate()
  const printContract = usePrintContract()
  const exitPage = `/yards/outbound/${entry.id}`
  const note = getEntryContainerNote(entry)
  const paymentType = getEntryClientPaymentType(entry)

  return (
    <tr className="table-row cursor-pointer" onClick={() => navigate(exitPage)}>
      <td className="table-cell max-w-52 truncate">
        <Link
          to={exitPage}
          onClick={(event) => event.stopPropagation()}
          className="font-semibold text-navy-700 hover:underline"
        >
          <bdi>{getEntryCargoLabel(entry)}</bdi>
        </Link>
        {note && <span className="block truncate text-xs text-slate-500">{note}</span>}
        {isInside && entry.exit_state && <ExitStateBadge state={entry.exit_state} className="mt-1" />}
      </td>
      <td className="table-cell font-mono text-slate-600">
        <bdi dir="ltr">{entry.entry_number}</bdi>
      </td>
      <td className="table-cell text-slate-600">
        {entry.client?.name_ar || entry.client?.name || entry.external_customer_name || '—'}
      </td>
      <td className="table-cell text-slate-600">{paymentType ? t(PAYMENT_TYPE_LABELS[paymentType]) : '—'}</td>
      <td className="table-cell font-mono text-slate-600">
        <bdi dir="ltr">{entrySlotLabel(entry)}</bdi>
      </td>
      <td className="table-cell text-sm text-slate-600">{formatYardDateTime(entry.entered_at)}</td>
      {isInside && <td className="table-cell text-sm text-slate-600">{formatYardStayDuration(entry.entered_at)}</td>}
      <td className="table-cell">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            void printContract(entry)
          }}
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
          title={t('طباعة العقد')}
          aria-label={`${t('طباعة العقد')} ${entry.entry_number}`}
        >
          <Printer className="h-4 w-4" />
        </button>
      </td>
    </tr>
  )
}

/** The contract covers everything with the same reference, which may be on other pages of the table. */
function usePrintContract() {
  const openReceipt = usePrintReceiptStore((state) => state.openReceipt)

  return async (entry: YardEntry) => {
    try {
      const sameReference: YardEntryListParams = {
        yard_id: entry.yard_id,
        external_reference: entry.external_reference ?? undefined,
        status: entry.status,
        per_page: 200,
      }
      const [letterhead, together] = await Promise.all([
        loadLetterhead(),
        entry.external_reference
          ? yardEntryService.getAll(sameReference as Record<string, unknown>).then((page) => getPaginatedItems(page))
          : [entry],
      ])
      const [group] = groupEntriesByBatch(together.length > 0 ? together : [entry])
      openReceipt({
        letterhead,
        entry_number: group.entries[0].entry_number,
        external_reference: group.externalReference,
        displayReference: group.reference,
        batches: [
          {
            external_reference: group.reference,
            entries: group.entries.map((e) => ({ entry_number: e.entry_number, yard_slot_code: entrySlotLabel(e) })),
          },
        ],
      })
    } catch (error) {
      toast.error(getErrorMessage(error, t('حدث خطأ في تحميل البيانات')))
    }
  }
}
