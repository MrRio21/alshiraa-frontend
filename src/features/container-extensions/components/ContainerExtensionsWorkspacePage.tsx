import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Container,
  FilePlus2,
  Hourglass,
  Loader2,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import type { PaginatedMeta } from '@/types/api.type'
import { useAuthStore } from '@/store/authStore'
import { Can } from '@/components/shared/Can'
import {
  CONTAINER_EXTENSION_PERMISSIONS,
  containerExtensionShipmentPath,
} from '../constants/permissions'
import { useContainerExtensionShipment, useContainerExtensionWorkspace } from '../hooks/useContainerExtensions'
import type {
  ContainerExtensionContainer,
  ContainerExtensionRequestStatus,
  ContainerExtensionWorkspaceCounts,
  ContainerExtensionWorkspaceShipment,
} from '../types/containerExtension.type'
import { formatCalendarDate, resolveReturnDueDate } from '../utils/dates'
import {
  affectedContainerCount,
  compactShipmentSummary,
  deadlineUrgency,
  deadlineUrgencyLabel,
  earliestOpenReturnDeadline,
  partyName,
  requestStatusLabel,
  shipmentUrgencyReasons,
  urgencyTone,
  workspaceRepresentativeName,
  URGENT_CARD_CONFIG,
  type UrgencyTone,
} from '../utils/presentation'
import { StageBadge } from './StageBadge'
import { StatusChip } from './StatusChip'

const EMPTY_FILTERS = {
  search: '',
  transaction_number: '',
  bl_number: '',
  container_number: '',
  urgent_only: false,
  extension_request_status: '' as ContainerExtensionRequestStatus | '',
}

const STATUS_OPTIONS: { value: ContainerExtensionRequestStatus | ''; label: string }[] = [
  { value: '', label: 'الكل' },
  { value: 'new', label: 'طلب جديد' },
  { value: 'requested', label: 'تم طلب التمديد' },
  { value: 'confirmed', label: 'تم تأكيد التمديد' },
  { value: 'resolved', label: 'تمت المعالجة' },
]

type KpiTheme = 'rose' | 'amber' | 'navy' | 'violet' | 'cyan'

const KPI_VISUAL: Record<
  (typeof URGENT_CARD_CONFIG)[number]['key'],
  { icon: LucideIcon; theme: KpiTheme }
> = {
  overdue_containers: { icon: AlertTriangle, theme: 'rose' },
  due_within_3_days_containers: { icon: Clock3, theme: 'amber' },
  new_requests: { icon: FilePlus2, theme: 'navy' },
  requested_awaiting_confirmation: { icon: Hourglass, theme: 'violet' },
  pending_extension_payments: { icon: Wallet, theme: 'cyan' },
}

const KPI_THEME: Record<
  KpiTheme,
  { bar: string; hot: string; icon: string; iconHot: string; number: string; ring: string }
> = {
  rose: {
    bar: 'bg-rose-500',
    hot: 'bg-rose-50/90',
    icon: 'bg-slate-100 text-slate-500',
    iconHot: 'bg-rose-600 text-white',
    number: 'text-rose-700',
    ring: 'ring-2 ring-rose-400 ring-offset-1',
  },
  amber: {
    bar: 'bg-amber-500',
    hot: 'bg-amber-50/90',
    icon: 'bg-slate-100 text-slate-500',
    iconHot: 'bg-amber-500 text-white',
    number: 'text-amber-700',
    ring: 'ring-2 ring-amber-400 ring-offset-1',
  },
  navy: {
    bar: 'bg-navy-600',
    hot: 'bg-navy-50',
    icon: 'bg-slate-100 text-slate-500',
    iconHot: 'bg-navy-700 text-white',
    number: 'text-navy-800',
    ring: 'ring-2 ring-navy-400 ring-offset-1',
  },
  violet: {
    bar: 'bg-violet-500',
    hot: 'bg-violet-50/90',
    icon: 'bg-slate-100 text-slate-500',
    iconHot: 'bg-violet-600 text-white',
    number: 'text-violet-700',
    ring: 'ring-2 ring-violet-400 ring-offset-1',
  },
  cyan: {
    bar: 'bg-cyan-500',
    hot: 'bg-cyan-50/90',
    icon: 'bg-slate-100 text-slate-500',
    iconHot: 'bg-cyan-600 text-white',
    number: 'text-cyan-800',
    ring: 'ring-2 ring-cyan-400 ring-offset-1',
  },
}

