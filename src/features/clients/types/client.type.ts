import type { InvoiceType, PaymentResponsibility } from '@/features/master-data/types'

export interface ClientDefaultAgent {
  id: number
  name_ar: string
  name_en: string | null
}

export interface Client {
  id: number
  client_code: string
  name: string
  name_ar: string
  name_en: string | null
  group_type: string | null
  invoice_type: InvoiceType
  invoice_type_label: string
  phone: string | null
  email: string | null
  vat_number: string | null
  cr_number: string | null
  cr_expiry_date: string | null
  received_via: string | null
  credit_limit: number | null
  credit_days: number | null
  country: string | null
  default_payment_responsibility: PaymentResponsibility
  default_payment_responsibility_label: string
  default_agent_id: number | null
  default_agent: ClientDefaultAgent | null
  notes: string | null
  show_in_all_branches: boolean | null
  status: number
  status_label: string
  is_active: boolean
  created_at: string
  updated_at: string
}

type ClientReadOnlyFields =
  | 'id'
  | 'created_at'
  | 'updated_at'
  | 'status_label'
  | 'invoice_type_label'
  | 'default_payment_responsibility_label'
  | 'is_active'
  | 'default_agent'

export type CreateClientInput = Omit<Client, ClientReadOnlyFields>
export type UpdateClientInput = Partial<CreateClientInput>
