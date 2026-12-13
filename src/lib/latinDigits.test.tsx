import { useState } from 'react'
import { describe, expect, it, beforeAll, afterAll } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { installLatinDigitInput, toLatinDigits } from './latinDigits'
import { getDateLocale, setLocale } from '@/i18n/locale'

function Field() {
  const [value, setValue] = useState('')
  return (
    <>
      <input aria-label="phone" value={value} onChange={(e) => setValue(e.target.value)} />
      <output data-testid="state">{value}</output>
    </>
  )
}

describe('Latin digits only', () => {
  let uninstall: () => void
  beforeAll(() => {
    uninstall = installLatinDigitInput()
  })
  afterAll(() => uninstall())

  it('converts Arabic-Indic and Persian digits', () => {
    expect(toLatinDigits('رقم ٠١٢٣٤٥٦٧٨٩ و ۰۱۲۳۴۵۶۷۸۹')).toBe('رقم 0123456789 و 0123456789')
  })

  it('typed Arabic digits reach the field and React state as Latin digits', () => {
    render(<Field />)
    const input = screen.getByLabelText('phone') as HTMLInputElement
    fireEvent.input(input, { target: { value: '٠٥٥١٢٣' } })
    expect(input.value).toBe('055123')
    expect(screen.getByTestId('state').textContent).toBe('055123')
  })

  it('the Arabic locale formats numbers and dates with Latin digits', () => {
    setLocale('ar')
    const locale = getDateLocale()
    expect(new Intl.NumberFormat(locale).format(1234.5)).toMatch(/^[0-9.,٬٫]+$/)
    expect(new Intl.NumberFormat(locale).format(1234.5)).not.toMatch(/[٠-٩]/)
    expect(new Date(2026, 11, 13).toLocaleDateString(locale)).not.toMatch(/[٠-٩]/)
    setLocale('en')
  })
})
