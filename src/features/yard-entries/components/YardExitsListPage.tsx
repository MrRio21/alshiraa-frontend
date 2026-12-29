import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, LogOut, Pencil, Search, Undo2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { YARD_INVOICES_STORE } from '@/features/accounting/constants/permissions'
import { newYardInvoicePath } from '@/features/accounting/constants/invoiceSides'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { YardSelect } from '@/features/yards/components/YardSelect'
import { useYardFilter } from '@/features/yards/hooks/useCurrentYard'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useDeleteYardExit, useYardExits } from '../hooks/useYardExits'
import { getEntryCargoLabel, getEntryContainerNote } from '../types/yardEntry.type'
import { getExitReceiverName, getExitReceiverPhone, type YardExit, type YardExitState } from '../types/yardExit.type'
import { getExitPaymentLabel } from '../utils/exitPayment'
import { EXIT_STATE_LABELS, EXIT_STATES } from '../utils/exitState'
import { formatYardDateTime, formatYardMoney, formatYardStayDuration } from '../utils/yardStay'
import { ExitStateBadge } from './ExitStateBadge'
import { ReleaseExitButton } from './ReleaseExit'
import { t } from '@/i18n/t'

const filterClassName = 'input h-9 w-full min-w-0 sm:w-auto'
const NEW_EXIT = '/yards/outbound'

