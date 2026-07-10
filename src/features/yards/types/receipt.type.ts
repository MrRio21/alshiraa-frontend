/** One pallet/entry row shown in the printable receipt's items table. */
export interface ReceiptEntryRow {
  entry_reference_number: string
  yard_slot_number?: string | null
  packages_count?: number | null
  status_label?: string | null
}

/** One row in the receipt's financial table — sourced from an actual YardExit response. */
export interface ReceiptFinancialRow {
  entry_reference_number: string
  storage_fees: number
  handling_fees: number
  extra_fees: number
  total_amount: number
}

export interface ReceiptData {
  /** batch_reference if available, otherwise the single entry_reference_number. */
  reference: string
  clientName: string
  driverName?: string | null
  driverPhone?: string | null
  vehiclePlate?: string | null
  containerNumber?: string | null
  goodsDescription?: string | null
  /** ISO date string — defaults to now if omitted. */
  date?: string
  entries: ReceiptEntryRow[]
  financials?: ReceiptFinancialRow[]
}
