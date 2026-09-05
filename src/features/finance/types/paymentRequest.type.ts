import type { PaymentRequest } from '@/features/shipments/types/clearanceWorkflow.type'

export type {
  MarkPaymentRequestPaidInput,
  PaidFrom,
  PaymentRequest,
  PaymentRequestStatus,
  UpdatePaymentRequestInput,
} from '@/features/shipments/types/clearanceWorkflow.type'

/** Query params for GET /payment-requests (IndexPaymentRequestsRequest). */
export interface PaymentRequestListParams {
  transaction_number?: string
  client_id?: number
  status?: 'pending' | 'paid' | 'cancelled'
  page?: number
  per_page?: number
}

export interface ConfirmPaymentItem {
  id: number
  amount: number
  notes?: string | null
}

/** GET /payment-requests/confirm-payment */
export interface ConfirmPaymentPreview {
  items: PaymentRequest[]
}

export interface ConfirmPaymentPayload {
  account_id: number
  notes?: string | null
  receipt?: File | null
  items: ConfirmPaymentItem[]
}
