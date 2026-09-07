import type { DepartmentSummary } from '../types/management.type'
import { DEPARTMENT_DISPLAY_ORDER } from './managementLabels'

export function sortDepartments(departments: DepartmentSummary[]): DepartmentSummary[] {
  return [...departments].sort((a, b) => {
    const aIndex = DEPARTMENT_DISPLAY_ORDER.indexOf(a.department)
    const bIndex = DEPARTMENT_DISPLAY_ORDER.indexOf(b.department)
    return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex)
  })
}
