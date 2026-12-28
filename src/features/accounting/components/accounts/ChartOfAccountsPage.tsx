import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, FolderTree, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/store/authStore'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAccountsTree, useDeleteAccount } from '../../hooks/useAccounts'
import { ACCOUNTS_DESTROY, ACCOUNTS_STORE, ACCOUNTS_UPDATE } from '../../constants/permissions'
import type { Account } from '../../types/account.type'
import { AccountFormDialog, type AccountDialogState } from './AccountFormDialog'
import { ACCOUNT_KIND_LABELS, ACCOUNT_KIND_STYLES } from './accountLabels'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

/** Ids of every account whose subtree matches the search (to keep their path open). */
function matchingPaths(nodes: Account[], term: string, out: Set<number>): boolean {
  let any = false
  for (const node of nodes) {
    const self = node.code.includes(term) || node.name_ar.includes(term) || (node.name_en ?? '').toLowerCase().includes(term.toLowerCase())
    const below = matchingPaths(node.children ?? [], term, out)
    if (self || below) {
      out.add(node.id)
      any = true
    }
  }
  return any
}

/** Chart of accounts: the tree with add-under, rename/stop and delete. */
export function ChartOfAccountsPage() {
  const { data: tree = [], isLoading, error } = useAccountsTree()
  const remove = useDeleteAccount()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set())
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<AccountDialogState>(null)

  const term = search.trim()
  const visible = useMemo(() => {
    if (!term) return null
    const ids = new Set<number>()
    matchingPaths(tree, term, ids)
    return ids
  }, [tree, term])

  const toggle = (id: number) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderNode = (node: Account) => {
    if (visible && !visible.has(node.id)) return null
    const children = node.children ?? []
    const isOpen = visible ? true : expanded.has(node.id)

    return (
      <li key={node.id}>
        <div
          className={cn(
            'group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50',
            !node.is_active && 'opacity-50'
          )}
          style={{ paddingInlineStart: `${(node.level - 1) * 1.25 + 0.5}rem` }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              onClick={() => toggle(node.id)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label={isOpen ? t('طي') : t('توسيع')}
            >
              {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4 ltr:rotate-180" />}
            </button>
          ) : (
            <span className="w-5" />
          )}
          <span className="font-mono text-xs text-slate-500" dir="ltr">
            {node.code}
          </span>
          <span className={cn('text-sm', children.length > 0 ? 'font-semibold text-slate-800' : 'text-slate-700')}>
            {node.name_ar}
          </span>
          {node.kind !== 'general' ? (
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', ACCOUNT_KIND_STYLES[node.kind])}>
              {ACCOUNT_KIND_LABELS[node.kind]}
            </span>
          ) : null}
          {node.works_with_yards && !children.length ? (
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
              {node.works_with_transport ? t('النقل والساحات') : t('الساحات')}
            </span>
          ) : null}
          {node.is_system ? <Lock className="h-3 w-3 text-slate-400" aria-label={t('حساب نظام')} /> : null}
          {!node.is_active ? <span className="text-[11px] text-slate-500">{t('موقوف')}</span> : null}

          <div className="ms-auto flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            {hasPermission(ACCOUNTS_STORE) && node.can_add_child ? (
              <button
                type="button"
                className={cn(ACTION_BTN, 'hover:bg-emerald-50 hover:text-emerald-700')}
                onClick={() => setDialog({ mode: 'create', parent: node })}
                aria-label={`${t('إضافة حساب تحت')} ${node.name_ar}`}
              >
                <Plus className="h-4 w-4" />
              </button>
            ) : null}
            {hasPermission(ACCOUNTS_UPDATE) ? (
              <button
                type="button"
                className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                onClick={() => setDialog({ mode: 'edit', account: node })}
                aria-label={`${t('تعديل')} ${node.name_ar}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
            ) : null}
            {hasPermission(ACCOUNTS_DESTROY) && node.can_delete ? (
              <button
                type="button"
                className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                onClick={() => {
                  if (confirm(`${t('حذف الحساب')} "${node.code} — ${node.name_ar}"؟`)) remove.mutate(node.id)
                }}
                aria-label={`${t('حذف')} ${node.name_ar}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>
        {isOpen && children.length > 0 ? <ul>{children.map(renderNode)}</ul> : null}
      </li>
    )
  }

  const allGroupIds = () => {
    const ids = new Set<number>()
    const walk = (nodes: Account[]) =>
      nodes.forEach((node) => {
        if (node.children?.length) {
          ids.add(node.id)
          walk(node.children)
        }
      })
    walk(tree)
    return ids
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <FolderTree className="h-5 w-5 text-teal-700" />
            {t('دليل الحسابات')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('رقم الحساب = رقم الحساب الأب + 3 أرقام. القيود تُسجل على الحسابات الفرعية فقط.')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('ابحث برقم الحساب أو اسمه...')}
            className="w-64"
          />
          <Button type="button" variant="outline" onClick={() => setExpanded(allGroupIds())}>
            {t('توسيع الكل')}
          </Button>
          <Button type="button" variant="outline" onClick={() => setExpanded(new Set())}>
            {t('طي الكل')}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        {error ? <p className="p-4 text-sm text-red-500">{t('تعذر تحميل دليل الحسابات')}</p> : null}
        {isLoading ? <p className="p-4 text-sm text-slate-500">{t('جارٍ التحميل...')}</p> : null}
        {!isLoading && !error ? (
          <ul data-testid="chart-of-accounts">{tree.map(renderNode)}</ul>
        ) : null}
        {visible && visible.size === 0 ? <p className="p-4 text-sm text-slate-500">{t('لا توجد حسابات مطابقة')}</p> : null}
      </div>

      <AccountFormDialog state={dialog} onClose={() => setDialog(null)} />
    </TransportListPageLayout>
  )
}
