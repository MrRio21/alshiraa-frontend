import { describe, expect, it } from 'vitest'
import {
  resolveShippingBlDocuments,
  shippingBlCanOpen,
  shippingBlFileName,
} from './shippingBlDocuments'

describe('shipping B/L documents', () => {
  it('reads ShipmentResource.shipping_bl_documents as an array', () => {
    const docs = resolveShippingBlDocuments({
      shipping_bl_documents: [
        {
          id: 11,
          shipment_id: 4,
          original_name: 'BL.pdf',
          file_url: 'https://files.test/storage/bl.pdf',
        },
        {
          id: 12,
          shipment_id: 4,
          original_name: 'BL-2.pdf',
          file_url: 'https://files.test/storage/bl-2.pdf',
        },
      ],
    })
    expect(docs).toHaveLength(2)
    expect(shippingBlCanOpen(docs[0])).toBe(true)
    expect(shippingBlFileName(docs[1], 1)).toBe('BL-2.pdf')
  })

  it('opens by document id even when a public storage URL is missing', () => {
    expect(shippingBlCanOpen({ id: 8, original_name: 'shipping-bl.pdf' })).toBe(true)
    expect(shippingBlCanOpen({ id: 0, original_name: 'missing.pdf' })).toBe(false)
  })

  it('does not invent a second B/L field or wrap a singular document', () => {
    expect(resolveShippingBlDocuments({})).toEqual([])
    expect(resolveShippingBlDocuments({ shipping_bl_documents: [] })).toEqual([])
  })

  it('hides representative invoices and EIR files from the incoming B/L list', () => {
    const docs = resolveShippingBlDocuments({
      shipping_bl_documents: [
        { id: 1, original_name: 'SZHD60142300.pdf' },
        { id: 2, original_name: 'فاتورة إذن التسليم - SZHD60142200.pdf' },
        { id: 3, original_name: 'صورة رجوع الحاوية (EIR) - eir.png' },
      ],
    })
    expect(docs).toHaveLength(1)
    expect(docs[0].original_name).toBe('SZHD60142300.pdf')
  })
})
