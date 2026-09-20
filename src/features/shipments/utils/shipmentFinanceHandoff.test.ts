import { describe, expect, it } from 'vitest'
import {
  areAllActiveTripsCompleted,
  canFinanceCloseStage,
  canHandShipmentToAccountsAfterTransport,
  canHandToAccountsFromTransportStage,
  isFinanceClosed,
  isIssuedToAccounts,
} from './shipmentFinanceHandoff'
import { getApprovedNextStages } from './shipmentWorkflow'

describe('accounts handoff stages', () => {
  it('shows the transport handoff only after the last live trip is completed', () => {
    expect(canHandToAccountsFromTransportStage('transport')).toBe(true)
    expect(canHandToAccountsFromTransportStage('yard')).toBe(true)
    expect(canHandToAccountsFromTransportStage('follow_up')).toBe(false)
    expect(areAllActiveTripsCompleted([{ status: 'completed' }])).toBe(true)
    expect(areAllActiveTripsCompleted([{ status: 'completed' }, { status: 'in_transit' }])).toBe(
      false
    )
    expect(areAllActiveTripsCompleted([{ status: 'completed' }, { status: 'cancelled' }])).toBe(
      true
    )
    expect(
      canHandShipmentToAccountsAfterTransport({
        currentStage: 'transport',
        orderStatus: 'completed',
      })
    ).toBe(true)
    expect(
      canHandShipmentToAccountsAfterTransport({
        currentStage: 'transport',
        trips: [{ status: 'completed' }],
      })
    ).toBe(true)
    expect(
      canHandShipmentToAccountsAfterTransport({
        currentStage: 'transport',
        trips: [{ status: 'delivered' }],
      })
    ).toBe(false)
    expect(
      canHandShipmentToAccountsAfterTransport({
        currentStage: 'transport',
        orderStatus: 'completed',
        tripsKnown: true,
        trips: [{ status: 'completed' }, { status: 'planned' }],
      })
    ).toBe(false)
    expect(
      canHandShipmentToAccountsAfterTransport({
        currentStage: 'transport',
        transportFinished: true,
        tripsKnown: true,
        trips: [],
      })
    ).toBe(true)
  })

  it('treats closure as issued to accounts before finance closes', () => {
    expect(isIssuedToAccounts('closure')).toBe(true)
    expect(isIssuedToAccounts('follow_up')).toBe(false)
    expect(isFinanceClosed('closure')).toBe(false)
    expect(isFinanceClosed('closed')).toBe(true)
    expect(canFinanceCloseStage('closure', true)).toBe(true)
    expect(canFinanceCloseStage('closure', false)).toBe(false)
    expect(getApprovedNextStages('closure')).toEqual(['closed'])
    expect(getApprovedNextStages('transport')).toEqual(['yard', 'closure'])
  })
})
