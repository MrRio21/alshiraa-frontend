import type { StayBucket, YardReportKey } from './types/yardReport.type'

export const YARD_REPORT_KEYS: YardReportKey[] = ['containers-inside', 'client-containers', 'gate-movement', 'overstayed-containers', 'unbilled-containers']

export const reportPermission = (key: YardReportKey) => `yard-reports.${key}`

export const YARD_CONTAINER_REPORTS = YARD_REPORT_KEYS.map(reportPermission)

export const YARD_REPORT_LABELS: Record<YardReportKey, string> = {
  'containers-inside': 'الموجودة في الساحة',
  'client-containers': 'حاويات العملاء',
  'gate-movement': 'حركة الدخول والخروج',
  'overstayed-containers': 'المتأخرة وطويلة البقاء',
  'unbilled-containers': 'المستحق غير المفوتر',
}

export const STAY_BUCKETS: StayBucket[] = ['d7', 'd15', 'd30', 'over30']

export const STAY_LABELS: Record<StayBucket, string> = {
  d7: 'حتى 7 أيام',
  d15: '8 – 15 يوم',
  d30: '16 – 30 يوم',
  over30: 'أكثر من 30 يوم',
}
