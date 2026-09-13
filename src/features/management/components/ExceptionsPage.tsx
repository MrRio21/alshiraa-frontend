import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pagination } from '@/components/shared/Pagination'
import { getErrorMessage } from '@/lib/axios'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useManagementExceptions } from '../hooks/useManagementExceptions'
import {
  exceptionFiltersFromSearchParams,
  exceptionFiltersToApiParams,
  exceptionFiltersToSearchParams,
  type ExceptionFilterState,
} from '../utils/exceptionFilters'
import { MANAGEMENT_EXCEPTION_SEVERITIES } from '../types/management.type'
import { getSeverityLabel } from '../utils/managementLabels'
import { ExceptionFilters } from './exceptions/ExceptionFilters'
import { ExceptionTable } from './exceptions/ExceptionTable'
import { ManagementErrorState } from './shared/ManagementState'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

const PER_PAGE = 25

export function ExceptionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(
    () => exceptionFiltersFromSearchParams(searchParams),
    [searchParams]
  )
  const debouncedSearch = useDebouncedValue(filters.search, 400)
  const queryFilters = { ...filters, search: debouncedSearch }
  const apiParams = exceptionFiltersToApiParams(queryFilters, PER_PAGE)
  const query = useManagementExceptions(apiParams)

  function updateFilters(next: ExceptionFilterState) {
    setSearchParams(exceptionFiltersToSearchParams(next), { replace: true })
  }

  const items = query.data?.items ?? []
  const pagination = query.data?.pagination

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-slate-800">{t('التنبيهات التشغيلية')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          
          {t('الحالات التي تحتاج متابعة إدارية دون تقييم أداء الموظفين')}
        </p>
      </header>

      <section className="flex flex-wrap items-end gap-4">
        <div className="me-4">
          <p className="text-3xl font-bold tabular-nums text-navy-900">
            {(pagination?.total ?? 0).toLocaleString(getDateLocale())}
          </p>
          <p className="text-xs text-slate-500">{t('حالات مفتوحة')}</p>
        </div>
        {MANAGEMENT_EXCEPTION_SEVERITIES.map((severity) => (
          <button
            key={severity}
            type="button"
            onClick={() =>
              updateFilters({
                ...filters,
                severity: filters.severity === severity ? '' : severity,
                page: 1,
              })
            }
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              filters.severity === severity
                ? 'border-navy-200 bg-navy-50 text-navy-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {getSeverityLabel(severity)}
          </button>
        ))}
      </section>

      <ExceptionFilters filters={filters} onChange={updateFilters} />

      {query.isError ? (
        <ManagementErrorState
          message={getErrorMessage(query.error, t('تعذر تحميل التنبيهات التشغيلية'))}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <ExceptionTable items={items} isLoading={query.isLoading} />
          <Pagination
            meta={
              pagination
                ? {
                    current_page: pagination.current_page,
                    last_page: pagination.last_page,
                    from: pagination.from,
                    to: pagination.to,
                    per_page: pagination.per_page,
                    total: pagination.total,
                  }
                : null
            }
            onPageChange={(page) => updateFilters({ ...filters, page })}
          />
        </>
      )}
    </div>
  )
}
