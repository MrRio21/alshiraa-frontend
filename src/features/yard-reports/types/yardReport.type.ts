import type { YardExitState } from '@/features/yard-entries/types/yardExit.type'
import type { YardCargoType, YardContainerLoad } from '@/features/yards/types/yardMap.type'

export type YardReportKey = 'containers-inside' | 'client-containers' | 'gate-movement' | 'overstayed-containers' | 'unbilled-containers'

/** How long it has stayed, the day it came in being the first. */
export type StayBucket = 'd7' | 'd15' | 'd30' | 'over30'

export interface YardReportParams {
  yard_id?: number
  client_id?: number
  cargo_type?: YardCargoType | 'all'
  container_type_id?: number
  container_load?: YardContainerLoad
  stay?: StayBucket
  from?: string
  to?: string
}

export interface ReportContainer {
  id: number
  entry_number: string
  cargo: string | null
  container_type_ar: string | null
  container_type_en: string | null
  container_load: YardContainerLoad | null
  client_id: number | null
  client_name_ar: string | null
  client_name_en: string | null
  is_walk_in: boolean
  yard_id: number
  yard_name_ar: string | null
  yard_name_en: string | null
  place: string | null
  bayan_number: string | null
  entered_at: string
  days: number
  stay: StayBucket
  expected_exit_at: string | null
  overdue_days: number
  /** Its exit is recorded; null while it is simply inside. */
  exit_state: YardExitState | null
}

export interface ContainerCounts {
  total: number
  full: number
  empty: number
  other: number
  overdue: number
}

/** Before VAT. */
export interface OwedAmounts {
  storage: string | null
  services: string
  amount: string
}

export type UnbilledContainer = ReportContainer & OwedAmounts

interface ReportClient {
  client_key: string
  client_id: number | null
  client_code: string | null
  client_name_ar: string | null
  client_name_en: string | null
  is_walk_in: boolean
}

export type ClientContainersRow = ReportClient & ContainerCounts & { oldest_entered_at: string; max_days: number; containers: ReportContainer[] }

export type UnbilledTotals = OwedAmounts & { total: number; unpriced: number }

export type UnbilledRow = ReportClient & UnbilledTotals & { containers: UnbilledContainer[] }

export interface MovementTotals {
  opening: number
  in: number
  out: number
  closing: number
}

export type YardReportResult = { as_of: string } & (
  | { report: 'containers-inside'; rows: ReportContainer[]; totals: ContainerCounts }
  | { report: 'overstayed-containers'; rows: ReportContainer[]; totals: ContainerCounts; stays: Record<StayBucket, number> }
  | { report: 'client-containers'; rows: ClientContainersRow[]; totals: ContainerCounts }
  | { report: 'gate-movement'; from: string; to: string; rows: (MovementTotals & { date: string })[]; totals: MovementTotals }
  | { report: 'unbilled-containers'; rows: UnbilledRow[]; totals: UnbilledTotals }
)
