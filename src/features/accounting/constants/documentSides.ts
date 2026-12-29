import type { InvoiceSide } from './invoiceSides'
import {
  CASH_TRANSFERS_CANCEL,
  CASH_TRANSFERS_STORE,
  CLIENT_DEPOSITS_CANCEL,
  CLIENT_DEPOSITS_INDEX,
  CLIENT_DEPOSITS_STORE,
  CLIENT_DEPOSITS_UPDATE,
  CLIENT_RECEIPTS_CANCEL,
  CLIENT_RECEIPTS_INDEX,
  CLIENT_RECEIPTS_STORE,
  CLIENT_RECEIPTS_UPDATE,
  PAYMENT_VOUCHERS_CANCEL,
  PAYMENT_VOUCHERS_DEPOSIT_REFUND,
  PAYMENT_VOUCHERS_INDEX,
  PURCHASE_INVOICES_CANCEL,
  PURCHASE_INVOICES_EDIT_DETAILS,
  PURCHASE_INVOICES_INDEX,
  PURCHASE_INVOICES_NOTES,
  PURCHASE_INVOICES_STORE,
  YARD_DEPOSITS_CANCEL,
  YARD_DEPOSITS_INDEX,
  YARD_DEPOSITS_STORE,
  YARD_DEPOSITS_UPDATE,
  YARD_PURCHASES_CANCEL,
  YARD_PURCHASES_EDIT_DETAILS,
  YARD_PURCHASES_INDEX,
  YARD_PURCHASES_NOTES,
  YARD_PURCHASES_STORE,
  YARD_RECEIPTS_CANCEL,
  YARD_RECEIPTS_INDEX,
  YARD_RECEIPTS_STORE,
  YARD_RECEIPTS_UPDATE,
  SIDE_TRANSFERS_CANCEL,
  SIDE_TRANSFERS_STORE,
  YARD_TRANSFERS_CANCEL,
  YARD_TRANSFERS_STORE,
  YARD_VOUCHERS_CANCEL,
  YARD_VOUCHERS_DEPOSIT_REFUND,
  YARD_VOUCHERS_INDEX,
} from './permissions'

/** Each side's screens and permissions for the same documents (one number sequence, separate accounts). */
export const RECEIPT_SIDES = {
  transport: { path: '/accounting/client-receipts', index: CLIENT_RECEIPTS_INDEX, store: CLIENT_RECEIPTS_STORE, update: CLIENT_RECEIPTS_UPDATE, cancel: CLIENT_RECEIPTS_CANCEL },
  yards: { path: '/accounting/yard-receipts', index: YARD_RECEIPTS_INDEX, store: YARD_RECEIPTS_STORE, update: YARD_RECEIPTS_UPDATE, cancel: YARD_RECEIPTS_CANCEL },
} as const satisfies Record<InvoiceSide, unknown>

export const DEPOSIT_SIDES = {
  transport: { index: CLIENT_DEPOSITS_INDEX, store: CLIENT_DEPOSITS_STORE, update: CLIENT_DEPOSITS_UPDATE, cancel: CLIENT_DEPOSITS_CANCEL },
  yards: { index: YARD_DEPOSITS_INDEX, store: YARD_DEPOSITS_STORE, update: YARD_DEPOSITS_UPDATE, cancel: YARD_DEPOSITS_CANCEL },
} as const satisfies Record<InvoiceSide, unknown>

export const VOUCHER_SIDES = {
  transport: { path: '/accounting/payment-vouchers', index: PAYMENT_VOUCHERS_INDEX, refund: PAYMENT_VOUCHERS_DEPOSIT_REFUND, cancel: PAYMENT_VOUCHERS_CANCEL },
  yards: { path: '/accounting/yard-vouchers', index: YARD_VOUCHERS_INDEX, refund: YARD_VOUCHERS_DEPOSIT_REFUND, cancel: YARD_VOUCHERS_CANCEL },
} as const satisfies Record<InvoiceSide, unknown>

export const PURCHASE_SIDES = {
  transport: { path: '/accounting/purchase-invoices', index: PURCHASE_INVOICES_INDEX, store: PURCHASE_INVOICES_STORE, notes: PURCHASE_INVOICES_NOTES, cancel: PURCHASE_INVOICES_CANCEL, editDetails: PURCHASE_INVOICES_EDIT_DETAILS },
  yards: { path: '/accounting/yard-purchases', index: YARD_PURCHASES_INDEX, store: YARD_PURCHASES_STORE, notes: YARD_PURCHASES_NOTES, cancel: YARD_PURCHASES_CANCEL, editDetails: YARD_PURCHASES_EDIT_DETAILS },
} as const satisfies Record<InvoiceSide, unknown>

/** Whose accounts a transfer moves money between: one side's own, or one of each. */
export type TransferScope = InvoiceSide | 'between'

export const TRANSFER_SIDES = {
  transport: { store: CASH_TRANSFERS_STORE, cancel: CASH_TRANSFERS_CANCEL },
  yards: { store: YARD_TRANSFERS_STORE, cancel: YARD_TRANSFERS_CANCEL },
  between: { store: SIDE_TRANSFERS_STORE, cancel: SIDE_TRANSFERS_CANCEL },
} as const satisfies Record<TransferScope, unknown>
