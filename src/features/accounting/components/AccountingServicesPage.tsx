import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Plus, Receipt, Wallet } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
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
  SERVICE_EXPENSES_INDEX,
  SHIPMENT_SERVICES_STORE,
  SHIPMENT_SERVICES_VIEW_DELETED,
} from '../constants/permissions'
import { useAccountingServices } from '../hooks/useServiceExpenses'
import type { ShipmentServiceItem } from '../types/shipmentService.type'
import { ServiceExpensesDialog } from './expenses/ServiceExpensesDialog'
import { tripLabel } from './tripLabel'

const money = (value: string | null | undefined) => (
  <span dir="ltr" className="font-mono">
    {formatMoney(value ?? '0')}
  </span>
)

/** Accounting: services added on shipments, newest first; expenses are added from here. */
export function AccountingServicesPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canSeePrices = hasPermission(PRICES_VIEW)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [withDeleted, setWithDeleted] = useState(false)
  const [expensesOf, setExpensesOf] = useState<ShipmentServiceItem | null>(null)
  const { data, isLoading, error } = useAccountingServices({ page, per_page: 15, search: search || undefined, with_deleted: withDeleted || undefined })
  const items = getPaginatedItems(data)
  const cols = canSeePrices ? 10 : 6

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('خدمات الشحنات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('الخدمات المضافة على الشحنات من الأحدث للأقدم')} — {getTotalCount(data)} {t('خدمة')}
          </p>
        </div>
        {hasPermission(SHIPMENT_SERVICES_STORE) ? (
          <Button type="button" onClick={() => navigate('/accounting/shipments/select')}>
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
      />
      {hasPermission(SHIPMENT_SERVICES_VIEW_DELETED) ? (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={withDeleted}
            onChange={(event) => {
              setWithDeleted(event.target.checked)
              setPage(1)
            }}
          />
          {t('عرض الخدمات الملغاة')}
        </label>
      ) : null}

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الخدمات')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'date', label: t('التاريخ') },
          { key: 'shipment', label: t('الشحنة') },
          { key: 'service', label: t('الخدمة') },
          { key: 'quantity', label: t('الكمية') },
          ...(canSeePrices
            ? [
                { key: 'total', label: t('مبلغ الخدمة') },
                { key: 'driver', label: t('مبلغ السائق') },
                { key: 'expenses', label: t('المصروفات') },
                { key: 'available', label: t('المتاح') },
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
            <RegisterRow key={item.id}>
              <RegisterCell>
                <span className="text-xs text-slate-500">{item.created_at.slice(0, 10)}</span>
              </RegisterCell>
              <RegisterCell>
                <span className="block font-mono font-semibold text-slate-800">{item.shipment?.transaction_number ?? '—'}</span>
                <span className="text-xs text-slate-500">{item.shipment?.client ? localizedName(item.shipment.client) : ''}</span>
              </RegisterCell>
              <RegisterCell>
                <span className="block text-slate-800">{item.service ? localizedName(item.service) : <EmptyValue />}</span>
                {item.trip ? <span className="text-xs text-slate-500">{tripLabel(item.trip)}</span> : null}
              </RegisterCell>
              <RegisterCell>
                {Number(item.quantity)} {item.unit_label ?? ''}
              </RegisterCell>
              {canSeePrices ? (
                <>
                  <RegisterCell>{money(item.total)}</RegisterCell>
                  <RegisterCell>{money(item.driver_amount)}</RegisterCell>
                  <RegisterCell>{money(item.expenses_total)}</RegisterCell>
                  <RegisterCell>
                    <span className="font-semibold text-emerald-700">{money(item.available_amount)}</span>
                  </RegisterCell>
                </>
              ) : null}
              <RegisterCell>
                {item.is_cancelled ? (
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">{t('ملغاة')}</span>
                ) : item.invoiced_at ? (
                  <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700">{t('مفوترة')}</span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t('غير مفوترة')}</span>
                )}
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center gap-1">
                  {hasPermission(SERVICE_EXPENSES_INDEX) && !item.is_cancelled ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-teal-700 hover:bg-teal-50"
                      onClick={() => setExpensesOf(item)}
                      aria-label={`${t('المصروفات')} ${item.id}`}
                    >
                      <Wallet className="h-4 w-4" />
                      {t('المصروفات')}
                    </button>
                  ) : null}
                  {!item.is_cancelled ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-navy-700 hover:bg-navy-50"
                      onClick={() => navigate(`/accounting/shipments/${item.shipment_id}`)}
                      aria-label={`${t('خدمات الشحنة')} ${item.shipment?.transaction_number ?? ''}`}
                    >
                      {t('الشحنة')}
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>

      <ServiceExpensesDialog
        item={expensesOf ? (items.find((row) => row.id === expensesOf.id) ?? expensesOf) : null}
        onClose={() => setExpensesOf(null)}
      />
    </TransportListPageLayout>
  )
}
