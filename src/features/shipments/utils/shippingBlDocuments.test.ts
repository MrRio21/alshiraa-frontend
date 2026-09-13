import { describe, expect, it } from 'vitest'
import {
  resolveShippingBlDocuments,
  shippingBlFileName,
  shippingBlFileUrl,
} from './shippingBlDocuments'

describe('shipping B/L documents', () => {
  it('reads the backend shipping_bl_documents collection', () => {
    const docs = resolveShippingBlDocuments({
      shipping_bl_documents: [
        { id: 11, original_name: 'BL.pdf', file_url: 'https://files.test/bl.pdf' },
        { id: 12, original_name: 'BL-2.pdf', url: 'https://files.test/bl-2.pdf' },
      ],
    })
    expect(docs).toHaveLength(2)
    expect(shippingBlFileUrl(docs[0])).toBe('https://files.test/bl.pdf')
    expect(shippingBlFileName(docs[1], 1)).toBe('BL-2.pdf')
  })

  it('accepts a single shipping_bl_document without inventing uploads', () => {
    expect(
      resolveShippingBlDocuments({
        shipping_bl_document: { id: 4, original_name: 'awb.pdf' },
      })
    ).toEqual([{ id: 4, original_name: 'awb.pdf' }])
    expect(resolveShippingBlDocuments({})).toEqual([])
  })
})
