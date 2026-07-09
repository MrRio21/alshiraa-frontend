export interface Driver {
  id: number
  name: string
  phone: string
  license_number: string
  license_expiry: string
  status: 'active' | 'inactive' | 'on_trip'
  created_at: string
}
