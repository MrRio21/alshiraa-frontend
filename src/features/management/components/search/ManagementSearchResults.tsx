import { Loader2 } from 'lucide-react'
import type { SearchHit, SearchResponse } from '../../types/management.type'
import {
  SEARCH_GROUP_ORDER,
  SEARCH_GROUP_TO_ENTITY,
  getSearchEntityLabel,
  getSearchGroupLabel,
} from '../../utils/managementLabels'
import { flattenSearchResults, formatSearchContext } from '../../utils/searchRoutes'
import { t } from '@/i18n/t'

export function SearchResultRow({
  hit,
  active,
  onSelect,
}: {
  hit: SearchHit
  active: boolean
  onSelect: () => void
}) {
  const context = formatSearchContext(hit)
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-lg px-3 py-2 text-start transition-colors ${
        active ? 'bg-navy-50' : 'hover:bg-slate-50'
      }`}
    >
      <span className="mt-0.5 shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
        {getSearchEntityLabel(hit.entity_type || SEARCH_GROUP_TO_ENTITY.shipments)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-800">
          {hit.primary_label || `#${hit.id}`}
        </span>
        <span className="block truncate text-xs text-slate-500">
          {[hit.secondary_label, context].filter(Boolean).join(' · ') || '—'}
        </span>
      </span>
    </button>
  )
}

interface ManagementSearchResultsProps {
  query: string
  isSearchable: boolean
  isFetching: boolean
  waitingForDebounce: boolean
  isError: boolean
  data: SearchResponse | undefined
  activeIndex: number
  onSelect: (hit: SearchHit) => void
}

export function ManagementSearchResults({
  query,
  isSearchable,
  isFetching,
  waitingForDebounce,
  isError,
  data,
  activeIndex,
  onSelect,
}: ManagementSearchResultsProps) {
  const hasTyped = query.trim().length > 0
  const rows = flattenSearchResults(data)

  if (!hasTyped) {
    return (
      <p className="px-3 py-8 text-center text-sm text-slate-400">
        
        {t('اكتب رقم معاملة أو بوليصة أو اسم عميل للانتقال مباشرة')}
      </p>
    )
  }

  if (!isSearchable) {
    return <p className="px-3 py-8 text-center text-sm text-slate-400">{t('أكمل الكتابة لبدء البحث')}</p>
  }

  if ((isFetching || waitingForDebounce) && rows.length === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        
        {t('جارٍ البحث...')}
      </div>
    )
  }

  if (isError) {
    return <p className="px-3 py-8 text-center text-sm text-slate-500">{t('تعذر تنفيذ البحث. حاول مرة أخرى.')}</p>
  }

  if (rows.length === 0) {
    return <p className="px-3 py-8 text-center text-sm text-slate-500">{t('لا توجد نتائج مطابقة')}</p>
  }

  return (
    <>
      {SEARCH_GROUP_ORDER.map((group) => {
        const hits = data?.[group] ?? []
        if (hits.length === 0) return null
        return (
          <section key={group} className="mb-2">
            <h3 className="px-3 py-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
              {getSearchGroupLabel(group)}
            </h3>
            {hits.map((hit) => {
              const flatIndex = rows.findIndex(
                (row) => row.hit.entity_type === hit.entity_type && row.hit.id === hit.id
              )
              return (
                <SearchResultRow
                  key={`${hit.entity_type}-${hit.id}`}
                  hit={hit}
                  active={flatIndex === activeIndex}
                  onSelect={() => onSelect(hit)}
                />
              )
            })}
          </section>
        )
      })}
    </>
  )
}
