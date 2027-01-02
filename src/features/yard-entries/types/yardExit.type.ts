import type { YardCargoType, YardContainerLoad } from '@/features/yards/types/yardMap.type'

/** What left, as the exits list shows it. */
export interface YardExitEntry {
  id: number
  entry_number: string
  yard_id: number
  yard_name: string | null
  /** Null: nobody registered, so it cannot be invoiced yet. */
  client_id?: number | null
  client_name?: string | null
  /** Of an unregistered person: their exits are invoiced by it. */
  customer_id_number?: string | null
  cargo_type?: YardCargoType | null
  container_number?: string | null
  container_type?: { id: number; name: string } | null
  container_load?: YardContainerLoad | null
  item_description?: string | null
  external_reference?: string | null
  entered_at?: string
}

/** Only on exits recorded while the exit page asked for the payment; it is on the invoice now. */
export type YardPaymentType = 'cash' | 'credit'
export type YardPaymentMethod = 'cash' | 'card' | 'bank_transfer'

export interface YardExitPayment {
  payment_type?: YardPaymentType | null
  payment_method?: YardPaymentMethod | null
  payment_reference?: string | null
  /** YYYY-MM-DD */
  payment_due_date?: string | null
}

/** Until the container is released its entry is still active, in its place. */
export type YardExitState = 'awaiting_invoice' | 'awaiting_payment' | 'ready' | 'released'

/** Who drove the container out, and in what. */
export interface YardExitDriver {
  driver_name: string | null
  driver_phone: string | null
  driver_id_number: string | null
  vehicle_plate: string | null
}

export interface YardExit extends YardExitPayment, Partial<YardExitDriver> {
  id: number
  yard_entry_id: number
  /** On an issued invoice: the exit cannot change until it is cancelled. */
  is_invoiced?: boolean
  client_invoice_id?: number | null
  /** A cash client's invoice still to collect: issued unpaid, or its receipt was cancelled. */
  invoice_unpaid?: boolean
  state?: YardExitState | null
  /** When the container really left. */
  released_at?: string | null
  released_by_name?: string | null
  /** Set only when a cash client's container left before payment. */
  unpaid_release_reason?: string | null
  /** Days it stayed after its invoice was paid. */
  overstay_days?: number
  /** Present on list responses. */
  yard_entry?: YardExitEntry | null
  exited_at: string
  exit_date: string | null
  storage_days: number | null
  total_duration_days: number | null
  grace_period_days: number | null
  billable_days: number | null
  free_days_used: number | null
  chargeable_days: number | null
  storage_amount: number | null
  storage_fees: number | null
  handling_fees: number | null
  extra_fees: number | null
  services_amount: number | null
  total_amount: number | null
  extra_days?: number | null
  inspection_notes: string | null
  condition_on_exit: string | null
  released_to_name: string | null
  released_to_phone: string | null
  receiver_name: string | null
  receiver_phone: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CreateYardExitInput {
  exited_at?: string
  exit_date?: string | null
  free_days_used?: number | null
  storage_amount?: number | null
  storage_fees?: number | null
  handling_fees?: number | null
  extra_fees?: number | null
  services_amount?: number | null
  inspection_notes?: string | null
  condition_on_exit?: string | null
  released_to_name?: string | null
  released_to_phone?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
  notes?: string | null
  /** Why it is dated on another day. */
  correction_reason?: string | null
  /** Why a client over their credit limit leaves. */
  over_credit_reason?: string | null
}

/** What the exit would cost, and what a credit client with a limit would owe the yards with it, VAT included. */
export interface YardExitPreview extends YardExit {
  credit?: { limit: number; owed: number; exceeded: boolean } | null
}

export type UpdateYardExitInput = Partial<CreateYardExitInput> & {
  storage_days?: number | null
  total_duration_days?: number | null
  grace_period_days?: number | null
  billable_days?: number | null
  chargeable_days?: number | null
  total_amount?: number | null
}

export function getExitReceiverName(exit: YardExit): string {
  return exit.released_to_name || exit.receiver_name || '—'
}

export function getExitReceiverPhone(exit: YardExit): string {
  return exit.released_to_phone || exit.receiver_phone || '—'
}

export function getExitStorageAmount(exit: YardExit): number | null {
  return exit.storage_amount ?? exit.storage_fees ?? null
}

export function getExitServicesAmount(exit: YardExit): number | null {
  if (exit.services_amount != null) return exit.services_amount
  const handling = exit.handling_fees ?? 0
  const extra = exit.extra_fees ?? 0
  if (exit.handling_fees == null && exit.extra_fees == null) return null
  return handling + extra
}
