import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pagination } from '@/components/shared/Pagination'
import { getErrorMessage } from '@/lib/axios'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useManagementAuditLogs } from '../hooks/useManagementAuditLogs'
import {
  EMPTY_AUDIT_FILTERS,
  auditFiltersFromSearchParams,
  auditFiltersToApiParams,
  auditFiltersToSearchParams,
  countActiveAuditFilters,
  type AuditFilterState,
} from '../utils/auditFilters'
import type { AuditLog } from '../types/audit.type'
import { AuditDetailDrawer } from './audit/AuditDetailDrawer'
import { AuditFilters } from './audit/AuditFilters'
import { AuditTable } from './audit/AuditTable'
import { ManagementErrorState } from './shared/ManagementState'
import { t } from '@/i18n/t'

const PER_PAGE = 25

export function AuditPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selected, setSelected] = useState<AuditLog | null>(null)
  const filters = useMemo(
    () => auditFiltersFromSearchParams(searchParams),
    [searchParams]
  )
  const debouncedSearch = useDebouncedValue(filters.search, 400)
  const queryFilters = { ...filters, search: debouncedSearch }
  const apiParams = auditFiltersToApiParams(queryFilters, PER_PAGE)
  const query = useManagementAuditLogs(apiParams)
  const activeCount = countActiveAuditFilters(filters)

  function updateFilters(next: AuditFilterState) {
    setSearchParams(auditFiltersToSearchParams(next), { replace: true })
  }

  const items = query.data?.items ?? []
  const pagination = query.data?.pagination
  const hasFilters = activeCount > 0

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-slate-800">{t('سجل النشاط')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          
          {t('سجل مركزي للتغييرات والإجراءات المهمة داخل النظام')}
        </p>
      </header>

      <AuditFilters filters={filters} onChange={updateFilters} />

      {query.isError ? (
        <ManagementErrorState
          message={getErrorMessage(query.error, t('تعذر تحميل سجل النشاط'))}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <AuditTable
            items={items}
            isLoading={query.isLoading}
            onSelect={setSelected}
            emptyTitle={hasFilters ? t('لا توجد نتائج مطابقة للفلاتر الحالية') : t('لا توجد سجلات نشاط حتى الآن')}
            emptyDescription={
              hasFilters
                ? t('جرّب مسح الفلاتر أو توسيع الفترة الزمنية')
                : t('ستظهر هنا الإجراءات الإدارية والحساسة بعد حدوثها')
            }
            onResetFilters={hasFilters ? () => updateFilters({ ...EMPTY_AUDIT_FILTERS }) : undefined}
          />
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

      <AuditDetailDrawer
        item={selected}
        open={selected != null}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      />
    </div>
  )
}
