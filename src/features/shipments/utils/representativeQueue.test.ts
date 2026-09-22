import { describe, expect, it } from 'vitest'
import {
  canLinkDeliveryOrder,
  containerReturnEirFileName,
  containerReturnEirImageError,
  EIR_IMAGE_ATTACHED_MARKER,
  hasContainerReturnEir,
  isAwaitingEir,
  isContainerReturnEirDocument,
  isEirImageAttachedMarker,
  representativeWorkflowSteps,
} from './representativeQueue'

describe('container return EIR image', () => {
  it('recognizes an uploaded EIR image by file name', () => {
    expect(
      isContainerReturnEirDocument({
        original_name: 'صورة رجوع الحاوية (EIR) - gate.jpg',
      })
    ).toBe(true)
  })

  it('does not treat a delivery-order invoice as an EIR image', () => {
    expect(
      isContainerReturnEirDocument({
        original_name: 'فاتورة إذن التسليم - invoice.pdf',
        document_type: { code: 'do_invoice', name_ar: 'فاتورة إذن التسليم', name_en: 'DO Invoice' },
      })
    ).toBe(false)
  })

  it('rejects non-image files', () => {
    const file = new File(['%PDF'], 'return.pdf', { type: 'application/pdf' })
    expect(containerReturnEirImageError(file)).toBe('أرفق صورة فقط (JPG أو PNG أو WEBP أو GIF)')
  })

  it('accepts jpeg images', () => {
    const file = new File(['img'], 'return.jpg', { type: 'image/jpeg' })
    expect(containerReturnEirImageError(file)).toBeNull()
    expect(containerReturnEirFileName(file)).toBe('صورة رجوع الحاوية (EIR) - return.jpg')
  })

  it('treats a linked order without an image as awaiting EIR', () => {
    expect(isAwaitingEir({ status: 'linked' })).toBe(true)
    expect(isAwaitingEir({ status: 'linked', hasImage: true })).toBe(false)
    expect(isAwaitingEir({ status: 'not_linked' })).toBe(false)
  })

  it('counts a marker or legacy email as complete until an image is loaded', () => {
    expect(isEirImageAttachedMarker(EIR_IMAGE_ATTACHED_MARKER)).toBe(true)
    expect(hasContainerReturnEir({ email: EIR_IMAGE_ATTACHED_MARKER })).toBe(true)
    expect(hasContainerReturnEir({ email: 'old@example.com' })).toBe(true)
    expect(hasContainerReturnEir({ email: '', hasImage: true })).toBe(true)
  })
})

describe('representative invoice-first workflow', () => {
  it('blocks linking until an invoice is attached', () => {
    expect(canLinkDeliveryOrder({ hasInvoice: false, alreadyLinked: false })).toBe(false)
    expect(canLinkDeliveryOrder({ hasInvoice: true, alreadyLinked: false })).toBe(true)
    expect(canLinkDeliveryOrder({ hasInvoice: false, alreadyLinked: true })).toBe(true)
  })

  it('keeps invoice as the current first step', () => {
    const steps = representativeWorkflowSteps({ hasInvoice: false, linked: false, hasEir: false })
    expect(steps.map((item) => item.state)).toEqual(['current', 'locked', 'locked'])
  })

  it('unlocks linking after the invoice is attached', () => {
    const steps = representativeWorkflowSteps({ hasInvoice: true, linked: false, hasEir: false })
    expect(steps.map((item) => item.state)).toEqual(['done', 'current', 'locked'])
  })

  it('unlocks the EIR step after the delivery order is linked', () => {
    const steps = representativeWorkflowSteps({ hasInvoice: true, linked: true, hasEir: false })
    expect(steps.map((item) => item.state)).toEqual(['done', 'done', 'current'])
  })

  it('keeps a previously linked order done even if the invoice is still missing', () => {
    const steps = representativeWorkflowSteps({ hasInvoice: false, linked: true, hasEir: false })
    expect(steps.map((item) => item.state)).toEqual(['current', 'done', 'current'])
  })

  it('keeps the return step current until both the image and the return date exist', () => {
    const steps = representativeWorkflowSteps({
      hasInvoice: true,
      linked: true,
      hasEir: true,
      hasReturnDate: false,
    })
    expect(steps.map((item) => item.state)).toEqual(['done', 'done', 'current'])
  })
})
