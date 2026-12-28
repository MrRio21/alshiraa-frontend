import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, FileText } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useCarrierContracts, useDeleteCarrierContract } from '../hooks/useCarrierContracts'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { CONTRACT_STATUS_LABELS } from '@/features/contracts/utils/contractLabels'
import type { ContractStatus } from '@/features/contracts/types/contract.type'
import { t } from '@/i18n/t'

export function CarrierContractsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 400)
  const { data, isLoading, error } = useCarrierContracts({
    page,
    per_page: 10,
    search: debouncedSearch || undefined,
    sort_by: 'created_at',
    sort_dir: 'desc',
  })
  const { mutate: deleteContract } = useDeleteCarrierContract()
  const contracts = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleDelete = (id: number, number: string) => {
    if (confirm(`هل أنت متأكد من حذف العقد "${number}"؟`)) {
      deleteContract(id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل العقود')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="list-page-header">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-800">{t('عقود الناقلين')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة العقود —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="carrier-contracts.store">
          <Link to="/carrier-contracts/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('عقد ناقل جديد')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3">
        <div className="list-filter-search max-w-md">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث برقم العقد أو اسم الناقل...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 3: 'lg', 4: 'lg', 5: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('رقم العقد')}</th>
                <th className="table-header-cell">{t('الناقل')}</th>
                <th className="table-header-cell">{t('البداية')}</th>
                <th className="table-header-cell">{t('النهاية')}</th>
                <th className="table-header-cell">{t('شروط الدفع (يوم)')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-32">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : contracts.length === 0 ? (
                <EmptyState
                  title={t('لا توجد عقود')}
                  description={t('أضف عقداً جديداً للبدء')}
                  icon={FileText}
                />
              ) : (
                contracts.map((contract) => (
                  <tr key={contract.id} className="table-row">
                    <td className="table-cell font-mono text-sm">{contract.contract_number}</td>
                    <td className="table-cell">
                      {contract.carrier?.name_ar ?? `#${contract.transport_carrier_id}`}
                    </td>
                    <td className="table-cell text-sm">{formatDate(contract.start_date)}</td>
                    <td className="table-cell text-sm">{formatDate(contract.end_date)}</td>
                    <td className="table-cell text-sm">{contract.payment_terms_days}</td>
                    <td className="table-cell">
                      <span className="badge badge-secondary">
                        {t(CONTRACT_STATUS_LABELS[contract.status as ContractStatus]) ??
                          contract.status}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Can permission="carrier-contracts.show">
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            title={t('عرض')}
                            onClick={() => navigate(`/carrier-contracts/${contract.id}`)}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </Can>
                        <Can permission="carrier-contracts.update">
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            title={t('تعديل')}
                            onClick={() => navigate(`/carrier-contracts/${contract.id}/edit`)}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </Can>
                        <Can permission="carrier-contracts.destroy">
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600"
                            title={t('حذف')}
                            onClick={() =>
                              handleDelete(contract.id, contract.contract_number)
                            }
                          >
                            <Trash2 className="w-4 h-4" />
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

      {!isLoading && contracts.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
