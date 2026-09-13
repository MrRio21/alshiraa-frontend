import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { useAccessControlRoleCompare } from '../../hooks/useAccessControlRoleCompare'
import { useAccessControlRoleOptions } from '../../hooks/useAccessControlRoleOptions'
import { getPermissionLabel, getRoleLabel } from '../../utils/accessControlLabels'
import {
  filterComparePermissions,
  groupComparePermissions,
} from '../../utils/accessControlCompare'
import { ManagementEmptyState, ManagementErrorState, ManagementSkeleton } from '../shared/ManagementState'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface RoleComparePanelProps {
  selectedRoles: string[]
  onChangeRoles: (roles: string[]) => void
}

export function RoleComparePanel({ selectedRoles, onChangeRoles }: RoleComparePanelProps) {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const [differencesOnly, setDifferencesOnly] = useState(false)
  const roleOptions = useAccessControlRoleOptions()
  const query = useAccessControlRoleCompare(selectedRoles)
  const roleCount = query.data?.roles.length ?? selectedRoles.length

  const filtered = useMemo(() => {
    if (!query.data) return []
    return filterComparePermissions(query.data.permissions, {
      search,
      group,
      differencesOnly,
      roleCount,
    })
  }, [differencesOnly, group, query.data, roleCount, search])

  const groups = useMemo(() => groupComparePermissions(filtered), [filtered])
  const groupOptions = useMemo(() => {
    if (!query.data) return []
    return groupComparePermissions(query.data.permissions)
  }, [query.data])

  function toggleRole(name: string) {
    if (selectedRoles.includes(name)) {
      onChangeRoles(selectedRoles.filter((role) => role !== name))
      return
    }
    if (selectedRoles.length >= 5) return
    onChangeRoles([...selectedRoles, name])
  }

  const twoRoleCompare =
    query.data?.comparison && query.data.roles.length === 2 ? query.data.comparison : null
  const firstRole = query.data?.roles[0]?.name
  const secondRole = query.data?.roles[1]?.name
  const hasBypassRole = selectedRoles.some(
    (role) => role === 'super-admin' || role === 'developer'
  )

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-800">{t('مقارنة الأدوار')}</h2>
        <p className="text-xs text-slate-500">{t('اختر من دورين إلى خمسة أدوار لمقارنة صلاحيات الكتالوج')}</p>
      </div>

      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {roleOptions.map((role) => {
            const selected = selectedRoles.includes(role)
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  selected
                    ? 'border-navy-200 bg-navy-50 text-navy-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {getRoleLabel(role)}
              </button>
            )
          })}
        </div>
        <p className="text-xs text-slate-400">
          {selectedRoles.length < 2
            ? t('اختر دورين على الأقل لبدء المقارنة')
            : `${selectedRoles.length} أدوار محددة`}
        </p>
      </div>

      {hasBypassRole && (
        <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-900">
          
          {t('مقارنة صلاحيات الكتالوج لا تمثل كامل الصلاحيات الفعلية لحسابات التجاوز الشامل أثناء التشغيل')}
        </div>
      )}

      {selectedRoles.length < 2 ? (
        <ManagementEmptyState
          title={t('اختر الأدوار للمقارنة')}
          description={t('حدد دورين على الأقل مثل مدير ومدير النظام أو إدخال وخدمة العملاء')}
        />
      ) : query.isLoading ? (
        <ManagementSkeleton rows={6} />
      ) : query.isError ? (
        <ManagementErrorState
          message={getErrorMessage(query.error, t('تعذر مقارنة الأدوار'))}
          onRetry={() => void query.refetch()}
        />
      ) : query.data ? (
        <>
          <div className="card flex flex-wrap items-center gap-2 p-4">
            <div className="relative min-w-[14rem] flex-1">
              <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pe-10"
                placeholder={t('بحث في الصلاحيات')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select
              className="input w-auto min-w-[10rem]"
              value={group}
              onChange={(event) => setGroup(event.target.value)}
            >
              <option value="">{t('كل المجموعات')}</option>
              {groupOptions.map((item) => (
                <option key={item.resource} value={item.resource}>
                  {t(item.label)}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={differencesOnly}
                onChange={(event) => setDifferencesOnly(event.target.checked)}
              />
              
              {t('إظهار الاختلافات فقط')}
            </label>
          </div>

          {twoRoleCompare && firstRole && secondRole && !search && !group && !differencesOnly ? (
            <div className="grid gap-3 lg:grid-cols-3">
              <CompareList title={t('مشتركة')} items={twoRoleCompare.both} />
              <CompareList title={`فقط ${getRoleLabel(firstRole)}`} items={twoRoleCompare.only[firstRole] ?? []} />
              <CompareList title={`فقط ${getRoleLabel(secondRole)}`} items={twoRoleCompare.only[secondRole] ?? []} />
            </div>
          ) : null}

          <div className="table-container">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem]">
                <thead className="table-header">
                  <tr>
                    <th className="table-header-cell">{t('الصلاحية')}</th>
                    {query.data.roles.map((role) => (
                      <th key={role.name} className="table-header-cell text-center">
                        {getRoleLabel(role.name)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groups.length === 0 ? (
                    <tr>
                      <td className="table-cell text-slate-500" colSpan={query.data.roles.length + 1}>
                        
                        {t('لا توجد صلاحيات مطابقة')}
                      </td>
                    </tr>
                  ) : (
                    groups.map((item) => (
                      <CompareGroupRows
                        key={item.resource}
                        label={t(item.label)}
                        permissions={item.permissions}
                        roles={query.data.roles.map((role) => role.name)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}

function CompareList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="card p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-800">
        {title}{' '}
        <span className="text-xs font-normal text-slate-400">({items.length.toLocaleString(getDateLocale())})</span>
      </h3>
      <ul className="max-h-72 space-y-1 overflow-auto text-sm">
        {items.length === 0 ? (
          <li className="text-slate-400">{t('لا توجد صلاحيات')}</li>
        ) : (
          items.map((permission) => (
            <li key={permission}>
              <p className="text-slate-800">{getPermissionLabel(permission)}</p>
              <p className="text-[11px] text-slate-400" dir="ltr">
                {permission}
              </p>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

function CompareGroupRows({
  label,
  permissions,
  roles,
}: {
  label: string
  permissions: Array<{ permission: string; roles: string[] }>
  roles: string[]
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <tr className="bg-slate-50">
        <td className="table-cell font-medium text-slate-700" colSpan={roles.length + 1}>
          <button type="button" onClick={() => setOpen((value) => !value)}>
            {label} ({permissions.length.toLocaleString(getDateLocale())})
          </button>
        </td>
      </tr>
      {open &&
        permissions.map((row) => (
          <tr key={row.permission} className="table-row">
            <td className="table-cell">
              <p>{getPermissionLabel(row.permission)}</p>
              <p className="text-[11px] text-slate-400" dir="ltr">
                {row.permission}
              </p>
            </td>
            {roles.map((role) => (
              <td key={role} className="table-cell text-center">
                {row.roles.includes(role) ? '✓' : '—'}
              </td>
            ))}
          </tr>
        ))}
    </>
  )
}
