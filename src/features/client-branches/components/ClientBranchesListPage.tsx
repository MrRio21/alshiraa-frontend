import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, GitBranch } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useClientBranches } from '../hooks/useClientBranches'
import { useDeleteClientBranch } from '../hooks/useDeleteClientBranch'
import { useClients } from '@/features/clients/hooks/useClients'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { EnglishNameCell } from '@/components/shared/EnglishNameCell'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { t } from '@/i18n/t'

export function ClientBranchesListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [clientId, setClientId] = useState<number | ''>('')
  const { data, isLoading, error } = useClientBranches({
    page,
    per_page: 10,
    search: search || undefined,
    client_id: clientId === '' ? undefined : clientId,
  })
  const { data: clientsData } = useClients({ per_page: 100 })
  const { mutate: deleteClientBranch } = useDeleteClientBranch()

  const branches = getPaginatedItems(data)
  const total = getTotalCount(data)
  const clients = getPaginatedItems(clientsData)

  const clientNameMap = useMemo(() => {
    const map = new Map<number, string>()
    for (const client of clients) {
      map.set(client.id, client.name || client.name_ar)
    }
    return map
  }, [clients])

  const resolveClientName = (id: number) => clientNameMap.get(id) ?? `#${id}`

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف الفرع "${name}"؟`)) {
      deleteClientBranch(id)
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
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('العميل الفرعي')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {t('إدارة العملاء الفرعيين —')} {total}  {t('سجل')}
          </p>
        </div>
        <Can permission="sub-clients.store">
          <Link to="/client-branches/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('إضافة عميل فرعي')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card flex flex-col gap-3 px-4 py-3 sm:flex-row">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input w-full pe-9"
            placeholder={t('البحث بالاسم أو العميل...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input w-full min-w-0 sm:max-w-[240px]"
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value === '' ? '' : Number(e.target.value))
            setPage(1)
          }}
        >
          <option value="">{t('كل العملاء')}</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name || client.name_ar}
              {client.code ? ` — ${client.code}` : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 1: 'lg', 4: 'lg', 5: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell w-16">#</th>
                <th className="table-header-cell">{t('العميل الرئيسي')}</th>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الاسم بالعربية')}</th>
                <th className="table-header-cell">{t('الاسم بالإنجليزية')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={6} />
              ) : branches.length === 0 ? (
                <EmptyState
                  title={t('لا توجد فروع')}
                  description={t('أضف عميلاً فرعياً جديداً للبدء')}
                  icon={GitBranch}
                  colSpan={6}
                  action={{
                    label: t('إضافة فرع جديد'),
                    onClick: () => navigate('/client-branches/create'),
                  }}
                />
              ) : (
                branches.map((branch) => (
                  <tr key={branch.id} className="table-row">
                    <td className="table-cell font-mono text-sm text-slate-500">{branch.id}</td>
                    <td className="table-cell">
                      <Link
                        to={`/clients/${branch.client_id}`}
                        className="font-medium text-navy-700 hover:underline"
                      >
                        {branch.client?.name || resolveClientName(branch.client_id)}
                      </Link>
                    </td>
                    <td className="table-cell font-medium">{branch.name}</td>
                    <td className="table-cell">{branch.name_ar}</td>
                    <td className="table-cell">
                      <EnglishNameCell value={branch.name_en} />
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="sub-clients.show">
                          <Link to={`/client-branches/${branch.id}`}>
                            <button
                              type="button"
                              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                              title={t('عرض')}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="sub-clients.update">
                          <Link to={`/client-branches/${branch.id}/edit`}>
                            <button
                              type="button"
                              className="rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                              title={t('تعديل')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Link>
                        </Can>
                        <Can permission="sub-clients.destroy">
                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(branch.id, branch.name || branch.name_ar)
                            }
                            className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                            title={t('حذف')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && branches.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
