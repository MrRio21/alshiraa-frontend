import { useMemo, useState } from 'react'
import { Search, ShieldCheck } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldInput } from '@/components/ui/field-input'
import {
  filterPermissionGroups,
  getPermissionActionDisplay,
  getPermissionGroupLabel,
} from '@/features/permissions/utils/permissionGrouping'
import type { PermissionGroup } from '@/features/permissions/types/permission.types'
import { t } from '@/i18n/t'

interface PermissionsGroupSelectorProps {
  groups: PermissionGroup[]
  selected: string[]
  onChange: (names: string[]) => void
  disabled?: boolean
  isLoading?: boolean
  /** Show a text search box above the groups. Defaults to true. */
  searchable?: boolean
}

export function PermissionsGroupSelector({
  groups,
  selected,
  onChange,
  disabled = false,
  isLoading = false,
  searchable = true,
}: PermissionsGroupSelectorProps) {
  const [search, setSearch] = useState('')
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const filteredGroups = useMemo(() => filterPermissionGroups(groups, search), [groups, search])

  const toggleOne = (name: string) => {
    if (disabled) return
    const next = selectedSet.has(name)
      ? selected.filter((s) => s !== name)
      : [...selected, name]
    onChange(next)
  }

  const toggleGroup = (group: PermissionGroup, select: boolean) => {
    if (disabled) return
    const names = group.permissions.map((p) => p.name)
    if (select) {
      onChange(Array.from(new Set([...selected, ...names])))
    } else {
      const namesSet = new Set(names)
      onChange(selected.filter((s) => !namesSet.has(s)))
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    )
  }

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center text-slate-400">
        <ShieldCheck className="w-10 h-10 mb-2" />
        <p className="text-sm">{t('لا توجد صلاحيات متاحة')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {searchable && (
          <div className="w-full sm:max-w-xs">
            <FieldInput
              size="sm"
              startIcon={Search}
              aria-label={t('البحث في الصلاحيات...')}
              placeholder={t('ابحث باسم الصلاحية أو القسم...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
        <p className="text-sm font-medium text-navy-700 whitespace-nowrap">
          
          {t('الصلاحيات المحددة:')} <span className="font-bold">{selected.length}</span>
        </p>
      </div>

      {filteredGroups.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">{t('لا توجد صلاحيات مطابقة')}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 max-h-[32rem] overflow-y-auto pe-1">
        {filteredGroups.map((group) => {
          const names = group.permissions.map((p) => p.name)
          const allSelected = names.length > 0 && names.every((n) => selectedSet.has(n))
          const someSelected = names.some((n) => selectedSet.has(n))

          return (
            <div key={group.resource} className="card overflow-hidden">
              <div className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2 border-b border-slate-100">
                <span className="min-w-0 truncate font-semibold text-slate-800 text-sm" title={group.resource}>{getPermissionGroupLabel(group)}</span>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-400">
                    {names.filter((n) => selectedSet.has(n)).length}/{names.length}
                  </span>
                  <button
                    type="button"
                    disabled={disabled || allSelected}
                    onClick={() => toggleGroup(group, true)}
                    className="text-xs text-navy-700 hover:underline disabled:opacity-40 disabled:no-underline px-1"
                  >
                    
                    {t('تحديد الكل')}
                  </button>
                  <button
                    type="button"
                    disabled={disabled || !someSelected}
                    onClick={() => toggleGroup(group, false)}
                    className="text-xs text-red-600 hover:underline disabled:opacity-40 disabled:no-underline px-1"
                  >
                    
                    {t('إلغاء التحديد')}
                  </button>
                </div>
              </div>
              <div className="p-2 space-y-0.5">
                {group.permissions.map((permission) => (
                  <label
                    key={permission.name}
                    className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-50 cursor-pointer text-sm"
                  >
                    <Checkbox
                      checked={selectedSet.has(permission.name)}
                      disabled={disabled}
                      onChange={() => toggleOne(permission.name)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-slate-700">{getPermissionActionDisplay(permission)}</span>
                      <span className="block truncate text-[11px] text-slate-400" dir="ltr">{permission.name}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
