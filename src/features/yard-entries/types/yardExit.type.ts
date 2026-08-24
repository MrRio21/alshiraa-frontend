export interface YardExit {
  id: number
  yard_entry_id: number
  exited_at: string
  storage_days?: number | null
  chargeable_days?: number | null
  free_days_used?: number | null
  storage_amount?: number | null
  services_amount?: number | null
  total_amount?: number | null
  condition_on_exit: string | null
  released_to_name: string | null
  released_to_phone: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CreateYardExitInput {
  exited_at?: string
  free_days_used?: number | null
  storage_amount?: number | null
  services_amount?: number | null
  condition_on_exit?: string | null
  released_to_name?: string | null
  released_to_phone?: string | null
  notes?: string | null
}

export type UpdateYardExitInput = Partial<CreateYardExitInput>
