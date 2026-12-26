import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Plus, Receipt } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { Checkbox } from '@/components/ui/checkbox'
import { hideCols } from '@/components/shared/listTableVisibility'
import {
  EmptyValue,
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { t } from '@/i18n/t'
import {
  PRICES_VIEW,
  SHIPMENT_SERVICES_STORE,
  SHIPMENT_SERVICES_VIEW_DELETED,
} from '../constants/permissions'
import { useAccountingServices } from '../hooks/useServiceExpenses'
import type { ShipmentServiceItem } from '../types/shipmentService.type'
import { ServiceExpensesDialog } from './expenses/ServiceExpensesDialog'
import { ServiceExpenseButtons, type ServiceExpensesView } from './expenses/ServiceExpenseButtons'
import { tripLabel } from './tripLabel'
import { ShipmentServiceFormDialog } from './ShipmentServiceFormDialog'
import { AmountText } from './shared/AmountText'
import { DocStatusBadge } from './shared/DocStatusBadge'
import { formatAmount } from './shared/formatAmount'

function ServiceStatus({ item }: { item: ShipmentServiceItem }) {
  if (item.is_cancelled) return <DocStatusBadge tone="cancelled" label={t('ملغاة')} />
  if (item.invoiced_at) return <DocStatusBadge tone="done" label={t('مفوترة')} />
  return <DocStatusBadge tone="pending" label={t('غير مفوترة')} />
}

/** Accounting: services added on shipments, newest first; expenses are added from here. */
export function AccountingServicesPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canSeePrices = hasPermission(PRICES_VIEW)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [withDeleted, setWithDeleted] = useState(false)
  const [expensesOf, setExpensesOf] = useState<{ item: ShipmentServiceItem; view: ServiceExpensesView } | null>(null)
  const [adding, setAdding] = useState(false)
  const { data, isLoading, error } = useAccountingServices({ page, per_page: 15, search: search || undefined, with_deleted: withDeleted || undefined })
  const items = getPaginatedItems(data)
  const cols = canSeePrices ? 6 : 4

  return (
    <TransportListPageLayout contentClassName="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('خدمات الشحنات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('الخدمات المضافة على الشحنات من الأحدث للأقدم')} — {getTotalCount(data)} {t('خدمة')}
          </p>
        </div>
        {hasPermission(SHIPMENT_SERVICES_STORE) ? (
          <Button type="button" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" />
            {t('إضافة خدمة')}
          </Button>
        ) : null}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم المعاملة أو العميل أو الخدمة...')}
        panelId="accounting-services-filters"
      >
        {hasPermission(SHIPMENT_SERVICES_VIEW_DELETED) ? (
          <label className="flex h-9 items-center gap-2 whitespace-nowrap text-sm text-slate-600">
            <Checkbox
              checked={withDeleted}
              onChange={(event) => {
                setWithDeleted(event.target.checked)
                setPage(1)
              }}
            />
            {t('عرض الخدمات الملغاة')}
          </label>
        ) : null}
      </TransportListFilters>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الخدمات')}</p> : null}

      <RegisterTable
        tableClassName={canSeePrices ? hideCols({ 3: 'lg' }) : undefined}
        columns={[
          { key: 'shipment', label: t('الشحنة / التاريخ') },
          { key: 'service', label: t('الخدمة') },
          ...(canSeePrices
            ? [
                { key: 'total', label: t('مبلغ الخدمة / السائق') },
                { key: 'available', label: t('المتاح / المصروفات') },
              ]
            : []),
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && items.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : items.length === 0 ? (
          <EmptyState title={t('لا توجد خدمات')} description={t('أضف خدمة على شحنة لتظهر هنا')} icon={Receipt} colSpan={cols} />
        ) : (
          items.map((item) => (
            <RegisterRow key={item.id} className={item.is_cancelled ? 'opacity-60' : undefined}>
              <RegisterCell>
                <span className="block font-mono font-semibold text-slate-800">{item.shipment?.transaction_number ?? '—'}</span>
                <span className="block text-xs text-slate-500">
                  {formatDate(item.created_at)}
                  {item.shipment?.client ? ` · ${localizedName(item.shipment.client)}` : ''}
                </span>
              </RegisterCell>
              <RegisterCell>
                <span className="block text-slate-800">
                  {item.service ? localizedName(item.service) : <EmptyValue />}
                  <span className="ms-1.5 text-xs text-slate-500">× {Number(item.quantity)} {item.unit_label ?? ''}</span>
                </span>
                {item.trip ? <span className="block text-xs text-slate-500">{tripLabel(item.trip)}</span> : null}
              </RegisterCell>
              {canSeePrices ? (
                <>
                  <RegisterCell>
                    <AmountText value={item.total} muted={item.is_cancelled} />
                    <span className="block text-xs text-slate-500">
                      {t('السائق:')} <span dir="ltr" className="font-mono tabular-nums">{formatAmount(item.driver_amount ?? '0')}</span>
                    </span>
                  </RegisterCell>
                  <RegisterCell>
                    <AmountText value={item.available_amount} muted={item.is_cancelled} className={item.is_cancelled ? undefined : 'text-emerald-700'} />
                    <span className="block text-xs text-slate-500">
                      {t('المصروفات:')} <span dir="ltr" className="font-mono tabular-nums">{formatAmount(item.expenses_total ?? '0')}</span>
                    </span>
                  </RegisterCell>
                </>
              ) : null}
              <RegisterCell>
                <ServiceStatus item={item} />
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center gap-0.5">
                  {!item.is_cancelled ? (
                    <ServiceExpenseButtons label={String(item.id)} onOpen={(view) => setExpensesOf({ item, view })} />
                  ) : null}
                  {!item.is_cancelled ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
                      onClick={() => navigate(`/accounting/shipments/${item.shipment_id}`)}
                      aria-label={`${t('خدمات الشحنة')} ${item.shipment?.transaction_number ?? ''}`}
                    >
                      {t('الشحنة')}
                      <ChevronLeft className="h-3.5 w-3.5 ltr:rotate-180" />
                    </button>
                  ) : null}
                </div>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>

      {adding ? <ShipmentServiceFormDialog shipmentId={null} editing={null} onClose={() => setAdding(false)} /> : null}

      <ServiceExpensesDialog
        key={expensesOf ? `${expensesOf.item.id}-${expensesOf.view}` : 'closed'}
        item={expensesOf ? (items.find((row) => row.id === expensesOf.item.id) ?? expensesOf.item) : null}
        view={expensesOf?.view}
        onClose={() => setExpensesOf(null)}
      />
    </TransportListPageLayout>
  )
}
