import { describe, expect, it } from 'vitest'
import { shipmentDocumentFilePath } from './openShipmentDocument'

describe('openShipmentDocument', () => {
  it('builds the authenticated file endpoint path', () => {
    expect(shipmentDocumentFilePath(30, 12)).toBe('/shipments/30/documents/12/file')
  })
})
