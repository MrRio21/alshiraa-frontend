import type { TransferAccountRef } from './cashTransfer.type'

export interface ProfitDistributionLine {
  partner_account: TransferAccountRef | null
  percentage: string | null
  amount: string
}

/** A profit distribution (توزيع أرباح) from retained earnings to the partners. Never edited: cancelled with a reason. */
export interface ProfitDistribution {
  id: number
  number: string
  distribution_date: string
  description: string | null
  total: string
  lines?: ProfitDistributionLine[]
  status: 'active' | 'cancelled'
  cancel_reason: string | null
  created_by?: string | null
  cancelled_by?: string | null
  cancelled_at: string | null
  created_at: string | null
}

export interface PartnerBalance {
  id: number
  code: string
  name: string
  /** Positive: the company owes the partner. Negative: he withdrew more than his share. */
  balance: string
}

export interface ProfitDistributionSummary {
  retained_earnings: string
  partners: PartnerBalance[]
}

export interface ProfitDistributionInput {
  distribution_date: string
  description?: string
  lines: { partner_account_id: number; amount: string; percentage?: string | null }[]
}

export interface ProfitDistributionListParams {
  page?: number
  per_page?: number
  from?: string
  to?: string
  status?: 'active' | 'cancelled'
}
