const TRANSACTION_PREFIX = 'CLC'
const TRANSACTION_START = 8001
const CLC_NUMBER_PATTERN = /^CLC(\d+)$/i

export function parseClcSequence(lastTransactionNumber: string | null | undefined): number | null {
  if (!lastTransactionNumber) return null
  const match = lastTransactionNumber.trim().match(CLC_NUMBER_PATTERN)
  if (!match) return null
  const num = Number.parseInt(match[1], 10)
  return Number.isFinite(num) ? num : null
}

export function latestClcNumber(
  numbers: Array<string | null | undefined>
): string | null {
  let best: string | null = null
  let bestNum = -1
  for (const value of numbers) {
    const parsed = parseClcSequence(value)
    if (parsed != null && parsed > bestNum) {
      bestNum = parsed
      best = value!.trim()
    }
  }
  return best
}

export function generateNextTransactionNumber(
  lastTransactionNumber: string | null | undefined
): string {
  const lastNum = parseClcSequence(lastTransactionNumber)
  const nextNum = lastNum == null ? TRANSACTION_START : lastNum + 1
  return `${TRANSACTION_PREFIX}${nextNum}`
}

