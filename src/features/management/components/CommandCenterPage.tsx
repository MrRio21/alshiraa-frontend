import { RefreshCw } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { Can } from '@/components/shared/Can'
import {
  MANAGEMENT_EXCEPTIONS_VIEW,
  MANAGEMENT_SEARCH_USE,
} from '../constants/permissions'
import { useCommandCenter } from '../hooks/useCommandCenter'
import { useManagementExceptions } from '../hooks/useManagementExceptions'
import { formatGeneratedAt } from '../utils/aging'
import { DepartmentSummaryTable } from './command-center/DepartmentSummaryTable'
import { ExceptionsPreview } from './command-center/ExceptionsPreview'
import { ExecutiveSnapshot } from './command-center/ExecutiveSnapshot'
import { StageFlow } from './command-center/StageFlow'
import { ManagementSearch } from './search/ManagementSearch'
import { ManagementErrorState, ManagementSkeleton } from './shared/ManagementState'
import { t } from '@/i18n/t'

const PREVIEW_PARAMS = { page: 1, per_page: 6 } as const

export function CommandCenterPage() {
  const commandCenter = useCommandCenter()
  const exceptionsPreview = useManagementExceptions(PREVIEW_PARAMS)

  const isLoading = commandCenter.isLoading
  const isError = commandCenter.isError

  function refresh() {
    void commandCenter.refetch()
    void exceptionsPreview.refetch()
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <ManagementSkeleton rows={6} />
      </div>
    )
  }

  if (isError || !commandCenter.data) {
    return (
      <ManagementErrorState
        message={getErrorMessage(commandCenter.error, t('تعذر تحميل مركز التحكم'))}
        onRetry={() => void commandCenter.refetch()}
      />
    )
  }

  const snapshot = commandCenter.data

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('مركز التحكم')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('نظرة مباشرة على حالة العمليات وما يحتاج إلى تدخل')}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            
            {t('آخر تحديث')} {formatGeneratedAt(snapshot.generated_at)}
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={refresh}
          disabled={commandCenter.isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${commandCenter.isFetching ? 'animate-spin' : ''}`} />
          
          {t('تحديث')}
        </button>
      </header>

      <Can permission={MANAGEMENT_SEARCH_USE}>
        <ManagementSearch variant="hero" />
      </Can>

      <ExecutiveSnapshot
        shipments={snapshot.shipments}
        openExceptions={exceptionsPreview.data?.pagination.total ?? null}
      />

      <StageFlow commandCenter={snapshot} />

      <Can permission={MANAGEMENT_EXCEPTIONS_VIEW}>
        {exceptionsPreview.isError ? (
          <ManagementErrorState
            message={getErrorMessage(exceptionsPreview.error, t('تعذر تحميل الحالات'))}
            onRetry={() => void exceptionsPreview.refetch()}
          />
        ) : exceptionsPreview.isLoading ? (
          <div className="card p-5">
            <ManagementSkeleton rows={3} />
          </div>
        ) : (
          <ExceptionsPreview
            items={exceptionsPreview.data?.items ?? []}
            total={exceptionsPreview.data?.pagination.total ?? 0}
          />
        )}
      </Can>

      <DepartmentSummaryTable departments={snapshot.departments} />
    </div>
  )
}
