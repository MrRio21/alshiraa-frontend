import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Anchor } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { usePorts, useDeletePort } from '../hooks/usePorts'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ActiveStatusFilter, type ActiveStatusFilterValue } from '@/components/shared/ActiveStatusFilter'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import {
  getPortFacilityType,
  getPortFacilityIcon,
  getPortFacilityLabel,
} from '../utils/portFacilityType'
import type { PortType } from '../types/port.type'
import { t } from '@/i18n/t'

function countryLabel(port: {
  country?: { name_ar?: string } | null
  country_id?: number | null
}): string {
  if (port.country && typeof port.country === 'object' && port.country.name_ar) {
    return port.country.name_ar
  }
  return port.country_id ? `#${port.country_id}` : '—'
}

export function PortsListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const createdCode =
    (location.state as { createdCode?: string } | null)?.createdCode?.trim() ?? ''
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState(createdCode)
  const [portType, setPortType] = useState<PortType | ''>('')
  const [status, setStatus] = useState<ActiveStatusFilterValue>('all')
  const { data, isLoading, error } = usePorts({
    page,
    per_page: 10,
    search: search || undefined,
    port_type: portType || undefined,
    status,
  })
  const { mutate: deletePort } = useDeletePort()
  const ports = getPaginatedItems(data)
  const total = getTotalCount(data)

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
          <h1 className="text-xl font-bold text-slate-800">{t('الموانئ')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة الموانئ —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="ports.store">
          <Link to="/ports/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('إضافة ميناء')}
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap gap-3 items-center">
        <div className="list-filter-search">
          <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pe-9"
            placeholder={t('البحث بالكود أو الاسم...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input w-full min-w-0 sm:w-40"
          value={portType}
          onChange={(e) => {
            setPortType(e.target.value as PortType | '')
            setPage(1)
          }}
        >
          <option value="">{t('كل الأنواع')}</option>
          <option value="sea">{t('بحري')}</option>
          <option value="air">{t('جوي')}</option>
          <option value="land">{t('بري')}</option>
        </select>
        <ActiveStatusFilter
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
        />
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 4: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('النوع')}</th>
                <th className="table-header-cell">{t('الكود')}</th>
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('الدولة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-28">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={6} />
              ) : ports.length === 0 ? (
                <EmptyState
                  title={t('لا توجد موانئ')}
                  description={t('أضف ميناءً جديداً للبدء')}
                  icon={Anchor}
                  colSpan={6}
                  action={{
                    label: t('إضافة ميناء'),
                    onClick: () => navigate('/ports/create'),
                  }}
                />
              ) : (
                ports.map((port) => {
                  const facilityType = getPortFacilityType(port)
                  const FacilityIcon = getPortFacilityIcon(facilityType)
                  const active = isEntityActive(port)
                  return (
                    <tr key={port.id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <FacilityIcon className="h-4 w-4 text-slate-500" />
                          <span className="text-xs text-slate-500">
                            {getPortFacilityLabel(facilityType)}
                          </span>
                        </div>
                      </td>
                      <td className="table-cell font-mono text-sm">{port.code}</td>
                      <td className="table-cell">
                        <div className="font-medium">{port.name_ar}</div>
                        {port.name_en && (
                          <div className="text-xs text-slate-400" dir="ltr">
                            {port.name_en}
                          </div>
                        )}
                      </td>
                      <td className="table-cell">{countryLabel(port)}</td>
                      <td className="table-cell">
                        <StatusBadge
                          variant={active ? 'success' : 'danger'}
                          label={active ? t('نشط') : t('غير نشط')}
                        />
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Can permission="ports.update">
                            <Link to={`/ports/${port.id}/edit`}>
                              <button
                                type="button"
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                                title={t('تعديل')}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </Link>
                          </Can>
                          <Can permission="ports.destroy">
                            <button
                              type="button"
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                              title={t('حذف')}
                              onClick={() => {
                                if (confirm(`حذف الميناء "${port.name_ar}"؟`)) {
                                  deletePort(port.id)
                                }
                              }}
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

      {!isLoading && ports.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
