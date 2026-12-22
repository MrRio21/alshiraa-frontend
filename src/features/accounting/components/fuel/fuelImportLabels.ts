import { t } from '@/i18n/t'
import type { DocStatusTone } from '../shared/DocStatusBadge'
import type { FuelImportStatus } from '../../types/fuelImport.type'

const STATUS: Record<FuelImportStatus, { label: string; tone: DocStatusTone }> = {
  processing: { label: 'جارٍ القراءة', tone: 'pending' },
  failed: { label: 'مرفوض', tone: 'cancelled' },
  draft: { label: 'مسودة', tone: 'pending' },
  confirmed: { label: 'معتمد', tone: 'active' },
  cancelled: { label: 'ملغى', tone: 'cancelled' },
}

export function fuelStatusLabel(status: FuelImportStatus): string {
  return t(STATUS[status].label)
}

export function fuelStatusTone(status: FuelImportStatus): DocStatusTone {
  return STATUS[status].tone
}

export const FUEL_STATUS_OPTIONS: { value: FuelImportStatus; label: string }[] = (Object.keys(STATUS) as FuelImportStatus[]).map((value) => ({
  value,
  label: STATUS[value].label,
}))
