import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FilePlus2, PackageCheck } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { useReadyToInvoice } from '../../hooks/useClientInvoices'

const COLS = 5

/** Every client's shipments with completed trips or services not yet invoiced; one click opens the invoice form on it. */
export function ReadyToInvoiceTab() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useReadyToInvoice({ page, per_page: 15, search: search || undefined })
  const shipments = getPaginatedItems(data)

  return (
    <div className="space-y-3">
      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم المعاملة أو البوليصة أو الحاوية أو اسم العميل...')}
        panelId="ready-to-invoice-filters"
      />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الشحنات الجاهزة للفوترة')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 4: 'lg' })}
        columns={[
          { key: 'shipment', label: t('الشحنة') },
          { key: 'client', label: t('العميل') },
          { key: 'ready', label: t('جاهز للفوترة') },
          { key: 'completed', label: t('آخر رحلة مكتملة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && shipments.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : shipments.length === 0 ? (
          <EmptyState
            title={search ? t('لا توجد شحنات مطابقة') : t('لا توجد شحنات جاهزة للفوترة')}
            description={t('تظهر هنا الشحنات التي فيها رحلات مكتملة أو خدمات لم تُفوتر بعد')}
            icon={PackageCheck}
            colSpan={COLS}
          />
        ) : (
          shipments.map((shipment) => (
            <RegisterRow key={shipment.id}>
              <RegisterCell>
                <span className="block font-mono font-semibold text-slate-800">{shipment.transaction_number}</span>
                {shipment.bl_number ? <span className="block font-mono text-[11px] text-slate-500">{shipment.bl_number}</span> : null}
              </RegisterCell>
              <RegisterCell>{shipment.client ? localizedName(shipment.client) : '—'}</RegisterCell>
              <RegisterCell>
                <div className="flex flex-wrap gap-1">
                  {shipment.billable_trips > 0 ? (
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                      {shipment.billable_trips} {t('رحلة')}
                    </span>
                  ) : null}
                  {shipment.billable_services > 0 ? (
                    <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                      {shipment.billable_services} {t('خدمة')}
                    </span>
                  ) : null}
                </div>
              </RegisterCell>
              <RegisterCell>
                <span className="text-xs tabular-nums text-slate-500">{shipment.last_completed_at ? formatDate(shipment.last_completed_at) : '—'}</span>
              </RegisterCell>
              <RegisterCell actions>
                <Link
                  to={`/accounting/client-invoices/new?shipment_id=${shipment.id}`}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
                  aria-label={`${t('إصدار فاتورة')} ${shipment.transaction_number}`}
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  {t('إصدار فاتورة')}
                </Link>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>
    </div>
  )
}