/** Every recorded exit, latest first: what left, and what still waits for payment or to be taken out. */
export function YardExitsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [state, setState] = useState<YardExitState | ''>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const yard = useYardFilter()
  const canRegister = useAuthStore((state) => state.hasPermission('yard-exits.store'))

  const { data, isPending, error } = useYardExits(
    {
      page,
      per_page: 12,
      search: search.trim() || undefined,
      yard_id: yard.yardId ?? undefined,
      client_id: clientId ?? undefined,
      state: state || undefined,
      date_from: from || undefined,
      date_to: to || undefined,
      sort_by: 'exited_at',
      sort_dir: 'desc',
    },
    !yard.isLoading
  )
  const exits = getPaginatedItems(data)
  const columns = yard.spansYards ? 11 : 10
  const isFiltered = Boolean(search.trim() || clientId || state || from || to)

  /** A changed filter starts from the first page. */
  const filterWith =
    <V,>(set: (value: V) => void) =>
    (value: V) => {
      set(value)
      setPage(1)
    }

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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('سجلات الخروج')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('كل عمليات الخروج المسجلة —')} {getTotalCount(data)} {t('سجل')}
          </p>
        </div>
        {canRegister && (
          <Link to={NEW_EXIT} className="btn-primary">
            <LogOut className="h-4 w-4" />
            {t('تسجيل خروج جديد')}
          </Link>
        )}
      </div>

      <div className="card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full min-w-0 flex-1 sm:min-w-64">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input h-9 pe-9 text-sm"
              placeholder={t('البحث برقم الدخول أو الحاوية أو العميل أو المستلم...')}
              aria-label={t('بحث')}
              value={search}
              onChange={(event) => filterWith(setSearch)(event.target.value)}
            />
          </div>
          {yard.hasChoice && (
            <YardSelect
              label={t('الساحة')}
              value={yard.yardId}
              onChange={filterWith(yard.onChange)}
              allowEmpty
              emptyLabel={t('كل الساحات')}
              className={filterClassName}
            />
          )}
          <ClientSelect
            activity="yards"
            value={clientId}
            onChange={filterWith(setClientId)}
            allowEmpty
            emptyLabel={t('كل العملاء')}
            activeOnly={false}
            className={filterClassName}
          />
          <select
            className={filterClassName}
            aria-label={t('حالة الخروج')}
            value={state}
            onChange={(event) => filterWith(setState)(event.target.value as YardExitState | '')}
          >
            <option value="">{t('كل الحالات')}</option>
            {EXIT_STATES.map((value) => (
              <option key={value} value={value}>
                {t(EXIT_STATE_LABELS[value])}
              </option>
            ))}
          </select>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:flex-nowrap">
            <label className="flex w-full items-center gap-2 text-sm text-slate-500 sm:w-auto">
              <span className="w-8 shrink-0 sm:w-auto">{t('من')}</span>
              <input
                type="date"
                className={filterClassName}
                aria-label={t('من تاريخ')}
                max={to || undefined}
                value={from}
                onChange={(event) => filterWith(setFrom)(event.target.value)}
              />
            </label>
            <label className="flex w-full items-center gap-2 text-sm text-slate-500 sm:w-auto">
              <span className="w-8 shrink-0 sm:w-auto">{t('إلى')}</span>
              <input
                type="date"
                className={filterClassName}
                aria-label={t('إلى تاريخ')}
                min={from || undefined}
                value={to}
                onChange={(event) => filterWith(setTo)(event.target.value)}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('رقم الدخول')}</th>
                {yard.spansYards && <th className="table-header-cell">{t('الساحة')}</th>}
                <th className="table-header-cell">{t('الحاوية / الحمولة')}</th>
                <th className="table-header-cell">{t('العميل')}</th>
                <th className="table-header-cell">{t('وقت الدخول')}</th>
                <th className="table-header-cell">{t('وقت الخروج')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell">{t('المدة')}</th>
                <th className="table-header-cell">{t('استلمها')}</th>
                <th className="table-header-cell">{t('الإجمالي')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isPending ? (
                <TableSkeleton rows={8} cols={columns} />
              ) : exits.length === 0 ? (
                <EmptyState
                  title={t('لا توجد سجلات خروج')}
                  description={isFiltered ? t('لا توجد نتائج لهذا البحث') : t('ما يخرج من الساحة يظهر هنا')}
                  icon={LogOut}
                  colSpan={columns}
                  action={
                    !isFiltered && canRegister
                      ? { label: t('تسجيل خروج جديد'), onClick: () => navigate(NEW_EXIT) }
                      : undefined
                  }
                />
              ) : (
                exits.map((exit) => (
                  <ExitRow key={exit.id} exit={exit} showYard={yard.spansYards} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {exits.length > 0 && <Pagination meta={data?.meta} onPageChange={setPage} />}

    </div>
  )
}

function ExitRow({ exit, showYard }: { exit: YardExit; showYard: boolean }) {
  const entry = exit.yard_entry
  const { mutate: undo, isPending } = useDeleteYardExit(exit.yard_entry_id, entry?.yard_id)
  const number = entry?.entry_number ?? `#${exit.yard_entry_id}`
  const note = entry && getEntryContainerNote(entry)
  const phone = getExitReceiverPhone(exit)
  const payment = getExitPaymentLabel(exit)

  return (
    <tr className="table-row">
      <td className="table-cell font-mono font-medium">
        <bdi dir="ltr">{number}</bdi>
      </td>
      {showYard && <td className="table-cell text-slate-600">{entry?.yard_name ?? '—'}</td>}
      <td className="table-cell max-w-44 truncate text-slate-600">
        <bdi>{entry ? getEntryCargoLabel(entry) : '—'}</bdi>
        {note && <span className="block truncate text-xs text-slate-500">{note}</span>}
      </td>
      <td className="table-cell text-slate-600">{entry?.client_name || '—'}</td>
      <td className="table-cell text-sm text-slate-600">{formatYardDateTime(entry?.entered_at)}</td>
      <td className="table-cell text-sm text-slate-600">{formatYardDateTime(exit.exited_at)}</td>
      <td className="table-cell">
        <ExitStateBadge state={exit.state} />
        {(exit.overstay_days ?? 0) > 0 && (
          <span className="mt-0.5 block whitespace-nowrap text-xs text-amber-700">
            {t('باقية منذ {{days}} يوم', { days: exit.overstay_days })}
          </span>
        )}
      </td>
      <td className="table-cell text-sm text-slate-600">
        {entry?.entered_at ? formatYardStayDuration(entry.entered_at, exit.exited_at) : '—'}
      </td>
      <td className="table-cell text-slate-600">
        {getExitReceiverName(exit)}
        {phone !== '—' && (
          <span className="block text-xs text-slate-500">
            <bdi dir="ltr">{phone}</bdi>
          </span>
        )}
      </td>
      <td className="table-cell font-semibold text-navy-700">
        {formatYardMoney(exit.total_amount)}
        {payment && <span className="block text-xs font-normal text-slate-500">{payment}</span>}
        <ExitInvoiceState exit={exit} />
      </td>
      <td className="table-cell">
        <div className="flex items-center gap-1">
          {/* Leaving unpaid is an exception: offered on the entry's own page only. */}
          {exit.state === 'ready' && <ReleaseExitButton entryId={exit.yard_entry_id} yardId={entry?.yard_id} exit={exit} number={number} />}
          <Can permission="yard-entries.show">
            <Link
              to={`/yard-entries/${exit.yard_entry_id}`}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              title={t('عرض')}
              aria-label={`${t('عرض')} ${number}`}
            >
              <Eye className="h-4 w-4" />
            </Link>
          </Can>
          {!exit.is_invoiced && (<>
          <Can permission="yard-exits.update">
            <Link
              to={`/yards/outbound/${exit.yard_entry_id}`}
              className="rounded-md p-1.5 text-navy-700 hover:bg-slate-100"
              title={t('تعديل بيانات الخروج')}
              aria-label={`${t('تعديل بيانات الخروج')} ${number}`}
            >
              <Pencil className="h-4 w-4" />
            </Link>
          </Can>
          <Can permission="yard-exits.destroy">
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                if (confirm(t('هل تريد إلغاء تسجيل الخروج؟ سيعود السجل إلى «داخل الساحة» وتُحسب الرسوم من جديد عند تسجيل الخروج التالي.'))) undo()
              }}
              className="rounded-md p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
              title={t('إلغاء تسجيل الخروج')}
              aria-label={`${t('إلغاء تسجيل الخروج')} ${number}`}
            >
              <Undo2 className="h-4 w-4" />
            </button>
          </Can>
          </>)}
        </div>
      </td>
    </tr>
  )
}

/** Invoiced, ready to invoice, or waiting for its client: only a registered client is invoiced. */
function ExitInvoiceState({ exit }: { exit: YardExit }) {
  const canIssue = useAuthStore((state) => state.hasPermission(YARD_INVOICES_STORE))
  const canEditEntry = useAuthStore((state) => state.hasPermission('yard-entries.update'))
  const linkClass = 'block text-xs font-medium hover:underline'

  if (exit.is_invoiced) return <span className="block text-xs font-medium text-emerald-700">{t('صدرت الفاتورة')}</span>
  if (!exit.yard_entry || !(Number(exit.total_amount) > 0)) return null
  if (exit.yard_entry.client_id) {
    return canIssue ? (
      <Link to={newYardInvoicePath(exit.yard_entry.client_id, exit.yard_entry.yard_id, exit.yard_entry.customer_id_number)} className={`${linkClass} text-navy-700`}>
        {t('إصدار الفاتورة')}
      </Link>
    ) : null
  }
  return canEditEntry ? (
    <Link to={`/yard-entries/${exit.yard_entry_id}/edit`} className={`${linkClass} text-amber-700`}>
      {t('اختيار العميل للفوترة')}
    </Link>
  ) : null
}