const PARENT_HEADER_GRID =
  'hidden lg:grid lg:grid-cols-[1.75rem_minmax(7rem,0.85fr)_minmax(6rem,0.75fr)_minmax(7.5rem,1.05fr)_minmax(5.5rem,0.7fr)_minmax(6.5rem,0.85fr)_minmax(4.5rem,0.5fr)_minmax(6.5rem,0.85fr)_minmax(7.25rem,0.8fr)_auto] lg:items-center lg:gap-x-3'

const PARENT_GRID =
  'lg:grid lg:grid-cols-[1.75rem_minmax(7rem,0.85fr)_minmax(6rem,0.75fr)_minmax(7.5rem,1.05fr)_minmax(5.5rem,0.7fr)_minmax(6.5rem,0.85fr)_minmax(4.5rem,0.5fr)_minmax(6.5rem,0.85fr)_minmax(7.25rem,0.8fr)_auto] lg:items-center lg:gap-x-3'

const CHILD_GRID =
  'lg:grid lg:grid-cols-[minmax(8rem,1.1fr)_minmax(7rem,1fr)_minmax(7rem,1fr)_auto] lg:items-center lg:gap-x-3'

const DETAILS_LINK_CLASS = 'btn-primary btn-sm h-7 px-2.5 text-[11px] font-semibold shadow-none'

function isCardActive(
  card: (typeof URGENT_CARD_CONFIG)[number],
  filters: typeof EMPTY_FILTERS
) {
  return (
    filters.urgent_only === card.filter.urgent_only &&
    filters.extension_request_status === card.filter.extension_request_status &&
    Boolean(card.filter.urgent_only || card.filter.extension_request_status)
  )
}

function deadlineToneClass(tone: UrgencyTone) {
  if (tone === 'danger') return 'text-rose-600'
  if (tone === 'warning') return 'text-amber-700'
  if (tone === 'info') return 'text-sky-700'
  return 'text-slate-400'
}

