import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, FolderTree, Landmark, Loader2, Plus } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import { useAccountsChart } from '../hooks/useAccountsChart'
import type { FinanceAccount, PostingAccountKind } from '../types/financeAccount.type'
import { CreatePostingAccountDialog } from './CreatePostingAccountDialog'
import { FinanceQueryError } from './FinanceQueryError'
import { t } from '@/i18n/t'

const TYPE_LABELS: Record<string, string> = {
  asset: 'أصول',
  liability: 'خصوم',
  equity: 'حقوق ملكية',
  revenue: 'إيرادات',
  expense: 'مصروفات',
}

function collectExpandableIds(accounts: FinanceAccount[], acc: number[] = []): number[] {
  for (const account of accounts) {
    if (account.children?.length) {
      acc.push(account.id)
      collectExpandableIds(account.children, acc)
    }
  }
  return acc
}

function AccountTreeNode({
  account,
  depth,
  expandedIds,
  onToggle,
}: {
  account: FinanceAccount
  depth: number
  expandedIds: Set<number>
  onToggle: (id: number) => void
}) {
  const children = account.children ?? []
  const hasChildren = children.length > 0
  const isExpanded = expandedIds.has(account.id)
  const typeLabel = t(TYPE_LABELS[account.type ?? '']) ?? account.type ?? null
  const isSub = depth > 0
  const isParentRow = Boolean(account.is_header) || hasChildren

  return (
    <li>
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg px-2 py-2 transition-colors',
          isParentRow ? 'bg-slate-200 hover:bg-slate-300/80' : 'bg-slate-50 hover:bg-slate-100/80'
        )}
        style={{ paddingInlineStart: `${Math.min(depth, 1) * 8 + 8}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-navy-800"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t('طي') : t('توسيع')}
            onClick={() => onToggle(account.id)}
          >
            <ChevronLeft
              className={cn(
                'h-4 w-4 transition-transform duration-200',
                isExpanded && '-rotate-90'
              )}
            />
          </button>
        ) : (
          <span className="h-7 w-7 shrink-0" aria-hidden />
        )}

        <span
          className={cn(
            'min-w-[3.5rem] shrink-0 font-mono text-sm tabular-nums',
            isParentRow ? 'font-semibold text-slate-900' : 'text-slate-700'
          )}
          dir="ltr"
        >
          {account.code}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'truncate text-sm',
                isParentRow ? 'font-semibold text-slate-900' : 'text-slate-700'
              )}
            >
              {account.name_ar}
            </span>
            {account.is_header ? (
              <span className="rounded bg-slate-300/80 px-1.5 py-0.5 text-[11px] text-slate-800">
                
                {t('رئيسي')}
              </span>
            ) : isSub ? (
              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] text-slate-600">
                
                {t('فرعي')}
              </span>
            ) : null}
            {typeLabel ? (
              <span className="text-[11px] text-slate-500">{typeLabel}</span>
            ) : null}
          </div>
        </div>

        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-[11px]',
            account.is_active === false
              ? 'bg-slate-100 text-slate-500'
              : 'bg-emerald-50 text-emerald-700'
          )}
        >
          {account.is_active === false ? t('غير نشط') : t('نشط')}
        </span>
      </div>

      {hasChildren && isExpanded ? (
        <ul
          className="relative my-1.5 space-y-0.5 rounded-lg border border-slate-300 bg-white p-1.5"
          style={{ marginInlineStart: `${depth * 16 + 24}px`, marginInlineEnd: '8px' }}
        >
          {children.map((child) => (
            <AccountTreeNode
              key={child.id}
              account={child}
              depth={depth + 1}
              expandedIds={expandedIds}
              onToggle={onToggle}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function AccountsChartPage() {
  const { data, isLoading, isError, error, refetch } = useAccountsChart()
  const accounts = data ?? []
  const [createKind, setCreateKind] = useState<PostingAccountKind | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set())
  const didSeedExpand = useRef(false)

  useEffect(() => {
    if (!accounts.length || didSeedExpand.current) return
    didSeedExpand.current = true
    setExpandedIds(new Set(collectExpandableIds(accounts)))
  }, [accounts])

  const toggle = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const expandAll = () => setExpandedIds(new Set(collectExpandableIds(accounts)))
  const collapseAll = () => setExpandedIds(new Set())

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض دليل الحسابات')}
        errorMessage={t('حدث خطأ في تحميل دليل الحسابات')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Landmark className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('دليل الحسابات')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('شجرة الحسابات — أضف خزائن تحت الصندوق أو حسابات بنكية تحت البنك')}
            </p>
          </div>
        </div>
        <Can permission={FINANCE_PERMISSIONS.accountsChartStore}>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCreateKind('treasury')}
            >
              <Plus className="h-4 w-4" />
              
              {t('إضافة خزينة')}
            </button>
            <button type="button" className="btn-primary" onClick={() => setCreateKind('bank')}>
              <Plus className="h-4 w-4" />
              
              {t('إضافة حساب بنكي')}
            </button>
          </div>
        </Can>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <FolderTree className="h-4 w-4 text-navy-600" />
            
            {t('شجرة الحسابات')}
          </div>
          {!isLoading && accounts.length > 0 ? (
            <div className="flex gap-2">
              <button type="button" className="text-xs text-navy-700 hover:underline" onClick={expandAll}>
                
                {t('توسيع الكل')}
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                className="text-xs text-navy-700 hover:underline"
                onClick={collapseAll}
              >
                
                {t('طي الكل')}
              </button>
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
          </div>
        ) : accounts.length === 0 ? (
          <p className="py-16 text-center text-slate-500">{t('لا توجد حسابات')}</p>
        ) : (
          <ul className="divide-y divide-slate-50 p-2">
            {accounts.map((account) => (
              <AccountTreeNode
                key={account.id}
                account={account}
                depth={0}
                expandedIds={expandedIds}
                onToggle={toggle}
              />
            ))}
          </ul>
        )}
      </div>

      <CreatePostingAccountDialog
        open={Boolean(createKind)}
        kind={createKind}
        onOpenChange={(open) => {
          if (!open) setCreateKind(null)
        }}
      />
    </div>
  )
}
