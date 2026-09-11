import { AxiosError } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import type { Shipment } from '../types/shipment.type'
import {
  matchShipmentByTransactionNumber,
  recoverCreatedShipment,
  shouldAttemptCreateRecovery,
} from './recoverCreatedShipment'

function shipment(id: number, transactionNumber: string): Pick<Shipment, 'id' | 'transaction_number'> {
  return { id, transaction_number: transactionNumber }
}

describe('matchShipmentByTransactionNumber', () => {
  it('matches the exact transaction number ignoring surrounding spaces and case', () => {
    const rows = [shipment(1, 'CLC-99'), shipment(2, 'CLC-100')]
    expect(matchShipmentByTransactionNumber(rows, '  clc-100  ')?.id).toBe(2)
  })

  it('ignores partial search hits', () => {
    const rows = [shipment(1, 'CLC-1000'), shipment(2, 'CLC-100')]
    expect(matchShipmentByTransactionNumber(rows, 'CLC-100')?.id).toBe(2)
  })
})

describe('shouldAttemptCreateRecovery', () => {
  it('recovers after an Axios timeout', () => {
    const error = new AxiosError('timeout of 15000ms exceeded')
    error.code = 'ECONNABORTED'
    expect(shouldAttemptCreateRecovery(error)).toBe(true)
  })

  it('recovers after a duplicate transaction_number validation error', () => {
    const error = new AxiosError('The given data was invalid')
    error.response = {
      status: 422,
      data: {
        success: false,
        message: 'The given data was invalid',
        errors: { transaction_number: ['رقم المعاملة مستخدم مسبقاً'] },
      },
      statusText: 'Unprocessable Entity',
      headers: {},
      config: { headers: {} as never },
    }
    expect(shouldAttemptCreateRecovery(error)).toBe(true)
  })

  it('does not recover unrelated failures', () => {
    const error = new AxiosError('Server Error')
    error.response = {
      status: 500,
      data: { success: false, message: 'Server Error' },
      statusText: 'Server Error',
      headers: {},
      config: { headers: {} as never },
    }
    expect(shouldAttemptCreateRecovery(error)).toBe(false)
  })
})

describe('recoverCreatedShipment', () => {
  it('returns the matching shipment once the list sees it', async () => {
    const created = { id: 44, transaction_number: 'CLC-44' } as Shipment
    const find = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([created])

    const recovered = await recoverCreatedShipment('CLC-44', find, {
      attempts: 2,
      delayMs: 1,
      sleep: async () => undefined,
    })

    expect(recovered?.id).toBe(44)
    expect(find).toHaveBeenCalledTimes(2)
  })

  it('returns null when the shipment never appears', async () => {
    const find = vi.fn().mockResolvedValue([])
    const recovered = await recoverCreatedShipment('CLC-missing', find, {
      attempts: 2,
      delayMs: 1,
      sleep: async () => undefined,
    })
    expect(recovered).toBeNull()
  })
})
