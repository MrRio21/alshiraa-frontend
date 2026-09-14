import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Phone, Users } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { Checkbox } from '@/components/ui/checkbox'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ActiveStatusFilter, type ActiveStatusFilterValue } from '@/components/shared/ActiveStatusFilter'
import { useClients } from '../hooks/useClients'
import { useDeleteClient } from '../hooks/useDeleteClient'
import { ClientBulkFollowUpBar } from './ClientBulkFollowUpBar'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { InvoiceType } from '@/features/master-data/types'
import { getInvoiceTypeShortLabel } from '../utils/clientEnums'
import {
  CLIENT_BULK_ASSIGN_FOLLOW_UP_PERMISSION,
  areAllVisibleClientsSelected,
  areSomeVisibleClientsSelected,
  formatClientFollowUpName,
  mergeVisibleClientSelection,
  toggleSelectedClientId,
} from '../utils/clientFollowUp'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import type { Client } from '../types/client.type'

const INVOICE_STYLES: Record<InvoiceType, string> = {
  [InvoiceType.TaxInvoice]: 'badge-info',
  [InvoiceType.Simplified]: 'badge-success',
  [InvoiceType.Proforma]: 'badge-warning',
}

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

export function ClientsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilterValue>('all')
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const selectAllRef = useRef<HTMLInputElement>(null)
  const debouncedSearch = useDebouncedValue(search, 400)
  const canBulkAssignFollowUp = useAuthStore((state) =>
    state.hasPermission(CLIENT_BULK_ASSIGN_FOLLOW_UP_PERMISSION)
  )
  const { data, isLoading, error } = useClients({
    page,
    per_page: 10,
    search: debouncedSearch || undefined,
    status: statusFilter,
  })
  const { mutate: deleteClient } = useDeleteClient()

  const clients = getPaginatedItems(data)
  const total = getTotalCount(data)
  const visibleIds = clients.map((client) => client.id)
  const allVisibleSelected = areAllVisibleClientsSelected(selectedIds, visibleIds)
  const someVisibleSelected = areSomeVisibleClientsSelected(selectedIds, visibleIds)
  const columnCount = canBulkAssignFollowUp ? 8 : 7
  const hiddenCols = canBulkAssignFollowUp ? hideCols({ 6: 'lg' }) : hideCols({ 5: 'lg' })

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected && !allVisibleSelected
    }
  }, [someVisibleSelected, allVisibleSelected])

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
          <h1 className="text-xl font-bold text-slate-800">{t('قائمة العملاء')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('إدارة بيانات العملاء —')} {total} {t('سجل')}
          </p>
        </div>
        <Can permission="clients.store">
          <Link to="/clients/create">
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
              placeholder={t('البحث بالكود أو الاسم أو الهاتف...')}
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
        </div>
        {canBulkAssignFollowUp && (
          <ClientBulkFollowUpBar selectedIds={selectedIds} onCleared={() => setSelectedIds([])} />
        )}
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hiddenCols}`}>
            <thead className="table-header">
              <tr>
                {canBulkAssignFollowUp && (
                  <th className="table-header-cell w-12">
                    <Checkbox
                      ref={selectAllRef}
                      checked={allVisibleSelected}
                      disabled={isLoading || clients.length === 0}
                      aria-label={t('تحديد كل الصفوف الظاهرة')}
                      onChange={() =>
                        setSelectedIds((current) =>
                          mergeVisibleClientSelection(current, visibleIds, !allVisibleSelected)
                        )
                      }
                    />
                  </th>
                )}
                <th className="table-header-cell">{t('كود العميل')}</th>
                <th className="table-header-cell">{t('العميل')}</th>
                <th className="table-header-cell">{t('نوع الفاتورة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell">{t('الهاتف')}</th>
                <th className="table-header-cell">{t('مسؤول المتابعة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={columnCount} />
              ) : clients.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد عملاء')}
                  description={t('أضف عميلاً جديداً لبدء إدارة العلاقات التجارية')}
                  icon={Users}
                  colSpan={columnCount}
                  action={{
                    label: t('إضافة عميل جديد'),
                    onClick: () => navigate('/clients/create'),
                  }}
                />
              ) : (
                clients.map((client) => {
                  const selected = selectedIds.includes(client.id)
                  const displayName = clientPrimaryName(client)
                  const secondaryName = clientSecondaryName(client)
                  const invoiceType = (client.invoice_type ?? 0) as InvoiceType
                  return (
                    <tr
                      key={client.id}
                      className={cn(
                        'table-row',
                        selected &&
                          'bg-[#1B4F9C]/[0.06] hover:bg-[#1B4F9C]/10 [&>td:last-child]:bg-[#EEF3FA]'
                      )}
                    >
                      {canBulkAssignFollowUp && (
                        <td className="table-cell">
                          <Checkbox
                            checked={selected}
                            aria-label={t('تحديد العميل')}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              e.stopPropagation()
                              setSelectedIds((current) =>
                                toggleSelectedClientId(current, client.id)
                              )
                            }}
                          />
                        </td>
                      )}
                      <td className="table-cell">
                        <span className="font-mono text-sm font-semibold text-navy-700" dir="ltr">
                          {client.code ?? '—'}
                        </span>
                      </td>
                      <td className="table-cell whitespace-normal">
                        <div className="min-w-0 max-w-[16rem]">
                          <Can
                            permission="clients.show"
                            fallback={
                              <span className="block truncate font-medium text-slate-800">
                                {displayName}
                              </span>
                            }
                          >
                            <Link
                              to={`/clients/${client.id}`}
                              className="block truncate font-medium text-slate-800 hover:text-[#1B4F9C] hover:underline"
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
                      <td className="table-cell max-w-[11rem]">
                        {client.default_follow_up_user?.name ? (
                          <span className="block truncate">
                            {client.default_follow_up_user.name}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            {formatClientFollowUpName(client)}
                          </span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Can permission="clients.show">
                            <Link to={`/clients/${client.id}`}>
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
                            <Link to={`/clients/${client.id}/edit`}>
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
