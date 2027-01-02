import type { Letterhead } from '@/features/management/api/letterheadService'

export interface ReceiptEntryLine {
  entry_number: string
  yard_slot_code?: string | null
  packages_count?: number | null
  status_label?: string
}

export interface ReceiptBatchGroup {
  external_reference: string
  entries: ReceiptEntryLine[]
}

export interface ReceiptFinancialLine {
  entry_number: string
  storage_amount?: number
  services_amount?: number
  total_amount?: number
}

/** Print payload assembled by yard inbound/outbound screens (UI-only, not API). */
export interface ReceiptData {
  letterhead: Letterhead
  entry_number: string
  external_reference?: string | null
  displayReference: string
  date?: string
  clientName?: string
  containerNumber?: string
  driverName?: string
  driverPhone?: string
  vehiclePlate?: string
  goodsDescription?: string
  batches?: ReceiptBatchGroup[]
  entries?: ReceiptEntryLine[]
  financials?: ReceiptFinancialLine[]
}
