import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Building2,
  Phone,
  Mail,
  Users,
  UserCheck,
} from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useClients } from '../hooks/useClients'
import { useDeleteClient } from '../hooks/useDeleteClient'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { InvoiceType } from '@/features/master-data/types'
import {
  getClientActiveLabel,
  getClientActiveStyle,
  getInvoiceTypeShortLabel,
  parseCreditLimit,
} from '../utils/clientEnums'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

const INVOICE_STYLES: Record<InvoiceType, string> = {
  [InvoiceType.TaxInvoice]: 'bg-blue-100 text-blue-800',
  [InvoiceType.Simplified]: 'bg-green-100 text-green-800',
  [InvoiceType.Proforma]: 'bg-amber-100 text-amber-800',
}

function InvoiceBadge({ type }: { type: number }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
        INVOICE_STYLES[type as InvoiceType] ?? 'bg-slate-100 text-slate-700'
      }`}
    >
      {getInvoiceTypeShortLabel(type)}
    </span>
  )
}

type StatusFilter = 'all' | 'active' | 'inactive'

export function ClientsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const { data, isLoading, error } = useClients({
    page,
    per_page: 10,
    search: search || undefined,
    status: statusFilter,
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
    <div className="space-y-6 animate-slide-up">
      <div className="list-page-header">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{t('قائمة العملاء')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة بيانات العملاء —')} {total}  {t('سجل')}</p>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
            <Building2 className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{total}</p>
            <p className="text-xs text-slate-500">{t('إجمالي العملاء')}</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
            <UserCheck className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {clients.filter((c) => c.is_active).length}
            </p>
            <p className="text-xs text-slate-500">{t('نشطون (هذه الصفحة)')}</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
            <Phone className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {clients.filter((c) => c.phone).length}
            </p>
            <p className="text-xs text-slate-500">{t('لديهم هاتف (هذه الصفحة)')}</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
            <Mail className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">
              {clients.filter((c) => c.email).length}
            </p>
            <p className="text-xs text-slate-500">{t('لديهم بريد (هذه الصفحة)')}</p>
          </div>
        </div>
      </div>

      <div className="card px-4 py-3 flex flex-col sm:flex-row gap-3">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9 w-full"
            placeholder={t('البحث بالكود أو الاسم أو الهاتف...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input w-full min-w-0 sm:max-w-[180px]"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as StatusFilter)
            setPage(1)
          }}
        >
          <option value="all">{t('كل الحالات')}</option>
          <option value="active">{t('نشط')}</option>
          <option value="inactive">{t('غير نشط')}</option>
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 4: 'lg', 5: 'xl', 6: 'xl', 7: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('كود العميل')}</th>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell">{t('التواصل')}</th>
                <th className="table-header-cell">{t('الدولة')}</th>
                <th className="table-header-cell">{t('المالية')}</th>
                <th className="table-header-cell">{t('مسؤول المتابعة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : clients.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد عملاء')}
                  description={t('أضف عميلاً جديداً لبدء إدارة العلاقات التجارية')}
                  icon={Users}
                  colSpan={8}
                  action={{
                    label: t('إضافة عميل جديد'),
                    onClick: () => navigate('/clients/create'),
                  }}
                />
              ) : (
                clients.map((client) => {
                  const creditLimit = parseCreditLimit(client.credit_limit)
                  return (
                    <tr key={client.id} className="table-row">
                      <td className="table-cell align-top">
                        <div className="font-bold text-navy-700 mono text-sm">
                          {client.code ?? '—'}
                        </div>
                        <div className="mt-1.5">
                          <InvoiceBadge type={client.invoice_type ?? 0} />
                        </div>
                      </td>
                      <td className="table-cell align-top">
                        <div className="font-medium">{client.name || client.name_ar}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{client.name_ar}</div>
                        {client.name_en && (
                          <div className="text-xs text-slate-400 mt-0.5" dir="ltr">
                            {client.name_en}
                          </div>
                        )}
                        {client.group_type && (
                          <div className="text-xs text-slate-400 mt-1">{client.group_type}</div>
                        )}
                      </td>
                      <td className="table-cell align-top">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${getClientActiveStyle(client.is_active)}`}
                        >
                          {getClientActiveLabel(client.is_active)}
                        </span>
                      </td>
                      <td className="table-cell align-top">
                        <div className="space-y-1.5 text-sm">
                          {client.phone ? (
                            <div className="flex items-center gap-2" dir="ltr">
                              <Phone className="h-3 w-3 text-slate-400 flex-shrink-0" />
                              {client.phone}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {client.email && (
                            <div className="flex items-center gap-2" dir="ltr">
                              <Mail className="h-3 w-3 text-slate-400 flex-shrink-0" />
                              {client.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="table-cell align-top text-sm">
                        {client.country?.name_ar ?? (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="table-cell align-top text-sm">
                        <div className="space-y-1">
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-500">{t('حد الائتمان:')}</span>
                            <span className="font-medium">
                              {creditLimit != null
                                ? `${creditLimit.toLocaleString(getDateLocale())} ر.س`
                                : '—'}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-500">{t('أيام:')}</span>
                            <span className="font-medium">{client.credit_days ?? '—'}</span>
                          </div>
                          {client.tax_number && (
                            <div className="text-xs text-slate-400" dir="ltr">
                              VAT: {client.tax_number}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="table-cell align-top text-sm">
                        {client.default_follow_up_user?.name ?? (
                          <span className="text-slate-400">
                            #{client.default_follow_up_user_id}
                          </span>
                        )}
                      </td>
                      <td className="table-cell align-top">
                        <div className="flex items-center gap-1">
                          <Can permission="clients.show">
                            <Link to={`/clients/${client.id}`}>
                              <button
                                type="button"
                                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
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
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                title={t('تعديل')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="clients.destroy">
                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(client.id, client.name || client.name_ar)
                              }
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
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
