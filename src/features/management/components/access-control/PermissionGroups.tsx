import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { AccessPermissionGroup } from '../../types/accessControl.type'
import {
  formatPermissionSources,
  getPermissionLabel,
  getPermissionResourceLabel,
} from '../../utils/accessControlLabels'
import { t } from '@/i18n/t'
import { normalizeSearchText } from '@/lib/searchText'
import { getDateLocale } from '@/i18n/locale'

interface PermissionGroupsProps {
  groups: AccessPermissionGroup[]
  emptyTitle?: string
}

export function PermissionGroups({
  groups,
  emptyTitle = t('لا توجد صلاحيات في الكتالوج الحالي'),
}: PermissionGroupsProps) {
  const [search, setSearch] = useState('')
  const [openGroups, setOpenGroups] = useState<string[]>([])

  const filtered = useMemo(() => {
    const words = normalizeSearchText(search).split(' ').filter(Boolean)
    if (words.length === 0) return groups
    return groups
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter((permission) => {
          const text = normalizeSearchText([
            permission.name, permission.label_ar, permission.label_en, group.resource, group.label_ar, group.label_en,
            getPermissionLabel(permission.name, permission.label_ar, permission.label_en),
          ].filter(Boolean).join(' '))
          return words.every((word) => text.includes(word))
        }),
      }))
      .filter((group) => group.permissions.length > 0)
  }, [groups, search])

  if (!groups.length) {
    return <p className="text-sm text-slate-500">{emptyTitle}</p>
  }

  return (
    <div className="space-y-3">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          className="input pe-10"
          placeholder={t('بحث في الصلاحيات')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {filtered.map((group) => {
        const open = openGroups.includes(group.resource) || Boolean(search.trim())
        return (
          <div key={group.resource} className="rounded-xl border border-slate-200">
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3 text-start"
              onClick={() =>
                setOpenGroups((current) =>
                  current.includes(group.resource)
                    ? current.filter((item) => item !== group.resource)
                    : [...current, group.resource]
                )
              }
            >
              <span className="font-medium text-slate-800">
                {getPermissionResourceLabel(group.resource, group.label_ar, group.label_en)}
              </span>
              <span className="text-xs text-slate-400">
                {group.permissions.length.toLocaleString(getDateLocale())}
              </span>
            </button>
            {open && (
              <ul className="space-y-2 border-t border-slate-100 px-4 py-3">
                {group.permissions.map((permission) => (
                  <li key={permission.name} className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm text-slate-800">
                        {getPermissionLabel(permission.name, permission.label_ar, permission.label_en)}
                      </p>
                      <p className="text-[11px] text-slate-400" dir="ltr">
                        {permission.name}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatPermissionSources(permission.sources ?? [])}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}
