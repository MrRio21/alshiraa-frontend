import { t } from '@/i18n/t'
import type { ReportSide } from '../../types/financialReport.type'

export const REPORT_SIDES: ReportSide[] = ['transport', 'yards', 'general']

const SIDE_LABELS: Record<ReportSide, string> = { transport: 'النقل', yards: 'الساحات', general: 'عام' }

export const sideLabel = (side: ReportSide): string => t(SIDE_LABELS[side])

/** The columns that split a figure; none once the report runs for one side only. */
export const sideColumns = (data: { side?: ReportSide | null }, sides: ReportSide[] = REPORT_SIDES): ReportSide[] => (data.side === null ? sides : [])
