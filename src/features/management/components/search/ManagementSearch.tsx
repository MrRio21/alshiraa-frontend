import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useAuthStore } from '@/store/authStore'
import { Can } from '@/components/shared/Can'
import { MANAGEMENT_SEARCH_USE } from '../../constants/permissions'
import { useManagementSearch } from '../../hooks/useManagementSearch'
import type { SearchHit } from '../../types/management.type'
import { isSearchableQuery } from '../../utils/searchQuery'
import { getSearchResultPath } from '../../utils/searchRoutes'
import { flattenSearchResults } from '../../utils/searchRoutes'
import { ManagementSearchResults } from './ManagementSearchResults'
import { t } from '@/i18n/t'

interface ManagementSearchProps {
  variant?: 'header' | 'hero'
}

function SearchPalette({
  onOpenChange,
  initialQuery = '',
}: {
  onOpenChange: (open: boolean) => void
  initialQuery?: string
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState(initialQuery)
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const { data, isFetching, isError, isSearchable, debouncedQuery } = useManagementSearch(query, true)
  const [indexForQuery, setIndexForQuery] = useState(debouncedQuery)

  if (indexForQuery !== debouncedQuery) {
    setIndexForQuery(debouncedQuery)
    setActiveIndex(0)
  }

  const rows = useMemo(() => flattenSearchResults(data), [data])
  const waitingForDebounce = query.trim().length > 0 && isSearchableQuery(query) && query.trim() !== debouncedQuery

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(timer)
  }, [])

  function openHit(hit: SearchHit) {
    const path = getSearchResultPath(hit)
    if (!path) return
    onOpenChange(false)
    navigate(path)
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, Math.max(rows.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && rows[activeIndex]) {
      event.preventDefault()
      openHit(rows[activeIndex].hit)
    }
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-h-[calc(100dvh-2rem)] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <DialogTitle className="sr-only">{t('البحث في النظام')}</DialogTitle>
        <DialogDescription className="sr-only">
          
          {t('ابحث في الشحنات والعملاء وأوامر النقل والرحلات والمركبات والفواتير')}
        </DialogDescription>
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('ابحث برقم المعاملة أو البوليصة أو العميل...')}
            className="w-full border-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
          {query && (
            <button type="button" className="btn-ghost btn-sm px-1.5" onClick={() => setQuery('')}>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="max-h-[min(28rem,calc(100dvh-8rem))] overflow-y-auto p-2">
          <ManagementSearchResults
            query={query}
            isSearchable={isSearchable}
            isFetching={isFetching}
            waitingForDebounce={waitingForDebounce}
            isError={isError}
            data={data}
            activeIndex={activeIndex}
            onSelect={openHit}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function ManagementSearch({ variant = 'header' }: ManagementSearchProps) {
  const canSearch = useAuthStore((state) => state.hasPermission(MANAGEMENT_SEARCH_USE))
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!canSearch) return
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [canSearch])

  return (
    <Can permission={MANAGEMENT_SEARCH_USE}>
      {variant === 'hero' ? (
        <div className="relative">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            placeholder={t('ابحث في الشحنات والعملاء وأوامر النقل والفواتير...')}
            className="input pe-10"
            readOnly
          />
        </div>
      ) : (
        <button type="button" className="btn-ghost btn-sm gap-2 px-2 sm:px-3" aria-label={t('بحث سريع')} onClick={() => setOpen(true)}>
          <Search className="h-4 w-4" />
          <span className="hidden text-xs text-slate-400 sm:inline">{t('بحث سريع...')}</span>
          <kbd className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-400 md:inline">⌘K</kbd>
        </button>
      )}
      {open ? <SearchPalette onOpenChange={setOpen} initialQuery={draft} /> : null}
    </Can>
  )
}
