import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { dateTextToIso, isoToDateText, maskDateText } from '@/lib/dateInput'
import { formatDate, formatDateTime } from '@/lib/formatDate'
import { FieldInput } from './field-input'
import { Input } from './input'

describe('date text', () => {
  it('reads and writes day/month/year', () => {
    expect(isoToDateText('2026-12-05', 'date')).toBe('05/12/2026')
    expect(isoToDateText('2026-12-05T14:30', 'datetime-local')).toBe('05/12/2026 14:30')
    expect(dateTextToIso('5/12/2026', 'date')).toBe('2026-12-05')
    expect(dateTextToIso('05/12/2026 14:30', 'datetime-local')).toBe('2026-12-05T14:30')
  })

  it('refuses dates that do not exist', () => {
    expect(dateTextToIso('12/25/2026', 'date')).toBe('')
    expect(dateTextToIso('29/02/2027', 'date')).toBe('')
    expect(dateTextToIso('29/02/2028', 'date')).toBe('2028-02-29')
    expect(dateTextToIso('25/12/20', 'date')).toBe('')
  })

  it('adds the separators and turns a pasted ISO date around', () => {
    expect(maskDateText('25122026', 'date')).toBe('25/12/2026')
    expect(maskDateText('5/3/2026', 'date')).toBe('05/03/2026')
    expect(maskDateText('2026-12-25', 'date')).toBe('25/12/2026')
    expect(maskDateText('251220261430', 'datetime-local')).toBe('25/12/2026 14:30')
  })

  it('shows every value day first', () => {
    expect(formatDate('2026-12-05')).toBe('05/12/2026')
    expect(formatDate('2026-12')).toBe('12/2026')
    expect(formatDate(null)).toBe('—')
    expect(formatDateTime(new Date(2026, 11, 5, 14, 30))).toMatch(/^05\/12\/2026 /)
    expect(formatDateTime('2026-12-05')).toBe('05/12/2026')
  })
})

describe('date field', () => {
  it('keeps the ISO value for a controlled parent', async () => {
    const seen = vi.fn()
    function Page() {
      const [value, setValue] = useState('2026-12-05')
      return (
        <>
          <FieldInput type="date" aria-label="d" value={value} onChange={(e) => { seen(e.target.value); setValue(e.target.value) }} />
          <button onClick={() => setValue('2027-01-31')}>set</button>
          <output>{value}</output>
        </>
      )
    }
    const user = userEvent.setup()
    render(<Page />)
    const box = screen.getByLabelText('d')
    expect(box).toHaveValue('05/12/2026')
    await user.clear(box)
    await user.type(box, '25122026')
    expect(box).toHaveValue('25/12/2026')
    expect(seen).toHaveBeenLastCalledWith('2026-12-25')
    await user.click(screen.getByText('set'))
    expect(box).toHaveValue('31/01/2027')
    // the browser calendar writes to the hidden native field
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2027-02-03' } })
    expect(box).toHaveValue('03/02/2027')
    expect(screen.getByRole('status')).toHaveTextContent('2027-02-03')
  })

  it('works with react-hook-form: defaults, typing, reset and focus on error', async () => {
    const submit = vi.fn()
    function Form() {
      const { register, handleSubmit, reset } = useForm({ defaultValues: { hired: '2026-12-05' } })
      return (
        <form noValidate onSubmit={handleSubmit((v) => submit(v))}>
          <Input type="date" aria-label="d" {...register('hired', { required: true })} />
          <button type="submit">save</button>
          <button type="button" onClick={() => reset({ hired: '2025-01-02' })}>reset</button>
        </form>
      )
    }
    const user = userEvent.setup()
    render(<Form />)
    const box = screen.getByLabelText('d')
    expect(box).toHaveValue('05/12/2026')
    await user.clear(box)
    await user.click(screen.getByText('save'))
    expect(submit).not.toHaveBeenCalled()
    expect(box).toHaveFocus()
    await user.type(box, '25/12/2026')
    await user.click(screen.getByText('save'))
    expect(submit).toHaveBeenLastCalledWith({ hired: '2026-12-25' })
    await user.click(screen.getByText('reset'))
    expect(box).toHaveValue('02/01/2025')
  })

  it('keeps and marks a date that does not exist, and blurs with the native value', async () => {
    const blur = vi.fn()
    const user = userEvent.setup()
    render(<Input type="date" aria-label="d" defaultValue="" onBlur={(e) => blur(e.target.value)} />)
    const box = screen.getByLabelText('d')
    await user.type(box, '31022026')
    await user.tab()
    expect(box).toHaveValue('31/02/2026')
    expect(box).toBeInvalid()
    expect(blur).toHaveBeenLastCalledWith('')
    await user.clear(box)
    await user.type(box, '28022026')
    await user.tab()
    expect(blur).toHaveBeenLastCalledWith('2026-02-28')
    expect(box).toBeValid()
  })
})
