import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronLeft, FolderTree, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/store/authStore'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAccountsTree, useDeleteAccount } from '../../hooks/useAccounts'
import type { ChartOf } from '../../api/accountsService'
import { ACCOUNTS_DESTROY, ACCOUNTS_STORE, ACCOUNTS_UPDATE, YARD_ACCOUNTS_DESTROY, YARD_ACCOUNTS_STORE, YARD_ACCOUNTS_UPDATE } from '../../constants/permissions'
import { ONE_SIDED_KINDS, type Account } from '../../types/account.type'
import { AccountFormDialog, type AccountDialogState } from './AccountFormDialog'
import { ACCOUNT_KIND_LABELS, ACCOUNT_KIND_STYLES } from './accountLabels'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

const PERMISSIONS = {
  company: { store: ACCOUNTS_STORE, update: ACCOUNTS_UPDATE, destroy: ACCOUNTS_DESTROY },
  yards: { store: YARD_ACCOUNTS_STORE, update: YARD_ACCOUNTS_UPDATE, destroy: YARD_ACCOUNTS_DESTROY },
}

/** A cash box, bank or wallet both sides still use, from before each had its own. */
const isShared = (node: Account) =>
  Boolean(node.works_with_transport && node.works_with_yards) && ONE_SIDED_KINDS.includes(node.kind) && !node.children?.length

function sharedAccounts(nodes: Account[]): Account[] {
  return nodes.flatMap((node) => [...(isShared(node) ? [node] : []), ...sharedAccounts(node.children ?? [])])
}

function groupIds(nodes: Account[], out = new Set<number>()): Set<number> {
  for (const node of nodes) {
    if (node.children?.length) {
      out.add(node.id)
      groupIds(node.children, out)
    }
  }
  return out
}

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

const NO_ACCOUNTS: Account[] = []

/** Chart of accounts: the tree with add-under, rename/stop and delete. The yards' holds their own accounts only. */
export function ChartOfAccountsPage({ of = 'company' }: { of?: ChartOf }) {
  const { data: tree = NO_ACCOUNTS, isLoading, error } = useAccountsTree(of)
  const remove = useDeleteAccount(of)
  const permissions = PERMISSIONS[of]
  const hasPermission = useAuthStore((state) => state.hasPermission)
  // the yards' chart is short: it opens whole
  const [toggled, setExpanded] = useState<Set<number> | null>(null)
  const expanded = useMemo(() => toggled ?? (of === 'yards' ? groupIds(tree) : new Set<number>()), [toggled, of, tree])
  const shared = useMemo(() => (of === 'company' ? sharedAccounts(tree) : NO_ACCOUNTS), [of, tree])
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState<AccountDialogState>(null)

  const term = search.trim()
  const visible = useMemo(() => {
    if (!term) return null
    const ids = new Set<number>()
    matchingPaths(tree, term, ids)
    return ids
  }, [tree, term])

  const toggle = (id: number) => {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpanded(next)
  }

  const renderNode = (node: Account) => {
    if (visible && !visible.has(node.id)) return null
    const children = node.children ?? []
    const isOpen = visible ? true : expanded.has(node.id)

    return (
      <li key={node.id}>
        <div
          className={cn(
            'group flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg px-2 py-1.5 hover:bg-slate-50',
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
          {of === 'company' && node.works_with_yards && !children.length ? (
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', isShared(node) ? 'bg-amber-50 text-amber-700' : 'bg-teal-50 text-teal-700')}>
              {node.works_with_transport ? t('النقل والساحات') : t('الساحات')}
            </span>
          ) : null}
          {of === 'yards' && node.can_edit && ONE_SIDED_KINDS.includes(node.kind) && !children.length ? (
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
              {node.yards?.length ? node.yards.map((yard) => localizedName(yard)).join('، ') : t('كل الساحات')}
            </span>
          ) : null}
          {node.is_system ? <Lock className="h-3 w-3 text-slate-400" aria-label={t('حساب نظام')} /> : null}
          {!node.is_active ? <span className="text-[11px] text-slate-500">{t('موقوف')}</span> : null}

          <div className="ms-auto flex items-center gap-1 transition-opacity focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
            {hasPermission(permissions.store) && node.can_add_child ? (
              <button
                type="button"
                className={cn(ACTION_BTN, 'hover:bg-emerald-50 hover:text-emerald-700')}
                onClick={() => setDialog({ mode: 'create', parent: node })}
                aria-label={`${t('إضافة حساب تحت')} ${node.name_ar}`}
              >
                <Plus className="h-4 w-4" />
              </button>
            ) : null}
            {hasPermission(permissions.update) && node.can_edit !== false ? (
              <button
                type="button"
                className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                onClick={() => setDialog({ mode: 'edit', account: node })}
                aria-label={`${t('تعديل')} ${node.name_ar}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
            ) : null}
            {hasPermission(permissions.destroy) && node.can_delete ? (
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

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <FolderTree className="h-5 w-5 text-teal-700" />
            {of === 'yards' ? t('دليل حسابات الساحات') : t('دليل الحسابات')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {of === 'yards'
              ? t('خزن الساحات وبنوكها وعملاؤها وموردوها وإيراداتها ومصروفاتها فقط، دون حسابات النقل.')
              : t('رقم الحساب = رقم الحساب الأب + 3 أرقام. القيود تُسجل على الحسابات الفرعية فقط.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('ابحث برقم الحساب أو اسمه...')}
            className="w-full sm:w-64"
          />
          <Button type="button" variant="outline" onClick={() => setExpanded(groupIds(tree))}>
            {t('توسيع الكل')}
          </Button>
          <Button type="button" variant="outline" onClick={() => setExpanded(new Set())}>
            {t('طي الكل')}
          </Button>
        </div>
      </div>

      {shared.length > 0 ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {t('هذه الحسابات مشتركة بين النقل والساحات. يُرجى تعديل كل منها وتحديد جهته:')}{' '}
            <span className="font-semibold">{shared.map((account) => account.name_ar).join('، ')}</span>
          </span>
        </p>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        {error ? <p className="p-4 text-sm text-red-500">{t('تعذر تحميل دليل الحسابات')}</p> : null}
        {isLoading ? <p className="p-4 text-sm text-slate-500">{t('جارٍ التحميل...')}</p> : null}
        {!isLoading && !error ? (
          <ul data-testid="chart-of-accounts">{tree.map(renderNode)}</ul>
        ) : null}
        {visible && visible.size === 0 ? <p className="p-4 text-sm text-slate-500">{t('لا توجد حسابات مطابقة')}</p> : null}
      </div>

      <AccountFormDialog of={of} state={dialog} onClose={() => setDialog(null)} />
    </TransportListPageLayout>
  )
}
