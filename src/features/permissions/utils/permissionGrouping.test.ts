import { afterEach, describe, expect, it } from 'vitest'
import { setLocale } from '@/i18n/locale'
import type { Permission } from '../types/permission.types'
import {
  filterPermissionGroups,
  getPermissionActionDisplay,
  getPermissionDisplayLabel,
  getPermissionGroupLabel,
  normalizeGroupedPermissions,
} from './permissionGrouping'

const salary: Permission = {
  id: 1, name: 'payment-vouchers.salary', guard_name: 'web', created_at: '', updated_at: '',
  label_ar: 'سندات الصرف - مرتب', label_en: 'Payment vouchers - Salary', action_label_ar: 'مرتب', action_label_en: 'Salary',
} as Permission
const cities: Permission = {
  id: 2, name: 'cities.index', guard_name: 'web', created_at: '', updated_at: '',
  label_ar: 'المدن - عرض القائمة', label_en: 'Cities - List', action_label_ar: 'عرض القائمة', action_label_en: 'List',
} as Permission

const raw = [
  { resource: 'payment-vouchers', label_ar: 'سندات الصرف', label_en: 'Payment vouchers', permissions: [salary] },
  { resource: 'cities', label_ar: 'المدن', label_en: 'Cities', permissions: [cities] },
]

describe('permission labels', () => {
  afterEach(() => setLocale('ar'))

  it('keeps the group labels and shows them in the current language', () => {
    const groups = normalizeGroupedPermissions(raw)
    expect(groups.map(getPermissionGroupLabel)).toEqual(['المدن', 'سندات الصرف'])
    expect(getPermissionActionDisplay(salary)).toBe('مرتب')

    setLocale('en')
    expect(normalizeGroupedPermissions(raw).map(getPermissionGroupLabel)).toEqual(['Cities', 'Payment vouchers'])
    expect(getPermissionActionDisplay(salary)).toBe('Salary')
    expect(getPermissionDisplayLabel(salary)).toBe('Payment vouchers - Salary')
  })

  it('finds a permission by its Arabic or English name, its group or its code', () => {
    const groups = normalizeGroupedPermissions(raw)
    const names = (search: string) => filterPermissionGroups(groups, search).flatMap((group) => group.permissions.map((p) => p.name))

    expect(names('سندات مرتب')).toEqual(['payment-vouchers.salary'])
    expect(names('صرف')).toEqual(['payment-vouchers.salary'])
    expect(names('salary')).toEqual(['payment-vouchers.salary'])
    expect(names('المدن')).toEqual(['cities.index'])
    expect(names('cities.index')).toEqual(['cities.index'])
    expect(names('')).toHaveLength(2)
  })
})
