export interface TransportAvailabilityParty {
  id: number
  driver_code?: string | null
  name?: string | null
  phone?: string | null
  driver_type?: string | null
  is_active?: boolean
}

export interface TransportAvailabilityVehicle {
  id: number
  vehicle_code?: string | null
  plate_number?: string | null
  ownership_type?: string | null
  is_active?: boolean
}

export interface TransportAvailabilityActiveTrip {
  trip_id: number
  trip_number: string
  trip_status?: string | null
  trip_status_label?: string | null
  transport_order_id?: number | null
  order_number?: string | null
  shipment_id?: number | null
  shipment_transaction_number?: string | null
  driver?: TransportAvailabilityParty | null
  vehicle?: TransportAvailabilityVehicle | null
  planned_start_at?: string | null
  planned_delivery_at?: string | null
  actual_start_at?: string | null
  required_delivery_at?: string | null
  expected_departure_at?: string | null
}

export interface TransportResourceAvailability {
  status: 'available' | 'busy' | string
  active_trips_count: number
  active_trips: TransportAvailabilityActiveTrip[]
}

export interface TransportDriverAvailability extends TransportResourceAvailability {
  driver_id: number
  driver?: TransportAvailabilityParty | null
}

export interface TransportVehicleAvailability extends TransportResourceAvailability {
  vehicle_id: number
  vehicle?: TransportAvailabilityVehicle | null
  default_driver_id?: number | null
  default_driver?: TransportAvailabilityParty | null
}
