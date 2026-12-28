import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Phone, Users } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ActiveStatusFilter, type ActiveStatusFilterValue } from '@/components/shared/ActiveStatusFilter'
import { useClients } from '../hooks/useClients'
import { useDeleteClient } from '../hooks/useDeleteClient'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { InvoiceType } from '@/features/master-data/types'
import { getInvoiceTypeShortLabel } from '../utils/clientEnums'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { PartySideBadges } from '@/features/parties/components/PartySideBadges'
import { partyPermissions } from '@/features/parties/utils/partyIdentity'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { t } from '@/i18n/t'
import type { Client } from '../types/client.type'
import type { ClientActivity } from '../types/clientActivity'
import type { ClientPageProps } from '../types/clientPage.type'

const INVOICE_STYLES: Record<InvoiceType, string> = {
  [InvoiceType.TaxInvoice]: 'badge-info',
  [InvoiceType.Simplified]: 'badge-success',
  [InvoiceType.Proforma]: 'badge-warning',
}

const COLUMN_COUNT = 7

function clientPrimaryName(client: Client): string {
  return client.name || client.name_ar
}

function clientSecondaryName(client: Client): string | null {
  const primary = clientPrimaryName(client).trim()
  const english = client.name_en?.trim()
  if (english && english !== primary) return english
  const arabic = client.name_ar?.trim()
  if (arabic && arabic !== primary) return arabic
  return null
}

export function ClientsListPage({ basePath = '/clients' }: ClientPageProps) {
  const navigate = useNavigate()
  // Inside the yards module the list is its own clients; elsewhere a filter is shown.
  const activity: ClientActivity | undefined = basePath === '/yard-clients' ? 'yards' : undefined
  const side = activity ?? 'transport'
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilterValue>('all')
  const [activityFilter, setActivityFilter] = useState<ClientActivity | ''>('')
  const debouncedSearch = useDebouncedValue(search, 400)
  const { data, isLoading, error } = useClients({
    page,
    per_page: 10,
    search: debouncedSearch || undefined,
    status: statusFilter,
    activity: activity ?? (activityFilter || undefined),
  })
  const { mutate: deleteClient } = useDeleteClient()

  const clients = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف العميل "${name}"؟`)) {
      deleteClient(id)
    }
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
    <div className="space-y-5 animate-slide-up">
      <div className="list-page-header">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{activity === 'yards' ? t('عملاء الساحات') : t('قائمة العملاء')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('إدارة بيانات العملاء —')} {total} {t('سجل')}
          </p>
        </div>
        <Can anyOf={partyPermissions('clients', 'store', side)}>
          <Link to={`${basePath}/create`}>
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              {t('عميل جديد')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
          <div className="list-filter-search">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pe-9"
              placeholder={t('البحث بالاسم أو الهاتف أو الهوية أو السجل...')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <ActiveStatusFilter
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value)
              setPage(1)
            }}
          />
          {!activity && (
            <select
              className="input w-full sm:w-40"
              aria-label={t('يتعامل مع')}
              value={activityFilter}
              onChange={(e) => {
                setActivityFilter(e.target.value as ClientActivity | '')
                setPage(1)
              }}
            >
              <option value="">{t('النقل والساحات')}</option>
              <option value="transport">{t('النقل')}</option>
              <option value="yards">{t('الساحات')}</option>
            </select>
          )}
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full table-sticky-actions">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('كود العميل')}</th>
                <th className="table-header-cell">{t('العميل')}</th>
                <th className="table-header-cell">{t('يتعامل مع')}</th>
                <th className="table-header-cell">{t('نوع الفاتورة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell">{t('الهاتف')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={COLUMN_COUNT} />
              ) : clients.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد عملاء')}
                  description={t('أضف عميلاً جديداً لبدء إدارة العلاقات التجارية')}
                  icon={Users}
                  colSpan={COLUMN_COUNT}
                  action={{
                    label: t('إضافة عميل جديد'),
                    onClick: () => navigate(`${basePath}/create`),
                  }}
                />
              ) : (
                clients.map((client) => {
                  const displayName = clientPrimaryName(client)
                  const secondaryName = clientSecondaryName(client)
                  const invoiceType = (client.invoice_type ?? 0) as InvoiceType
                  return (
                    <tr key={client.id} className="table-row">
                      <td className="table-cell">
                        <span className="font-mono text-sm font-semibold text-navy-700" dir="ltr">
                          {client.code ?? '—'}
                        </span>
                      </td>
                      <td className="table-cell whitespace-normal">
                        <div className="min-w-0 max-w-[16rem]">
                          <Can
                            anyOf={partyPermissions('clients', 'show', side)}
                            fallback={
                              <span className="block truncate font-medium text-slate-800">
                                {displayName}
                              </span>
                            }
                          >
                            <Link
                              to={`${basePath}/${client.id}`}
                              className="block truncate font-medium text-slate-800 hover:text-navy-700 hover:underline"
                            >
                              {displayName}
                            </Link>
                          </Can>
                          {secondaryName && (
                            <span dir="ltr" className="mt-0.5 block truncate text-xs text-slate-400">
                              {secondaryName}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="table-cell">
                        <PartySideBadges party={client} />
                      </td>
                      <td className="table-cell">
                        <span className={INVOICE_STYLES[invoiceType] ?? 'badge-neutral'}>
                          {getInvoiceTypeShortLabel(invoiceType)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <StatusBadge
                          variant={client.is_active ? 'success' : 'neutral'}
                          label={client.is_active ? t('نشط') : t('غير نشط')}
                        />
                      </td>
                      <td className="table-cell">
                        {client.phone ? (
                          <span className="inline-flex items-center gap-1.5" dir="ltr">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {client.phone}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Can anyOf={partyPermissions('clients', 'show', side)}>
                            <Link to={`${basePath}/${client.id}`}>
                              <button
                                type="button"
                                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                                title={t('عرض')}
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="clients.update">
                            <Link to={`${basePath}/${client.id}/edit`}>
                              <button
                                type="button"
                                className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                                title={t('تعديل')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="clients.destroy">
                            <button
                              type="button"
                              onClick={() => handleDelete(client.id, displayName)}
                              className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                              title={t('حذف')}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </Can>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && clients.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
