import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pagination } from '@/components/shared/Pagination'
import { getErrorMessage } from '@/lib/axios'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useAccessControlOverview } from '../hooks/useAccessControlOverview'
import { useAccessControlUsers } from '../hooks/useAccessControlUsers'
import {
  accessControlFiltersFromSearchParams,
  accessControlFiltersToApiParams,
  accessControlFiltersToSearchParams,
  parseCompareRoles,
  serializeCompareRoles,
  type AccessControlFilterState,
} from '../utils/accessControlFilters'
import { AccessAttentionItems } from './access-control/AccessAttentionItems'
import { AccessOverview } from './access-control/AccessOverview'
import { AccessUserFilters } from './access-control/AccessUserFilters'
import { AccessUserTable } from './access-control/AccessUserTable'
import { RoleComparePanel } from './access-control/RoleComparePanel'
import { ManagementErrorState } from './shared/ManagementState'
import { t } from '@/i18n/t'

const PER_PAGE = 25

export function AccessControlPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => accessControlFiltersFromSearchParams(searchParams), [searchParams])
  const debouncedSearch = useDebouncedValue(filters.search, 400)
  const apiParams = accessControlFiltersToApiParams({ ...filters, search: debouncedSearch }, PER_PAGE)
  const overview = useAccessControlOverview()
  const users = useAccessControlUsers(apiParams, filters.tab !== 'compare')
  const tab = filters.tab === 'compare' ? 'compare' : 'users'

  function updateFilters(next: AccessControlFilterState) {
    setSearchParams(accessControlFiltersToSearchParams(next), { replace: true })
  }

  function patchFilters(partial: Partial<AccessControlFilterState>) {
    updateFilters({ ...filters, ...partial, page: partial.page ?? 1 })
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-slate-800">{t('التحكم في الوصول')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          
          {t('مراجعة أدوار وصلاحيات المستخدمين واكتشاف إعدادات الوصول التي تحتاج إلى متابعة')}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
            tab === 'users'
              ? 'border-navy-200 bg-navy-50 text-navy-800'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
          onClick={() => patchFilters({ tab: '' })}
        >
          
          {t('حسابات الوصول')}
        </button>
        <button
          type="button"
          className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
            tab === 'compare'
              ? 'border-navy-200 bg-navy-50 text-navy-800'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
          onClick={() => patchFilters({ tab: 'compare' })}
        >
          
          {t('مقارنة الأدوار')}
        </button>
      </div>

      {tab === 'compare' ? (
        <RoleComparePanel
          selectedRoles={parseCompareRoles(filters.compare_roles)}
          onChangeRoles={(roles) => patchFilters({ compare_roles: serializeCompareRoles(roles) })}
        />
      ) : (
        <>
          {overview.isError ? (
            <ManagementErrorState
              message={getErrorMessage(overview.error, t('تعذر تحميل ملخص التحكم في الوصول'))}
              onRetry={() => void overview.refetch()}
            />
          ) : (
            <>
              <AccessOverview
                data={overview.data}
                isLoading={overview.isLoading}
                onFilter={patchFilters}
              />
              <AccessAttentionItems data={overview.data} onFilter={patchFilters} />
            </>
          )}

          <AccessUserFilters filters={filters} onChange={updateFilters} />

          {users.isError ? (
            <ManagementErrorState
              message={getErrorMessage(users.error, t('تعذر تحميل حسابات الوصول'))}
              onRetry={() => void users.refetch()}
            />
          ) : (
            <>
              <AccessUserTable items={users.data?.items ?? []} isLoading={users.isLoading} />
              <Pagination
                meta={
                  users.data?.pagination
                    ? {
                        current_page: users.data.pagination.current_page,
                        last_page: users.data.pagination.last_page,
                        from: users.data.pagination.from,
                        to: users.data.pagination.to,
                        per_page: users.data.pagination.per_page,
                        total: users.data.pagination.total,
                      }
                    : null
                }
                onPageChange={(page) => updateFilters({ ...filters, page })}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
