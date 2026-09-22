import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmptyReturnDialog } from './EmptyReturnDialog'

const mutate = vi.fn()

vi.mock('../hooks/useContainerExtensions', () => ({
  useConfirmEmptyReturn: () => ({ mutate, isPending: false }),
}))

describe('EmptyReturnDialog Saudi default', () => {
  beforeEach(() => {
    mutate.mockReset()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-10T22:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('defaults returned_on to Saudi business today', () => {
    render(
      <EmptyReturnDialog
        open
        onOpenChange={() => undefined}
        shipmentId={11}
        containerId={21}
        containerNumber="MSCU1234567"
      />
    )
    expect(screen.getByLabelText('تاريخ الرجوع الفعلي')).toHaveValue('2026-10-11')
  })
})
