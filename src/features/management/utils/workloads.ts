import type { WorkloadEmployee } from '../types/management.type'

export function sortEmployees(employees: WorkloadEmployee[]): WorkloadEmployee[] {
  return [...employees].sort((a, b) => {
    const aInactive = !a.is_active && a.active_assigned_shipments > 0
    const bInactive = !b.is_active && b.active_assigned_shipments > 0
    if (aInactive !== bInactive) return aInactive ? -1 : 1
    return a.name.localeCompare(b.name, 'ar')
  })
}