export default function ContainerExtensionsWorkspacePage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canShow = hasPermission(CONTAINER_EXTENSION_PERMISSIONS.show)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const debouncedSearch = useDebouncedValue(filters.search, 400)
  const debouncedTransaction = useDebouncedValue(filters.transaction_number, 400)
  const debouncedBl = useDebouncedValue(filters.bl_number, 400)
  const debouncedContainer = useDebouncedValue(filters.container_number, 400)

  const params = useMemo(
    () => ({
      page,
      per_page: 20,
      search: debouncedSearch || undefined,
      transaction_number: debouncedTransaction || undefined,
      bl_number: debouncedBl || undefined,
      container_number: debouncedContainer || undefined,
      urgent_only: filters.urgent_only || undefined,
      extension_request_status: filters.extension_request_status || undefined,
    }),
    [
      page,
      debouncedSearch,
      debouncedTransaction,
      debouncedBl,
      debouncedContainer,
      filters.urgent_only,
      filters.extension_request_status,
    ]
  )

  const query = useContainerExtensionWorkspace(params)
  const counts = query.data?.urgent?.counts
  const urgentShipments = query.data?.urgent?.shipments ?? []
  const shipments = query.data?.shipments?.items ?? []
  const pagination = query.data?.shipments?.pagination
  const paginationMeta: PaginatedMeta | undefined = pagination
    ? {
        current_page: pagination.current_page,
        last_page: pagination.last_page,
        per_page: pagination.per_page,
        total: pagination.total,
        from: pagination.from ?? null,
        to: pagination.to ?? null,
      }
    : undefined

  const activeChips = useMemo(() => {
    const chips: { key: keyof typeof EMPTY_FILTERS; label: string }[] = []
    if (filters.search) chips.push({ key: 'search', label: `${t('بحث')}: ${filters.search}` })
    if (filters.transaction_number) {
      chips.push({ key: 'transaction_number', label: `${t('رقم المعاملة')}: ${filters.transaction_number}` })
    }
    if (filters.bl_number) chips.push({ key: 'bl_number', label: `${t('رقم البوليصة')}: ${filters.bl_number}` })
    if (filters.container_number) {
      chips.push({ key: 'container_number', label: `${t('رقم الحاوية')}: ${filters.container_number}` })
    }
    if (filters.extension_request_status) {
      chips.push({
        key: 'extension_request_status',
        label: `${t('حالة طلب التمديد')}: ${requestStatusLabel(filters.extension_request_status)}`,
      })
    }
    if (filters.urgent_only) chips.push({ key: 'urgent_only', label: t('العاجل فقط') })
    return chips
  }, [filters])

  const urgentTotal = counts?.shipments ?? 0
  const attentionTotal =
    (counts?.overdue_containers ?? 0) +
    (counts?.due_within_3_days_containers ?? 0) +
    (counts?.new_requests ?? 0) +
    (counts?.requested_awaiting_confirmation ?? 0) +
    (counts?.pending_extension_payments ?? 0)

  const applyCardFilter = (card: (typeof URGENT_CARD_CONFIG)[number]) => {
    setPage(1)
    setFilters((current) => {
      if (isCardActive(card, current)) {
        return { ...current, urgent_only: false, extension_request_status: '' }
      }
      return {
        ...current,
        urgent_only: card.filter.urgent_only,
        extension_request_status: card.filter.extension_request_status,
      }
    })
  }

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }

  const clearChip = (key: keyof typeof EMPTY_FILTERS) => {
    setPage(1)
    setFilters((current) => ({
      ...current,
      [key]: key === 'urgent_only' ? false : '',
    }))
  }

  const setFilter = <K extends keyof typeof EMPTY_FILTERS>(key: K, value: (typeof EMPTY_FILTERS)[K]) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  return (
    <div className="space-y-4 animate-slide-up">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy-700 text-white shadow-[0_8px_20px_rgba(27,79,156,0.22)]">
            <Container className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-navy-900">
              {t('متابعة وتمديد الحاويات')}
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
              {t('العاجل أولاً: المواعيد القريبة، الطلبات المفتوحة، والفواتير بانتظار السداد.')}
            </p>
          </div>
        </div>
        {paginationMeta ? (
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-end shadow-[var(--shadow-xs)]">
            <p className="text-[11px] font-medium text-slate-400">{t('الشحنات المعروضة')}</p>
            <p className="text-sm font-semibold text-navy-800">
              {paginationMeta.from ?? 0}–{paginationMeta.to ?? 0}
              <span className="ms-1 font-normal text-slate-400">/ {paginationMeta.total}</span>
            </p>
          </div>
        ) : null}
      </header>

      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-800">{t('تحتاج إجراء')}</h2>
            {attentionTotal > 0 ? (
              <span className="badge-danger">{attentionTotal}</span>
            ) : (
              <span className="badge-success">{t('لا يوجد عاجل')}</span>
            )}
          </div>
          {urgentTotal > 0 ? (
            <p className="text-xs text-slate-500">
              {urgentTotal} {t('شحنة تحتاج متابعة')}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {URGENT_CARD_CONFIG.map((card) => {
            const value = counts?.[card.key as keyof ContainerExtensionWorkspaceCounts] ?? 0
            const active = isCardActive(card, filters)
            const visual = KPI_VISUAL[card.key]
            const theme = KPI_THEME[visual.theme]
            const Icon = visual.icon
            const hot = value > 0
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => applyCardFilter(card)}
                aria-pressed={active}
                className={cn(
                  'relative flex items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-start shadow-[var(--shadow-xs)] transition-all',
                  hot && theme.hot,
                  active && theme.ring
                )}
              >
                <span className={cn('absolute inset-y-0 start-0 w-1', hot ? theme.bar : 'bg-slate-200')} />
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    hot ? theme.iconHot : theme.icon
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className={cn('block text-xl font-bold leading-none', hot ? theme.number : 'text-slate-400')}>
                    {value}
                  </span>
                  <span className="mt-1 block text-[11px] font-medium leading-4 text-slate-600">
                    {t(card.label)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {query.isLoading ? (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('جارٍ تحميل الحالات العاجلة...')}
          </div>
        ) : urgentShipments.length === 0 ? (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {t('لا توجد شحنات عاجلة حالياً.')}
          </p>
        ) : (
          <div className="space-y-2">
            {urgentShipments.map((shipment) => (
              <UrgentShipmentCard key={shipment.id} shipment={shipment} canShow={canShow} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight text-slate-900">{t('كل الشحنات')}</h2>
          <p className="mt-0.5 hidden text-[12.5px] text-slate-500 sm:block">
            {t('متابعة مواعيد الرجوع وطلبات التمديد حسب المعاملة')}
          </p>
        </div>

        <TransportListFilters
          search={filters.search}
          onSearchChange={(value) => setFilter('search', value)}
          searchPlaceholder={t('رقم المعاملة أو البوليصة أو العميل')}
          chips={activeChips}
          onClearChip={(key) => clearChip(key as keyof typeof EMPTY_FILTERS)}
          onReset={resetFilters}
          panelId="container-extensions-filters-panel"
        >
          <TransportFilterField label={t('رقم المعاملة')}>
            <input
              id="container-extensions-transaction"
              dir="ltr"
              aria-label={t('رقم المعاملة')}
              className={cn(TRANSPORT_FILTER_CONTROL, 'text-start lg:w-[138px]')}
              value={filters.transaction_number}
              placeholder={t('رقم المعاملة')}
              onChange={(event) => setFilter('transaction_number', event.target.value)}
            />
          </TransportFilterField>
          <TransportFilterField label={t('رقم البوليصة')}>
            <input
              id="container-extensions-bl"
              dir="ltr"
              aria-label={t('رقم البوليصة')}
              className={cn(TRANSPORT_FILTER_CONTROL, 'text-start lg:w-[138px]')}
              value={filters.bl_number}
              placeholder={t('رقم البوليصة')}
              onChange={(event) => setFilter('bl_number', event.target.value)}
            />
          </TransportFilterField>
          <TransportFilterField label={t('رقم الحاوية')}>
            <input
              id="container-extensions-container"
              dir="ltr"
              aria-label={t('رقم الحاوية')}
              className={cn(TRANSPORT_FILTER_CONTROL, 'text-start lg:w-[138px]')}
              value={filters.container_number}
              placeholder={t('رقم الحاوية')}
              onChange={(event) => setFilter('container_number', event.target.value)}
            />
          </TransportFilterField>
          <TransportFilterField label={t('حالة طلب التمديد')} className="col-span-2 sm:col-span-1">
            <select
              id="container-extensions-request-status"
              aria-label={t('حالة طلب التمديد')}
              className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[148px]')}
              value={filters.extension_request_status}
              onChange={(event) =>
                setFilter(
                  'extension_request_status',
                  event.target.value as ContainerExtensionRequestStatus | ''
                )
              }
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          </TransportFilterField>
          <TransportFilterField label={t('العاجل فقط')}>
            <label
              htmlFor="container-extensions-urgent-only"
              className={cn(
                TRANSPORT_FILTER_CONTROL,
                'inline-flex cursor-pointer items-center gap-2 lg:w-[128px]',
                filters.urgent_only && 'border-amber-300 bg-amber-50'
              )}
            >
              <input
                id="container-extensions-urgent-only"
                type="checkbox"
                className="h-3.5 w-3.5 accent-amber-600"
                checked={filters.urgent_only}
                onChange={(event) => setFilter('urgent_only', event.target.checked)}
              />
              {t('العاجل فقط')}
            </label>
          </TransportFilterField>
        </TransportListFilters>

        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-100/80">
          {query.isError ? (
            <div className="px-4 py-14 text-center">
              <p className="text-sm font-semibold text-red-600">{t('تعذر تحميل مساحة تمديد الحاويات')}</p>
              <p className="mt-2 text-sm text-slate-500">{getErrorMessage(query.error)}</p>
              <Button type="button" variant="outline" className="mt-4" onClick={() => query.refetch()}>
                {t('إعادة المحاولة')}
              </Button>
            </div>
          ) : query.isLoading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-14 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
              {t('جارٍ تحميل الشحنات...')}
            </div>
          ) : shipments.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <p className="text-sm font-semibold text-slate-700">{t('لا توجد شحنات مطابقة للتصفية.')}</p>
              {activeChips.length > 0 ? (
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={resetFilters}>
                  {t('مسح التصفية')}
                </Button>
              ) : null}
            </div>
          ) : (
            <div>
              <div
                className={cn(
                  PARENT_HEADER_GRID,
                  'border-b border-slate-200 bg-slate-50/90 px-3 py-2.5 text-[11px] font-semibold tracking-wide text-slate-500'
                )}
              >
                <span />
                <span role="columnheader">{t('المعاملة')}</span>
                <span role="columnheader">{t('رقم البوليصة')}</span>
                <span role="columnheader">{t('العميل')}</span>
                <span role="columnheader">{t('المرحلة')}</span>
                <span role="columnheader">{t('موعد الرجوع')}</span>
                <span role="columnheader">{t('الحاويات')}</span>
                <span role="columnheader">{t('حالة الرجوع / التمديد')}</span>
                <span role="columnheader">{t('الحالة')}</span>
                <span role="columnheader">{t('تفاصيل')}</span>
              </div>
              {shipments.map((shipment) => (
                <ShipmentRow key={shipment.id} shipment={shipment} />
              ))}
            </div>
          )}
          {!query.isLoading && shipments.length > 0 ? (
            <TransportTablePaginationFooter meta={paginationMeta} onPageChange={setPage} />
          ) : null}
        </div>
      </section>
    </div>
  )
}

function stopRowToggle(event: MouseEvent) {
  event.stopPropagation()
}

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function DetailsLink({
  shipmentId,
  containerId,
}: {
  shipmentId: number
  containerId?: number
}) {
  return (
    <Can permission={CONTAINER_EXTENSION_PERMISSIONS.show}>
      <Link
        to={containerExtensionShipmentPath(shipmentId, { containerId })}
        onClick={stopRowToggle}
        className={DETAILS_LINK_CLASS}
      >
        {t('تفاصيل')}
      </Link>
    </Can>
  )
}

function TransactionLink({
  shipment,
}: {
  shipment: Pick<ContainerExtensionWorkspaceShipment, 'id' | 'transaction_number'>
}) {
  const label = shipment.transaction_number || `#${shipment.id}`
  return (
    <Can
      permission={CONTAINER_EXTENSION_PERMISSIONS.show}
      fallback={
        <p className="truncate text-sm font-bold text-[#1B4F9C]">
          <LtrValue className="font-mono">{label}</LtrValue>
        </p>
      }
    >
      <Link
        to={containerExtensionShipmentPath(shipment.id)}
        onClick={stopRowToggle}
        className="truncate text-sm font-bold text-[#1B4F9C] hover:underline"
      >
        <LtrValue className="font-mono">{label}</LtrValue>
      </Link>
    </Can>
  )
}

function containersCountLabel(count: number): string {
  if (count === 1) return t('1 حاوية')
  if (count === 2) return t('حاويتان')
  return `${count} ${t('حاويات')}`
}

function parentStatus(shipment: ContainerExtensionWorkspaceShipment): {
  label: string
  variant: 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'
  idle?: boolean
} {
  if (shipment.overdue_containers_count > 0) return { label: t('متأخر'), variant: 'danger' }
  if (shipment.due_within_3_days_count > 0) return { label: t('خلال 3 أيام'), variant: 'warning' }
  if (shipment.new_extension_requests_count > 0 || shipment.requested_extension_requests_count > 0) {
    return { label: t('طلب تمديد'), variant: 'warning' }
  }
  if (shipment.pending_extension_payment_count > 0) return { label: t('بانتظار السداد'), variant: 'warning' }
  return { label: t('لا يوجد إجراء عاجل'), variant: 'success', idle: true }
}

function ParentStatusBadge({
  shipment,
}: {
  shipment: ContainerExtensionWorkspaceShipment
}) {
  const status = parentStatus(shipment)
  if (status.idle) {
    return (
      <span className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
        {status.label}
      </span>
    )
  }
  return <StatusBadge variant={status.variant} label={status.label} />
}

function DeadlineCell({
  deadline,
  emptyReturned,
}: {
  deadline?: string | null
  emptyReturned?: boolean
}) {
  if (emptyReturned) {
    return <span className="text-[13px] font-medium text-emerald-700">{t('تم رجوع الحاوية')}</span>
  }
  if (!deadline) {
    return <span className="text-[13px] text-slate-300">{t('لا يوجد موعد رجوع')}</span>
  }
  const tone = urgencyTone(deadlineUrgency(deadline))
  return (
    <div className="min-w-0">
      <p className="text-[13px] font-medium text-slate-800">{formatCalendarDate(deadline)}</p>
      <p className={cn('mt-0.5 text-[11px] font-medium', deadlineToneClass(tone))}>
        {deadlineUrgencyLabel(deadline)}
      </p>
    </div>
  )
}

function StatusLine({ shipment }: { shipment: ContainerExtensionWorkspaceShipment }) {
  const summary = compactShipmentSummary(shipment)
  if (!summary) return <span className="hidden text-[13px] text-slate-300 lg:inline">—</span>
  return <p className="truncate text-[12px] tabular-nums text-slate-600">{summary}</p>
}

function ExpandChevron({ expanded, className }: { expanded: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors',
        expanded && 'bg-slate-100 text-[#1B4F9C]',
        className
      )}
      aria-hidden
    >
      <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')} />
    </span>
  )
}

function MobileFact({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-[10px] font-medium text-slate-400">{label}</p>
      <div className="mt-0.5 min-w-0 text-[12.5px] text-slate-700">{children}</div>
    </div>
  )
}

function ShipmentRow({ shipment }: { shipment: ContainerExtensionWorkspaceShipment }) {
  const hasInlineContainers = Array.isArray(shipment.containers)
  const [expanded, setExpanded] = useState(false)
  const detailsQuery = useContainerExtensionShipment(shipment.id, expanded && !hasInlineContainers)
  const containers = hasInlineContainers
    ? (shipment.containers ?? [])
    : (detailsQuery.data?.containers ?? [])
  const loadingChildren = expanded && !hasInlineContainers && detailsQuery.isLoading
  const representativeName = workspaceRepresentativeName({
    assigned_representative:
      detailsQuery.data?.shipment.assigned_representative ?? shipment.assigned_representative,
    assigned_representative_id:
      detailsQuery.data?.shipment.assigned_representative_id ?? shipment.assigned_representative_id,
  })
  const returnDeadline = earliestOpenReturnDeadline(shipment, containers)
  const blNumber = shipment.bl_number?.trim() || null

  function toggle() {
    setExpanded((current) => !current)
  }

  return (
    <article className={cn('min-w-0 border-b border-slate-100 last:border-b-0', expanded && 'bg-slate-50/50')}>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`${expanded ? t('طي') : t('عرض')} معاملة ${shipment.transaction_number || shipment.id}`}
        className={cn(
          'cursor-pointer px-3 py-3 transition-colors lg:min-h-[3.5rem] lg:py-2.5',
          'hover:bg-slate-50/90',
          expanded && 'border-b border-slate-100 bg-white hover:bg-white'
        )}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            toggle()
          }
        }}
      >
        <div className="flex items-start gap-2 lg:hidden">
          <ExpandChevron expanded={expanded} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <TransactionLink shipment={shipment} />
              <DetailsLink shipmentId={shipment.id} />
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              <MobileFact label={t('رقم البوليصة')} className="col-span-2">
                {blNumber ? (
                  <LtrValue className="font-mono text-[12.5px] font-medium">{blNumber}</LtrValue>
                ) : (
                  <span className="text-slate-300">—</span>
                )}
              </MobileFact>
              <MobileFact label={t('العميل')} className="col-span-2">
                <p className="truncate text-[13px] text-slate-700">{partyName(shipment.client)}</p>
                <p className="truncate text-[11px] text-slate-400">
                  {t('المندوب:')} {representativeName}
                </p>
              </MobileFact>
              <MobileFact label={t('المرحلة')}>
                <StageBadge stage={shipment.current_stage} />
              </MobileFact>
              <MobileFact label={t('الحالة')}>
                <ParentStatusBadge shipment={shipment} />
              </MobileFact>
              <MobileFact label={t('موعد الرجوع')}>
                <DeadlineCell deadline={returnDeadline} />
              </MobileFact>
              <MobileFact label={t('الحاويات')}>
                <p className="whitespace-nowrap text-[13px] font-medium tabular-nums text-slate-700">
                  {containersCountLabel(shipment.container_count)}
                </p>
              </MobileFact>
            </div>
          </div>
        </div>

        <div className={cn('hidden', PARENT_GRID)}>
          <ExpandChevron expanded={expanded} className="justify-self-start" />
          <TransactionLink shipment={shipment} />
          {blNumber ? (
            <p className="break-all text-[12.5px] font-medium text-slate-700 sm:truncate">
              <LtrValue className="font-mono">{blNumber}</LtrValue>
            </p>
          ) : (
            <span className="hidden text-[13px] text-slate-300 lg:inline">—</span>
          )}
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-slate-700">{partyName(shipment.client)}</p>
            <p className="truncate text-[11px] text-slate-400">
              {t('المندوب:')} {representativeName}
            </p>
          </div>
          <div className="flex items-center">
            <StageBadge stage={shipment.current_stage} />
          </div>
          <DeadlineCell deadline={returnDeadline} />
          <p className="whitespace-nowrap text-[13px] font-medium tabular-nums text-slate-700">
            {containersCountLabel(shipment.container_count)}
          </p>
          <StatusLine shipment={shipment} />
          <ParentStatusBadge shipment={shipment} />
          <div className="justify-self-start" onClick={stopRowToggle}>
            <DetailsLink shipmentId={shipment.id} />
          </div>
        </div>
      </div>

      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out',
          expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          {expanded ? (
            <ShipmentContainers
              shipmentId={shipment.id}
              containers={containers}
              loading={loadingChildren}
              error={detailsQuery.isError ? getErrorMessage(detailsQuery.error) : null}
            />
          ) : null}
        </div>
      </div>
    </article>
  )
}

