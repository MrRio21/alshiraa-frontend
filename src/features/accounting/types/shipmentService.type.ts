export interface NamedRef {
  id: number
  name_ar: string | null
  name_en: string | null
}

export interface TripSummary {
  id: number
  trip_number: string
  status: string | null
  planned_start_at: string | null
  vehicle: { id: number; plate_number: string | null } | null
  driver: NamedRef | null
  carrier: NamedRef | null
}

export interface AccountingShipment {
  id: number
  transaction_number: string
  transaction_date: string | null
  lifecycle_status: 'open' | 'closed' | 'cancelled' | null
  client?: NamedRef | null
  services_count: number
  /** Null without `prices.view`. */
  services_total: string | null
}

export interface AccountingShipmentDetail {
  shipment: AccountingShipment
  contract: { id: number; contract_number: string } | null
  /** Why no contract applies (no / several active contracts…). */
  contract_error: string | null
  trips: TripSummary[]
}

/** A service billed on a shipment. Amounts are null without `prices.view`. */
export interface ShipmentServiceItem {
  id: number
  shipment_id: number
  transport_trip_id: number | null
  trip?: TripSummary | null
  service_id: number
  service?: { id: number; code: string | null; name_ar: string; name_en: string | null } | null
  quantity: string
  unit_label: string | null
  contract_price: string | null
  price: string | null
  total: string | null
  /** Active expenses, the driver's share and what is left (null without `prices.view`). */
  expenses_total?: string | null
  driver_amount?: string | null
  available_amount?: string | null
  shipment?: {
    id: number
    transaction_number: string
    lifecycle_status: AccountingShipment['lifecycle_status']
    client: NamedRef | null
  } | null
  notes: string | null
  invoiced_at?: string | null
  /** Cancelled with only cancelled expenses (listed for developers only). */
  is_cancelled?: boolean
  created_at: string
  updated_at: string
}

export interface ShipmentServiceItemInput {
  service_id?: number
  transport_trip_id?: number | null
  quantity?: number
  unit_label?: string | null
  /** Omit to bill the contract price. */
  price?: number | null
  notes?: string | null
}

export interface AccountingShipmentListParams {
  page?: number
  per_page?: number
  search?: string
}

export interface AccountingServiceListParams {
  page?: number
  per_page?: number
  search?: string
  with_deleted?: boolean
}
