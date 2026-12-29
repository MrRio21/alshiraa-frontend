import { t } from '@/i18n/t'
import {
  CLIENT_INVOICES_CANCEL,
  CLIENT_INVOICES_EDIT_DETAILS,
  CLIENT_INVOICES_INDEX,
  CLIENT_INVOICES_NOTES,
  YARD_INVOICES_CANCEL,
  YARD_INVOICES_EDIT_DETAILS,
  YARD_INVOICES_INDEX,
  YARD_INVOICES_NOTES,
} from './permissions'

/** Transport and yards keep separate accounts: each has its own invoice screens, over the same number sequence. */
export type InvoiceSide = 'transport' | 'yards'

export const INVOICE_SIDES = {
  transport: {
    path: '/accounting/client-invoices',
    get title() { return t('فواتير العملاء') },
    index: CLIENT_INVOICES_INDEX,
    cancel: CLIENT_INVOICES_CANCEL,
    notes: CLIENT_INVOICES_NOTES,
    editDetails: CLIENT_INVOICES_EDIT_DETAILS,
  },
  yards: {
    path: '/accounting/yard-invoices',
    get title() { return t('فواتير الساحات') },
    index: YARD_INVOICES_INDEX,
    cancel: YARD_INVOICES_CANCEL,
    notes: YARD_INVOICES_NOTES,
    editDetails: YARD_INVOICES_EDIT_DETAILS,
  },
}

/** A new yard invoice opened on this client's exits from this yard; an unregistered client's go by their ID number. */
export const newYardInvoicePath = (clientId: number, yardId: number, customerIdNumber?: string | null) =>
  `/accounting/yard-invoices/new?client_id=${clientId}&yard_id=${yardId}${customerIdNumber ? `&customer=${encodeURIComponent(customerIdNumber)}` : ''}`
