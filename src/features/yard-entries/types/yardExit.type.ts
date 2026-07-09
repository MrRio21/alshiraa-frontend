export type ExitCondition = 0 | 1 | 2

export const EXIT_CONDITION_LABELS: Record<ExitCondition, string> = {
  0: 'سليم',
  1: 'تالف',
  2: 'تلف جزئي',
}

export interface YardExit {
  id: number
  yard_entry_id: number
  exit_date: string
  grace_period_days: number | null
  total_duration_days: number
  billable_days: number
  storage_fees: number
  handling_fees: number
  extra_fees: number
  total_amount: number
  condition_on_exit: ExitCondition
  inspection_notes: string | null
  receiver_name: string | null
  receiver_phone: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CreateYardExitInput {
  exit_date?: string
  grace_period_days?: number | null
  storage_fees?: number
  handling_fees?: number
  extra_fees?: number
  condition_on_exit?: ExitCondition
  inspection_notes?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
  notes?: string | null
}

export type UpdateYardExitInput = Partial<CreateYardExitInput>
