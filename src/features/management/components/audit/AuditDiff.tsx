import { useState } from 'react'
import type { AuditLog } from '../../types/audit.type'
import {
  EMPTY_VALUE_LABEL,
  RETAINED_COLLAPSE_THRESHOLD,
  buildAuditDiff,
  formatAuditScalar,
  type AuditDiffEntry,
  type AuditListDiff,
} from '../../utils/auditDiff'
import { REDACTED_VALUE_LABEL } from '../../utils/auditLabels'
import { t } from '@/i18n/t'

function Identifier({ value, field }: { value: unknown; field?: string }) {
  const text = formatAuditScalar(value, field)
  const ltr = typeof value === 'string' || typeof value === 'number'
  return (
    <span dir={ltr ? 'ltr' : undefined} className="break-all">
      {text}
    </span>
  )
}

function ListSection({ title, items, tone }: { title: string; items: unknown[]; tone: 'add' | 'remove' | 'keep' }) {
  const [expanded, setExpanded] = useState(tone !== 'keep')
  const collapsed = tone === 'keep' && items.length > RETAINED_COLLAPSE_THRESHOLD && !expanded
  const visible = collapsed ? items.slice(0, 0) : items

  if (items.length === 0) return null

  const toneClass =
    tone === 'add' ? 'text-emerald-700' : tone === 'remove' ? 'text-rose-700' : 'text-slate-600'

  return (
    <div>
      <p className={`text-xs font-semibold ${toneClass}`}>{title}</p>
      {collapsed ? (
        <button
          type="button"
          className="mt-1 text-xs text-navy-700 hover:underline"
          onClick={() => setExpanded(true)}
        >
          
          {t('عرض')} {items.length}  {t('عنصرًا لم تتغير')}
        </button>
      ) : (
        <ul className="mt-1 space-y-0.5">
          {visible.map((item, index) => (
            <li key={`${title}-${index}`} className="text-sm text-slate-700" dir="ltr">
              {formatAuditScalar(item)}
            </li>
          ))}
        </ul>
      )}
      {tone === 'keep' && items.length > RETAINED_COLLAPSE_THRESHOLD && expanded && (
        <button
          type="button"
          className="mt-1 text-xs text-slate-500 hover:underline"
          onClick={() => setExpanded(false)}
        >
          
          {t('إخفاء')}
        </button>
      )}
    </div>
  )
}

function ListDiff({ list }: { list: AuditListDiff }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <ListSection title={t('تمت الإضافة')} items={list.added} tone="add" />
      <ListSection title={t('تمت الإزالة')} items={list.removed} tone="remove" />
      <ListSection title={t('لم تتغير')} items={list.retained} tone="keep" />
    </div>
  )
}

function DiffEntry({ entry }: { entry: AuditDiffEntry }) {
  if (entry.kind === 'redacted') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
        <p className="text-xs font-medium text-slate-500">{t(entry.label)}</p>
        <p className="mt-1 text-sm text-slate-600">{REDACTED_VALUE_LABEL}</p>
      </div>
    )
  }

  if (entry.kind === 'list' && entry.list) {
    return (
      <div className="rounded-xl border border-slate-200 px-3 py-2.5">
        <p className="mb-2 text-xs font-medium text-slate-500">{t(entry.label)}</p>
        <ListDiff list={entry.list} />
      </div>
    )
  }

  if (entry.kind === 'object' && entry.children?.length) {
    return (
      <div className="space-y-2 rounded-xl border border-slate-200 px-3 py-2.5">
        <p className="text-xs font-medium text-slate-500">{t(entry.label)}</p>
        <div className="space-y-2">
          {entry.children.map((child) => (
            <DiffEntry key={child.key} entry={child} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-slate-200 px-3 py-2.5">
      <p className="text-xs font-medium text-slate-500">{t(entry.label)}</p>
      <p className="mt-1 text-sm text-slate-800">
        <Identifier value={entry.oldValue} field={entry.key} />
        <span className="mx-2 inline-block text-slate-400 rtl:rotate-180">→</span>
        <Identifier value={entry.newValue} field={entry.key} />
      </p>
    </div>
  )
}

interface AuditDiffProps {
  item: Pick<AuditLog, 'action' | 'old_values' | 'new_values' | 'metadata'>
}

export function AuditDiff({ item }: AuditDiffProps) {
  const { entries } = buildAuditDiff(item)

  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">{t('لا توجد قيم قديمة أو جديدة لهذا الإجراء')}</p>
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <DiffEntry key={entry.key} entry={entry} />
      ))}
    </div>
  )
}

export function AuditChangePreview({ item }: AuditDiffProps) {
  const { entries } = buildAuditDiff(item)
  const first = entries[0]
  if (!first) return <span className="text-slate-400">—</span>
  if (first.kind === 'redacted') return <span className="text-slate-500">{REDACTED_VALUE_LABEL}</span>
  if (first.kind === 'list' && first.list) {
    const parts = [
      first.list.added.length ? `+${first.list.added.length}` : null,
      first.list.removed.length ? `-${first.list.removed.length}` : null,
    ].filter(Boolean)
    return <span>{parts.join(' ') || EMPTY_VALUE_LABEL}</span>
  }
  if (first.kind === 'scalar') {
    return (
      <span className="block max-w-[16rem] truncate">
        {formatAuditScalar(first.oldValue, first.key)} <span className="inline-block rtl:rotate-180">→</span>{' '}
        {formatAuditScalar(first.newValue, first.key)}
      </span>
    )
  }
  return <span>{t(first.label)}</span>
}