function ShipmentContainers({
  shipmentId,
  containers,
  loading,
  error,
}: {
  shipmentId: number
  containers: ContainerExtensionContainer[]
  loading: boolean
  error: string | null
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 text-[12px] text-slate-500 sm:px-6 lg:px-10">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t('جارٍ تحميل الحاويات...')}
      </div>
    )
  }

  if (error) {
    return (
      <p className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 text-[12px] text-red-600 sm:px-6 lg:px-10">
        {error}
      </p>
    )
  }

  if (containers.length === 0) {
    return (
      <p className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 text-[12px] text-slate-500 sm:px-6 lg:px-10">
        {t('لا توجد حاويات على هذه الشحنة.')}
      </p>
    )
  }

  return (
    <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 sm:px-6 lg:px-10">
      <div className="space-y-2 lg:overflow-x-auto lg:rounded-md lg:border lg:border-slate-200/80 lg:bg-white/90">
        <div
          className={cn(
            'hidden border-b border-slate-100 bg-slate-50/90 px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-slate-400',
            CHILD_GRID
          )}
        >
          <span>{t('رقم الحاوية')}</span>
          <span>{t('موعد الرجوع')}</span>
          <span>{t('حالة الرجوع / التمديد')}</span>
          <span>{t('تفاصيل')}</span>
        </div>
        <div className="space-y-2 lg:space-y-0 lg:divide-y lg:divide-slate-100">
          {containers.map((container) => {
            const deadline = resolveReturnDueDate(container)
            const number = container.container_number || `#${container.id}`
            return (
              <div key={container.id}>
                <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-2.5 lg:hidden">
                  <div className="flex items-start justify-between gap-2">
                    <Can
                      permission={CONTAINER_EXTENSION_PERMISSIONS.show}
                      fallback={
                        <p className="truncate font-mono text-[13px] font-semibold text-slate-800" dir="ltr">
                          {number}
                        </p>
                      }
                    >
                      <Link
                        to={containerExtensionShipmentPath(shipmentId, { containerId: container.id })}
                        onClick={stopRowToggle}
                        className="truncate font-mono text-[13px] font-semibold text-[#1B4F9C] hover:underline"
                        dir="ltr"
                      >
                        {number}
                      </Link>
                    </Can>
                    <DetailsLink shipmentId={shipmentId} containerId={container.id} />
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                    <MobileFact label={t('موعد الرجوع')}>
                      <DeadlineCell deadline={deadline} emptyReturned={container.empty_returned} />
                    </MobileFact>
                    <MobileFact label={t('الحالة')}>
                      <ContainerStatusChips container={container} />
                    </MobileFact>
                  </div>
                </div>
                <div className={cn('hidden min-w-0 px-2.5 py-1.5', CHILD_GRID)}>
                  <p className="truncate text-[12.5px] font-semibold text-slate-700">
                    <LtrValue className="font-mono">{number}</LtrValue>
                  </p>
                  <DeadlineCell deadline={deadline} emptyReturned={container.empty_returned} />
                  <div className="[&_.badge]:px-1.5 [&_.badge]:py-0 [&_.badge]:text-[10px]">
                    <ContainerStatusChips container={container} />
                  </div>
                  <div className="justify-self-start">
                    <DetailsLink shipmentId={shipmentId} containerId={container.id} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ContainerStatusChips({ container }: { container: ContainerExtensionContainer }) {
  if (container.empty_returned) {
    return <StatusChip label={t('تم رجوع الحاوية')} tone="success" />
  }

  const deadline = resolveReturnDueDate(container)
  const tone = urgencyTone(deadlineUrgency(deadline, { emptyReturned: container.empty_returned }))
  const chips: { label: string; tone: UrgencyTone }[] = []
  if (deadline) {
    chips.push({ label: deadlineUrgencyLabel(deadline, { emptyReturned: false }), tone })
  }
  const active = container.active_extension_request ?? container.unresolved_extension_request
  if (active?.status === 'new') chips.push({ label: t('تم طلب التمديد'), tone: 'warning' })
  if (active?.status === 'requested') chips.push({ label: t('بانتظار الوكيل'), tone: 'warning' })

  if (chips.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
        {t('لا يوجد إجراء عاجل')}
      </span>
    )
  }

  return (
    <div className="flex flex-wrap gap-1">
      {chips.map((chip) => (
        <StatusChip key={chip.label} label={chip.label} tone={chip.tone} />
      ))}
    </div>
  )
}

function UrgentShipmentCard({
  shipment,
  canShow,
}: {
  shipment: ContainerExtensionWorkspaceShipment
  canShow: boolean
}) {
  const reasons = shipmentUrgencyReasons(shipment)
  return (
    <article className="overflow-hidden rounded-xl border border-rose-200 bg-white shadow-[var(--shadow-xs)]">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-sm font-bold text-navy-900">
              {shipment.transaction_number || `#${shipment.id}`}
            </p>
            <span className="badge-danger">{t('عاجل')}</span>
          </div>
          <p className="text-xs text-slate-600">
            BL {shipment.bl_number || '—'} · {partyName(shipment.client)}
          </p>
          <p className="text-xs text-slate-500">
            {t('موعد الرجوع:')} {formatCalendarDate(shipment.nearest_return_deadline)} ·{' '}
            {affectedContainerCount(shipment)} {t('حاويات متأثرة')}
          </p>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {reasons.map((reason) => (
              <StatusChip key={reason.label} label={reason.label} tone={reason.tone} />
            ))}
          </div>
        </div>
        {canShow ? (
          <Link to={containerExtensionShipmentPath(shipment.id)} className="btn-primary btn-sm whitespace-nowrap">
            {t('عرض التفاصيل')}
          </Link>
        ) : null}
      </div>
    </article>
  )
}
