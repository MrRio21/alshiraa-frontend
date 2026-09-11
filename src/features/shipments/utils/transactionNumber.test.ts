import { describe, expect, it } from 'vitest'
import { generateNextTransactionNumber, latestClcNumber } from './transactionNumber'

describe('generateNextTransactionNumber', () => {
  it('starts at CLC8001 when there is no previous number', () => {
    expect(generateNextTransactionNumber(null)).toBe('CLC8001')
    expect(generateNextTransactionNumber('')).toBe('CLC8001')
  })

  it('increments from the last CLC number', () => {
    expect(generateNextTransactionNumber('CLC8011')).toBe('CLC8012')
  })
})

describe('latestClcNumber', () => {
  it('picks the highest CLC value', () => {
    expect(latestClcNumber(['CLC8002', 'CLC8011', 'CLC8009'])).toBe('CLC8011')
  })
})


describe('generateNextTransactionNumber', () => {
  it('starts at CLC8001 when there is no previous number', () => {
    expect(generateNextTransactionNumber(null)).toBe('CLC8001')
    expect(generateNextTransactionNumber('')).toBe('CLC8001')
  })

  it('increments from the last CLC number', () => {
    expect(generateNextTransactionNumber('CLC8011')).toBe('CLC8012')
  })
})
