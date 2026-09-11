import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { getErrorMessage, isRequestTimeoutError } from './axios'

describe('request timeout errors', () => {
  it('detects Axios timeout aborts', () => {
    const error = new AxiosError('timeout of 15000ms exceeded')
    error.code = 'ECONNABORTED'
    expect(isRequestTimeoutError(error)).toBe(true)
    expect(getErrorMessage(error)).toContain('انتهت مهلة الاتصال بالخادم')
  })

  it('does not treat other Axios errors as timeouts', () => {
    const error = new AxiosError('Network Error')
    error.code = 'ERR_NETWORK'
    expect(isRequestTimeoutError(error)).toBe(false)
    expect(getErrorMessage(error)).toContain('تعذر الاتصال بالخادم')
  })
})
