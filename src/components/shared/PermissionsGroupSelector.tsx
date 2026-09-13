import { useMemo, useState } from 'react'
import { Search, ShieldCheck } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import {
  getPermissionAction,
  getPermissionActionLabel,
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

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return groups
    const term = search.trim().toLowerCase()
    return groups
      .map((group) => ({
        resource: group.resource,
        permissions: group.permissions.filter(
          (p) => p.name.toLowerCase().includes(term) || group.resource.toLowerCase().includes(term)
        ),
      }))
      .filter((group) => group.permissions.length > 0)
  }, [groups, search])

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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        {searchable && (
          <div className="relative max-w-xs w-full">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              className="input pe-9"
              placeholder={t('البحث في الصلاحيات...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
        <p className="text-sm font-medium text-navy-700 whitespace-nowrap">
          
          {t('الصلاحيات المحددة:')} <span className="font-bold">{selected.length}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[28rem] overflow-y-auto pe-1">
        {filteredGroups.map((group) => {
          const names = group.permissions.map((p) => p.name)
          const allSelected = names.length > 0 && names.every((n) => selectedSet.has(n))
          const someSelected = names.some((n) => selectedSet.has(n))

          return (
            <div key={group.resource} className="card overflow-hidden">
              <div className="flex items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 border-b border-slate-100">
                <span className="font-semibold text-slate-800 text-sm">{group.resource}</span>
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
              <div className="p-3 space-y-1.5">
                {group.permissions.map((permission) => (
                  <label
                    key={permission.name}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50 cursor-pointer text-sm"
                  >
                    <Checkbox
                      checked={selectedSet.has(permission.name)}
                      disabled={disabled}
                      onChange={() => toggleOne(permission.name)}
                    />
                    <span className="text-slate-700">
                      {getPermissionActionLabel(getPermissionAction(permission))}
                    </span>
                    <span className="text-slate-400 text-xs" dir="ltr">
                      {permission.name}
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
