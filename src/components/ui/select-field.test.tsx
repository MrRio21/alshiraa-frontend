import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Search } from 'lucide-react'
import { FieldInput } from './field-input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './dialog'
import { SelectField, type SelectFieldOption } from './select-field'

const few: SelectFieldOption<number>[] = [
  { value: 1, label: 'خزينة' },
  { value: 2, label: 'بنك' },
]
const many: SelectFieldOption<number>[] = Array.from({ length: 9 }, (_, index) => ({ value: index + 1, label: `حساب ${index + 1}`, hint: `10${index + 1}` }))
many[8] = { value: 9, label: 'مؤسسة الإطارات', hint: '109' }

function Harness({ options, inLabel }: { options: SelectFieldOption<number>[]; inLabel?: boolean }) {
  const [value, setValue] = useState<number | null>(null)
  const field = <SelectField id="f" aria-label="الحساب" options={options} value={value} onChange={setValue} />
  return (
    <>
      {inLabel ? <label>الحساب {field}</label> : field}
      <output data-testid="value">{value ?? 'none'}</output>
    </>
  )
}

describe('SelectField', () => {
  it('a short list opens without a search box and picks with a click', async () => {
    const user = userEvent.setup()
    render(<Harness options={few} />)
    await user.click(screen.getByLabelText('الحساب'))
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'بنك' }))
    expect(screen.getByTestId('value')).toHaveTextContent('2')
    expect(screen.getByLabelText('الحساب')).toHaveTextContent('بنك')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('more than 8 options get a search that folds Arabic spellings and matches the hint', async () => {
    const user = userEvent.setup()
    render(<Harness options={many} />)
    await user.click(screen.getByLabelText('الحساب'))
    await user.type(screen.getByRole('combobox'), 'موسسه')
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['مؤسسة الإطارات109'])
    await user.clear(screen.getByRole('combobox'))
    await user.type(screen.getByRole('combobox'), '103')
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('value')).toHaveTextContent('3')
  })

  it('works from the keyboard and closes on Escape without changing the value', async () => {
    const user = userEvent.setup()
    render(<Harness options={few} />)
    screen.getByLabelText('الحساب').focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(screen.getByTestId('value')).toHaveTextContent('2')
    await user.keyboard('{ArrowDown}{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByTestId('value')).toHaveTextContent('2')
  })

  it('inside a label, choosing a row closes the list (the label does not reopen it)', async () => {
    const user = userEvent.setup()
    render(<Harness options={few} inLabel />)
    await user.click(screen.getByRole('button', { name: 'الحساب' }))
    await user.click(screen.getByRole('option', { name: 'خزينة' }))
    expect(screen.getByTestId('value')).toHaveTextContent('1')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

describe('SelectField in a dialog', () => {
  it('opens its list inside the dialog, so a modal dialog lets it be clicked and searched', async () => {
    const user = userEvent.setup()
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>نافذة</DialogTitle>
          <DialogDescription>وصف</DialogDescription>
          <Harness options={many} />
        </DialogContent>
      </Dialog>,
    )
    await user.click(screen.getByLabelText('الحساب'))
    expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('listbox'))
    await user.type(screen.getByRole('combobox'), 'موسسه')
    await user.click(screen.getByRole('option', { name: /مؤسسة الإطارات/ }))
    expect(screen.getByTestId('value')).toHaveTextContent('9')
  })

  it('Escape closes the open list but leaves the dialog open', async () => {
    const user = userEvent.setup()
    function ClosableDialog() {
      const [open, setOpen] = useState(true)
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogTitle>نافذة</DialogTitle>
            <DialogDescription>وصف</DialogDescription>
            <Harness options={few} />
          </DialogContent>
        </Dialog>
      )
    }
    render(<ClosableDialog />)
    await user.click(screen.getByLabelText('الحساب'))
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText('الحساب')).toHaveFocus()
    // with the list closed, Escape closes the dialog as usual
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('FieldInput', () => {
  it('leaves room for its icon on the logical side, so it flips with the language', () => {
    render(<FieldInput aria-label="بحث" startIcon={Search} />)
    expect(screen.getByLabelText('بحث').className).toContain('ps-10')
    expect(screen.getByLabelText('بحث').className).not.toMatch(/\bp[lr]-/)
  })
})
